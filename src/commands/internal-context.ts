import { access } from "src/utils/fs-access.js";
import { isAbsolute, win32 } from "node:path";

import { readConfig } from "src/core/config/config.js";
import { UNTRUSTED_CONTEXT_PREFIX, UNTRUSTED_CONTEXT_SUFFIX } from "src/core/context/context.js";
import {
  KNOWLEDGE_TIP,
  REPO_MAP_TIP,
  RESEARCH_TIP,
  TOOL_TIP,
  buildEffectiveContext,
} from "src/core/context/effective-context.js";
import { recordHookSeen } from "src/core/context/hook-seen.js";
import { projectSkillPointer, specPointers } from "src/core/context/spec-pointers.js";
import { hasKnowledgeEntries } from "src/core/knowledge/presence.js";
import { HINT_DIRECTORY, forgetSentContext, shouldElideContext } from "src/core/context/session-cache.js";
import { takePendingSearchReminder } from "src/core/context/search-reminder.js";
import { getPlatform, type PlatformId } from "src/core/platform/registry.js";
import { resolveActiveTask } from "src/core/tasks/task.js";
import { sha256 } from "src/utils/hashing.js";
import { safeSlice } from "src/utils/safe-slice.js";
import { findInitializedProject } from "src/utils/project-discovery.js";
import { resolveSafeHarnixPath, resolveSafeProjectPath } from "src/utils/paths.js";

export type InternalContextPlatform = PlatformId;

export interface RenderInternalContextForHookOptions {
  readonly platform: InternalContextPlatform;
  /** The hook process working directory, used only when it is a safe absolute directory. */
  readonly fallbackCwd: string;
  /** Optional platform event input. Malformed data is intentionally ignored. */
  readonly event?: unknown;
  /** Milliseconds since the hook process started; without it the run counts as fast. */
  readonly elapsedMs?: (() => number) | undefined;
}

export interface RenderInternalContextOptions {
  /** Hooks must never turn a project `fullContext` preference into unbounded I/O. */
  readonly forceBounded?: boolean | undefined;
}

interface NormalizedHookEvent {
  readonly cwd?: string;
  readonly invocationNum?: number;
  readonly workspacePaths: string[];
  readonly sessionId?: string;
  /** Antigravity's id, kept apart from `sessionId`: it must not make the context block elide. */
  readonly conversationId?: string;
  /** `SessionStart` starts a session or follows a compaction; the other events carry a prompt. */
  readonly start?: "compacted" | "other";
}

/**
 * Hosts drop the output of a hook that runs past its 5 second limit. The limit also covers the shell that starts
 * this process, so a run slower than this is not recorded as sent and the next prompt sends the context again.
 * It stays above the 2 second wait for a host that never closes stdin.
 */
const DELIVERY_CERTAIN_MS = 3_000;

const MIN_CAP_FOR_ALL_TIPS = 2_000;

const REDACTED_PROJECT_STATE_WARNING =
  "Harnix context unavailable: initialized project state cannot be read safely. Run harnix doctor for details.";

/**
 * Renders a platform-specific bounded context for a known initialized project.
 * This is deliberately read-only; callers that receive external hook input
 * should use renderInternalContextForHook so optional malformed events cannot
 * make a global hook block an unrelated prompt.
 */
export async function renderInternalContext(
  root: string,
  platform: InternalContextPlatform,
  options: RenderInternalContextOptions = {},
): Promise<string> {
  const harnixRoot = await resolveSafeHarnixPath(root);
  if (!(await exists(await resolveSafeHarnixPath(root, "config.yaml")))) return emptyPayload(platform);

  const config = await readConfig(await resolveSafeHarnixPath(root, "config.yaml"));
  const active = await resolveActiveTask(harnixRoot);
  // Static Harnix text, so it sits outside the untrusted repository frame. The knowledge line appears only while the
  // store holds an entry, and says nothing about which one.
  const cap = Math.min(
    config.context.maxCharacters,
    getPlatform(platform).contextRenderCap ?? Number.POSITIVE_INFINITY,
  );
  // The tool and research lines leave first when the project keeps the context so small that the tips would crowd out the task.
  const tips = [REPO_MAP_TIP, ...(cap >= MIN_CAP_FOR_ALL_TIPS ? [TOOL_TIP, RESEARCH_TIP] : [])];
  if (await hasKnowledgeEntries(root)) tips.push(KNOWLEDGE_TIP);
  // With no task the spec is only pointed at; with one, guides and approved rules are already in the context below.
  const pointer = active ? await projectSkillPointer(root) : await specPointers(root);
  const tip = [...tips, pointer].filter((line) => line.length > 0).join("\n");
  if (!active) return formatPlatformPayload(platform, tip);

  const output = await buildEffectiveContext({
    projectRoot: root,
    harnixRoot,
    config,
    task: active,
    platform,
    forceBounded: options.forceBounded,
  });
  const omitted = output.manifest.omitted.map((item) => item.path);
  // The tip is shown only when it fits inside the configured cap together with a non-empty frame, so the cap is
  // never exceeded.
  const tipText = boundedContext(output.text, omitted, output.budget.maxCharacters - tip.length - 1);
  if (tipText.length > 0) return formatPlatformPayload(platform, `${tip}\n${tipText}`);
  return formatPlatformPayload(platform, boundedContext(output.text, omitted, output.budget.maxCharacters));
}

/**
 * Global hook entrypoint: find an initialized project without requiring Git,
 * no-op outside one, and never let optional event data turn into a prompt
 * failure. Antigravity uses a schema-valid empty payload only after the
 * activation guard proves an initialized project has a later/no-context call.
 */
export async function renderInternalContextForHook(options: RenderInternalContextForHookOptions): Promise<string> {
  const event = normalizeHookEvent(options.event);
  // Antigravity permits injection only on invocation 0. A malformed or absent
  // event must be a true global no-op: no project lookup and no protocol output
  // that could be interpreted as a context injection in an unrelated workspace.
  if (getPlatform(options.platform).contextFirstInvocationOnly && event.invocationNum === undefined) {
    return "";
  }

  let project: Awaited<ReturnType<typeof findInitializedProject>>;
  try {
    project = await findInitializedProject({
      cwd: event.cwd ?? safeAbsoluteDirectory(options.fallbackCwd),
      workspacePaths: event.workspacePaths,
    });
  } catch {
    // No safe initialized project was identified, so keep this global hook a
    // true no-op rather than exposing a filesystem detail to the host agent.
    return "";
  }
  // Before anything that may stay silent or fail: `harnix doctor` answers whether the host runs this hook at all.
  if (project.kind === "ready") await recordHookSeen(project.root, options.platform);
  if (await isSilentStart(event, project)) return "";
  if (project.kind === "ambiguous")
    return getPlatform(options.platform).contextFirstInvocationOnly && event.invocationNum === 0
      ? formatPlatformPayload(
          options.platform,
          "Harnix context unavailable: multiple initialized workspace roots; select the active root to continue.",
        )
      : "";
  if (project.kind !== "ready") return "";
  // A known later Antigravity invocation belongs to an initialized project
  // but must not inject context. Preserve the platform's schema-valid empty
  // response only after the activation guard has proved that scope.
  if (getPlatform(options.platform).contextFirstInvocationOnly && event.invocationNum !== 0) {
    // A later invocation carries only the reminder an earlier search left, and only once.
    const reminder = await takePendingSearchReminder(project.root, options.platform, event.conversationId);
    return formatPlatformPayload(options.platform, reminder);
  }
  try {
    if (event.start === "compacted") await forgetSlot(project.root, event.sessionId);
    const payload = await renderInternalContext(project.root, options.platform, { forceBounded: true });
    if (event.sessionId !== undefined && payload.length > 0) {
      const tmpDirectory = await resolveSafeProjectPath(await resolveSafeHarnixPath(project.root), "tmp");
      const record = (options.elapsedMs?.() ?? 0) <= DELIVERY_CERTAIN_MS;
      if (await shouldElideContext(tmpDirectory, event.sessionId, elisionFingerprint(payload), { record }))
        return emptyPayload(options.platform);
    }
    return payload;
  } catch {
    // Safe discovery succeeded but project data is corrupt/inaccessible. Keep
    // the agent responsive while giving only a bounded, path-free warning.
    return formatPlatformPayload(options.platform, REDACTED_PROJECT_STATE_WARNING);
  }
}

/**
 * The compaction dropped the block this slot stands for. It goes before the slow part, so a hook the host cuts off
 * leaves the block to the next prompt instead of silencing it.
 */
async function forgetSlot(root: string, sessionId: string | undefined): Promise<void> {
  if (sessionId === undefined) return;
  await forgetSentContext(await resolveSafeProjectPath(await resolveSafeHarnixPath(root), "tmp"), sessionId);
}

/** A session start is answered only after a compaction with a task in hand; the next prompt covers every other start. */
async function isSilentStart(
  event: NormalizedHookEvent,
  project: Awaited<ReturnType<typeof findInitializedProject>>,
): Promise<boolean> {
  if (event.start === undefined) return false;
  if (event.start === "other" || project.kind !== "ready") return true;
  try {
    const task = await resolveActiveTask(await resolveSafeHarnixPath(project.root));
    return task === undefined || task.status === "completed" || task.status === "cancelled";
  } catch {
    // Corrupt state is not silence: the reader gives its bounded warning.
    return false;
  }
}

/**
 * True when the hook event (or, without one, the process cwd) sits inside an initialized project. Read-only and
 * silent on every failure, like the context hook: `PreToolUse` reminders are only worth showing in a Harnix project.
 */
export async function isInitializedProjectForHook(options: {
  readonly fallbackCwd: string;
  readonly event?: unknown;
}): Promise<boolean> {
  return (await hookProjectRoot(options)) !== undefined;
}

/**
 * True when this session already received the reminder `kind`; the first call records it. Without a session id, or when
 * the slot cannot be read or written, the reminder is shown again: a repeat costs a line, silence would hide it.
 */
export async function isRepeatedHint(options: {
  readonly fallbackCwd: string;
  readonly event?: unknown;
  readonly kind: string;
}): Promise<boolean> {
  const { sessionId } = normalizeHookEvent(options.event);
  const root = await hookProjectRoot(options);
  if (sessionId === undefined || root === undefined) return false;
  try {
    const tmpDirectory = await resolveSafeProjectPath(await resolveSafeHarnixPath(root), "tmp");
    return await shouldElideContext(tmpDirectory, `${sessionId}:${options.kind}`, options.kind, {
      directory: HINT_DIRECTORY,
    });
  } catch {
    return false;
  }
}

export async function hookProjectRoot(options: {
  readonly fallbackCwd: string;
  readonly event?: unknown;
}): Promise<string | undefined> {
  const event = normalizeHookEvent(options.event);
  try {
    const project = await findInitializedProject({
      cwd: event.cwd ?? safeAbsoluteDirectory(options.fallbackCwd),
      workspacePaths: event.workspacePaths,
    });
    return project.kind === "ready" ? project.root : undefined;
  } catch {
    return undefined;
  }
}

function formatPlatformPayload(platform: InternalContextPlatform, text: string): string {
  if (text.length === 0) return emptyPayload(platform);
  const record = getPlatform(platform);
  if (record.contextOutput === "codex-additional-context") {
    return JSON.stringify({
      hookSpecificOutput: { hookEventName: record.contextHook?.event, additionalContext: text },
    });
  }
  if (record.contextOutput === "antigravity-inject-steps") {
    return JSON.stringify({ injectSteps: [{ ephemeralMessage: text }] });
  }
  return text;
}

/** The `Status: status/checkpoint` line of the task header: a transition alone must not send the block again. */
const STATUS_LINE = /Status: [a-z_-]+\/[a-z_-]+/u;

/** What decides whether a session already received this block: the payload without the moving status line. */
function elisionFingerprint(payload: string): string {
  return sha256(payload.replace(STATUS_LINE, "Status: *"));
}

function emptyPayload(platform: InternalContextPlatform): string {
  return getPlatform(platform).contextOutput === "antigravity-inject-steps" ? JSON.stringify({ injectSteps: [] }) : "";
}

const ENTRY_HEADER = /\n--- ([^\n]+) ---\n/gu;

/** Splits rendered context into the leading block (learning) and one chunk per `--- path ---` entry. */
function splitEntries(content: string): { lead: string; entries: { path: string; text: string }[] } {
  const headers = [...content.matchAll(ENTRY_HEADER)];
  const first = headers[0]?.index ?? content.length;
  const entries = headers.map((match, index) => ({
    path: match[1] ?? "",
    text: content.slice(match.index, headers[index + 1]?.index ?? content.length),
  }));
  return { lead: content.slice(0, first), entries };
}

/** Fits the context into `cap` by dropping whole trailing entries (disclosed as omitted), never cutting one in half. */
export function boundedContext(source: string, omittedPaths: string[], cap: number): string {
  const sourceContent =
    source.startsWith(UNTRUSTED_CONTEXT_PREFIX) && source.endsWith(UNTRUSTED_CONTEXT_SUFFIX)
      ? source.slice(UNTRUSTED_CONTEXT_PREFIX.length, -UNTRUSTED_CONTEXT_SUFFIX.length)
      : source;
  const frameBudget = cap - UNTRUSTED_CONTEXT_PREFIX.length - UNTRUSTED_CONTEXT_SUFFIX.length;
  if (frameBudget < 0) return "";

  const separator = "\n\n";
  const { lead, entries } = splitEntries(sourceContent);
  for (let kept = entries.length; kept >= 0; kept -= 1) {
    const dropped = entries.slice(kept).map((entry) => entry.path);
    const disclosure = boundedOmissionDisclosure([...omittedPaths, ...dropped], frameBudget);
    const contentBudget = Math.max(0, frameBudget - disclosure.length - separator.length);
    const body =
      lead +
      entries
        .slice(0, kept)
        .map((entry) => entry.text)
        .join("");
    if (body.length > contentBudget && kept > 0) continue;
    const content = safeSlice(body, contentBudget);
    const actualSeparator = content.length > 0 && disclosure.length > 0 ? separator : "";
    return `${UNTRUSTED_CONTEXT_PREFIX}${content}${actualSeparator}${disclosure}${UNTRUSTED_CONTEXT_SUFFIX}`;
  }
  return "";
}

function boundedOmissionDisclosure(paths: string[], cap: number): string {
  const disclosure = `Omitted: ${paths.length === 0 ? "none" : paths.map(serializeOmissionPath).join(", ")}`;
  if (disclosure.length <= cap) return disclosure;
  const summary = `Omitted: ${paths.length} path${paths.length === 1 ? "" : "s"} (details truncated)`;
  return safeSlice(summary, cap);
}

function serializeOmissionPath(path: string): string {
  return [...JSON.stringify(path)]
    .map((character) => {
      const codePoint = character.codePointAt(0)!;
      const mustEscape =
        codePoint === 0x26 ||
        codePoint === 0x3c ||
        codePoint === 0x3e ||
        (codePoint >= 0x7f && codePoint <= 0x9f) ||
        codePoint === 0x2028 ||
        codePoint === 0x2029;
      return mustEscape ? `\\u${codePoint.toString(16).padStart(4, "0")}` : character;
    })
    .join("");
}

function normalizeHookEvent(value: unknown): NormalizedHookEvent {
  if (!isRecord(value)) return { workspacePaths: [] };
  const cwd = safeAbsoluteDirectory(value.cwd);
  const workspacePaths = Array.isArray(value.workspacePaths)
    ? value.workspacePaths.slice(0, 32).flatMap((path) => {
        const safePath = safeAbsoluteDirectory(path);
        return safePath === undefined ? [] : [safePath];
      })
    : [];
  const invocationNum =
    typeof value.invocationNum === "number" && Number.isSafeInteger(value.invocationNum) && value.invocationNum >= 0
      ? value.invocationNum
      : undefined;
  const sessionId =
    typeof value.session_id === "string" && value.session_id.length > 0
      ? value.session_id
      : typeof value.sessionId === "string" && value.sessionId.length > 0
        ? value.sessionId
        : undefined;
  const conversationId =
    typeof value.conversationId === "string" && value.conversationId.length > 0 ? value.conversationId : undefined;
  return {
    ...(conversationId === undefined ? {} : { conversationId }),
    ...(cwd === undefined ? {} : { cwd }),
    ...(invocationNum === undefined ? {} : { invocationNum }),
    ...(sessionId === undefined ? {} : { sessionId }),
    ...(value.hook_event_name === "SessionStart"
      ? { start: value.source === "compact" ? ("compacted" as const) : ("other" as const) }
      : {}),
    workspacePaths,
  };
}

function safeAbsoluteDirectory(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0 || value.length > 32_768 || value.includes("\0"))
    return undefined;
  return isAbsolute(value) || win32.isAbsolute(value) ? value : undefined;
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
