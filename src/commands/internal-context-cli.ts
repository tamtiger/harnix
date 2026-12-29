import {
  hookProjectRoot,
  isInitializedProjectForHook,
  isRepeatedHint,
  renderInternalContextForHook,
  type InternalContextPlatform,
} from "./internal-context.js";
import { POSTTOOL_EVENT_NAME, isPostToolUseEvent, symbolSearchSession } from "./posttool-hint.js";
import { SEARCH_REMINDER, claimSearchReminder } from "src/core/context/search-reminder.js";
import { isPreToolUseEvent, oncePerSessionKind, pretoolHintFor } from "./pretool-hint.js";

export interface RunInternalContextCommandOptions {
  readonly platform: InternalContextPlatform;
  readonly hookInput?: string | undefined;
  readonly fallbackCwd?: string | undefined;
  readonly elapsedMs?: (() => number) | undefined;
}

/**
 * Executes the hook protocol without Commander or the regular CLI command
 * graph. This deliberately keeps the canonical global-hook invocation cheap
 * in unrelated workspaces, where it must be an output-free no-op.
 */
export async function runInternalContextCommand(options: RunInternalContextCommandOptions): Promise<void> {
  const event = parseOptionalHookInput(options.hookInput);
  const fallbackCwd = options.fallbackCwd ?? process.cwd();
  // A tool result never renders the prompt context, whatever the platform.
  if (isPostToolUseEvent(event)) {
    await remindAfterSearch(options.platform, fallbackCwd, event);
    return;
  }
  if (isPreToolUseEvent(event)) {
    // A tool-call event never receives the prompt context; only Claude Code gets the static repo-map reminder.
    const hint = options.platform === "claude" ? pretoolHintFor(event) : undefined;
    if (hint !== undefined && (await isInitializedProjectForHook({ fallbackCwd, event }))) {
      const kind = oncePerSessionKind(event);
      if (kind !== undefined && (await isRepeatedHint({ fallbackCwd, event, kind }))) return;
      process.stdout.write(`${hint}\n`);
    }
    return;
  }
  const output = await renderInternalContextForHook({
    fallbackCwd,
    platform: options.platform,
    elapsedMs: options.elapsedMs,
    ...(event === undefined ? {} : { event }),
  });
  if (output) process.stdout.write(`${output}\n`);
}

/**
 * The first symbol search of a session earns one reminder. Kiro reads it from this hook; Antigravity ignores what
 * `PostToolUse` prints, so a marker waits for its next `PreInvocation`. Other calls never touch the project.
 */
async function remindAfterSearch(
  platform: InternalContextPlatform,
  fallbackCwd: string,
  event: unknown,
): Promise<void> {
  const session = symbolSearchSession(platform, event);
  if (session === undefined) return;
  const root = await hookProjectRoot({ fallbackCwd, event });
  if (root === undefined) return;
  const now = platform === "kiro";
  const claimed = await claimSearchReminder({ root, platform, conversation: session }, now ? "sent" : "pending");
  if (!claimed || !now) return;
  const output = { hookSpecificOutput: { hookEventName: POSTTOOL_EVENT_NAME, additionalContext: SEARCH_REMINDER } };
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

export function parseOptionalHookInput(source: string | undefined): unknown {
  if (source === undefined || source.trim().length === 0) return undefined;
  try {
    return JSON.parse(source) as unknown;
  } catch {
    return undefined;
  }
}
