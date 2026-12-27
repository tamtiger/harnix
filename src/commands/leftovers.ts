import { effectiveTimezone, readConfig } from "src/core/config/config.js";
import type { LeftoverItem } from "src/core/leftovers/classify.js";
import { collectLeftovers, type CollectedLeftovers } from "src/core/leftovers/collect.js";
import { readGitLeftovers, type GitLeftovers } from "src/core/leftovers/git-state.js";
import {
  appendMarks,
  assertNote,
  isRef,
  readMarks,
  type MarkAction,
  type MarkState,
} from "src/core/leftovers/marks.js";
import type { GitRunner } from "src/core/workspace/git-status.js";
import { runGit } from "src/utils/git.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { findInitializedProject, missingProjectError } from "src/utils/project-discovery.js";
import { closestMatch } from "src/utils/suggest.js";

export const DEFAULT_LEFTOVERS_LIMIT = 20;
const MAX_REFS = 100;
const MAX_UNREADABLE_IDS = 20;
const HINT =
  'Làm xong và có bằng chứng thì đánh dấu: harnix leftovers --done <ref> --note "<bằng chứng>". Nhóm maybeOwed đoán theo từ khóa, hãy đọc lại trước khi báo.';

export interface LeftoversOptions {
  days?: number | undefined;
  limit?: number | undefined;
  includeDone?: boolean | undefined;
  done?: readonly string[] | undefined;
  reopen?: readonly string[] | undefined;
  note?: string | undefined;
  /** Injectable for tests. */
  now?: number | undefined;
  git?: GitRunner | undefined;
}

interface Group<T> {
  total: number;
  truncated: boolean;
  items: T[];
}

type Listed<T extends LeftoverItem> = T & { done?: { note: string; recordedAt: string } };

export interface LeftoversList {
  generator: "harnix";
  schemaVersion: 1;
  action: "list";
  /** `partial` when a task or a mark could not be read; `summary` says how many. */
  status: "ready" | "partial";
  summary: {
    openTasks: number;
    owed: number;
    maybeOwed: number;
    unproven: number;
    otherRisks: number;
    done: number;
    scannedTasks: number;
    unscannedTasks: number;
    unreadableTasks: number;
    skippedMarkLines: number;
    skippedMarkFiles: number;
  };
  openTasks: Group<CollectedLeftovers["openTasks"][number]>;
  owed: Group<Listed<LeftoverItem>>;
  maybeOwed: Group<Listed<LeftoverItem>>;
  unproven: Group<Listed<CollectedLeftovers["unproven"][number]>>;
  git: GitLeftovers;
  unreadable?: string[];
  hint: string;
}

export interface LeftoversMarked {
  generator: "harnix";
  schemaVersion: 1;
  action: MarkAction;
  changed: string[];
  unchanged: string[];
}

const group = <T>(items: readonly T[], limit: number): Group<T> => ({
  total: items.length,
  truncated: items.length > limit,
  items: items.slice(0, limit),
});

function assertCombination(options: LeftoversOptions): void {
  if (options.done !== undefined && options.reopen !== undefined)
    throw new Error("Use only one of --done and --reopen.");
  const marking = options.done !== undefined || options.reopen !== undefined;
  if (marking && (options.days !== undefined || options.limit !== undefined || options.includeDone === true))
    throw new Error(
      "--days, --limit and --include-done belong to the listing; they do not go with --done or --reopen.",
    );
  if (options.note !== undefined && options.done === undefined) throw new Error("--note only goes with --done.");
}

/** `harnix leftovers`: what earlier work left open, or the mark that one of those items is done. */
export async function runLeftovers(cwd: string, options: LeftoversOptions): Promise<LeftoversList | LeftoversMarked> {
  assertCombination(options);
  const project = await findInitializedProject({ cwd });
  if (project.kind !== "ready") throw await missingProjectError("Leftovers", cwd);
  await readConfig(await resolveSafeHarnixPath(project.root, "config.yaml"));
  const harnixRoot = await resolveSafeHarnixPath(project.root);
  const now = options.now ?? Date.now();
  if (options.done !== undefined) return mark(project.root, harnixRoot, now, "done", options.done, options.note);
  if (options.reopen !== undefined) return mark(project.root, harnixRoot, now, "reopen", options.reopen);
  return list(project.root, harnixRoot, now, options);
}

async function list(root: string, harnixRoot: string, now: number, options: LeftoversOptions): Promise<LeftoversList> {
  const limit = options.limit ?? DEFAULT_LEFTOVERS_LIMIT;
  const [found, marks, git] = await Promise.all([
    collectLeftovers(harnixRoot, { now, days: options.days }),
    readMarks(harnixRoot),
    readGitLeftovers(root, options.git ?? runGit),
  ]);
  const annotated = {
    owed: withMarks(found.owed, marks),
    maybeOwed: withMarks(found.maybeOwed, marks),
    unproven: withMarks(found.unproven, marks),
  };
  const open = <T extends LeftoverItem>(items: Listed<T>[]): Listed<T>[] =>
    items.filter((item) => item.done === undefined);
  const visible = <T extends LeftoverItem>(items: Listed<T>[]): Listed<T>[] =>
    options.includeDone === true ? items : open(items);
  const all = [...annotated.owed, ...annotated.maybeOwed, ...annotated.unproven];
  const incomplete = found.unscanned + found.unreadable.length + marks.skippedLines + marks.skippedFiles > 0;
  return {
    generator: "harnix",
    schemaVersion: 1,
    action: "list",
    status: incomplete ? "partial" : "ready",
    summary: {
      openTasks: found.openTasks.length,
      owed: open(annotated.owed).length,
      maybeOwed: open(annotated.maybeOwed).length,
      unproven: open(annotated.unproven).length,
      otherRisks: found.otherRisks,
      done: all.filter((item) => item.done !== undefined).length,
      scannedTasks: found.scanned,
      unscannedTasks: found.unscanned,
      unreadableTasks: found.unreadable.length,
      skippedMarkLines: marks.skippedLines,
      skippedMarkFiles: marks.skippedFiles,
    },
    openTasks: group(found.openTasks, limit),
    owed: group(visible(annotated.owed), limit),
    maybeOwed: group(visible(annotated.maybeOwed), limit),
    unproven: group(visible(annotated.unproven), limit),
    git,
    ...(found.unreadable.length === 0 ? {} : { unreadable: found.unreadable.slice(0, MAX_UNREADABLE_IDS) }),
    hint: HINT,
  };
}

function withMarks<T extends LeftoverItem>(items: readonly T[], marks: MarkState): Listed<T>[] {
  return items.map((item) => {
    const found = marks.latest.get(item.ref);
    return found?.action === "done"
      ? { ...item, done: { note: found.note ?? "", recordedAt: found.recordedAt } }
      : { ...item };
  });
}

async function mark(
  root: string,
  harnixRoot: string,
  now: number,
  action: MarkAction,
  given: readonly string[],
  note?: string,
): Promise<LeftoversMarked> {
  const refs = [...new Set(given)];
  if (refs.length > MAX_REFS) throw new Error(`At most ${MAX_REFS} refs can be given at once.`);
  const text = action === "done" ? assertNote(note) : undefined;
  const found = await collectLeftovers(harnixRoot, { now });
  const known = new Set([...found.owed, ...found.maybeOwed, ...found.unproven].map((item) => item.ref));
  // A mark stays removable even when its task can no longer be read.
  if (action === "reopen") for (const ref of (await readMarks(harnixRoot)).latest.keys()) known.add(ref);
  assertKnown(refs, known, new Set(found.openTasks.map((task) => task.id)));
  const config = await readConfig(await resolveSafeHarnixPath(root, "config.yaml"));
  const timezone = effectiveTimezone(config);
  const written = await appendMarks({
    harnixRoot,
    developer: config.developer,
    timezone,
    now,
    action,
    refs,
    note: text,
  });
  return { generator: "harnix", schemaVersion: 1, action, ...written };
}

/** Refuses the whole call before anything is written, so a typo never leaves half of the refs marked. */
function assertKnown(refs: readonly string[], known: ReadonlySet<string>, open: ReadonlySet<string>): void {
  const bad = refs.find((ref) => !isRef(ref) || !known.has(ref));
  if (bad === undefined) return;
  const shown = JSON.stringify(bad.slice(0, 200));
  if (open.has(bad))
    throw new Error(
      `${shown} is an unfinished task, not a leftover; nothing was saved.\nGợi ý: làm tiếp bằng harnix resume ${bad}, hoặc hủy task khi người dùng yêu cầu.`,
    );
  const nearest = closestMatch(bad, [...known]);
  throw new Error(
    `No leftover has the ref ${shown}; nothing was saved.\nGợi ý: ${nearest === undefined ? "lấy ref từ harnix leftovers --include-done --limit 100." : `có phải ý bạn là ${nearest}?`}`,
  );
}
