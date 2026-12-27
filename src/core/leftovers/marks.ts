import { appendFile, mkdir, readFile, readdir, stat } from "node:fs/promises";
import { dirname } from "node:path";

import { redactText } from "src/core/tools/redact.js";
import { withWorkflowLock } from "src/core/workflow/workflow-lock.js";
import { formatInstant } from "src/utils/clock.js";
import { isMissingPathError } from "src/utils/errno.js";
import { sha256 } from "src/utils/hashing.js";
import { compareCodeUnits } from "src/utils/order.js";
import { resolveSafeProjectPath } from "src/utils/paths.js";

const FILE_NAME = "leftovers.jsonl";
const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const MIN_NOTE_CHARACTERS = 3;
export const MAX_NOTE_CHARACTERS = 500;
const REF = /^\d{8}-\d{6}-[a-z0-9-]+\/\S(?:.{0,198}\S)?$/u;

export type MarkAction = "done" | "reopen";

/** One line of `.harnix/workspace/<developer>/leftovers.jsonl`; the file only ever grows. */
export interface LeftoverMark {
  schemaVersion: 1;
  generator: "harnix";
  id: string;
  ref: string;
  action: MarkAction;
  /** Why it is done; absent on `reopen`. */
  note?: string;
  recordedAt: string;
}

export interface MarkState {
  /** The mark that counts for each ref. */
  latest: Map<string, LeftoverMark>;
  /** Lines that are not a valid mark; they are ignored, so what they hid is listed again. */
  skippedLines: number;
  /** Mark files that could not be read. */
  skippedFiles: number;
}

export function isRef(value: string): boolean {
  return REF.test(value);
}

export function assertNote(note: string | undefined): string {
  const text = note?.trim() ?? "";
  const length = Array.from(text).length;
  if (length < MIN_NOTE_CHARACTERS || length > MAX_NOTE_CHARACTERS)
    throw new Error(
      `--done needs --note with ${MIN_NOTE_CHARACTERS} to ${MAX_NOTE_CHARACTERS} characters.\nGợi ý: harnix leftovers --done <ref> --note "<bằng chứng đã xong>"`,
    );
  const { secret, "machine-path": path } = redactText(text).redactions;
  if (secret + path > 0)
    throw new Error(
      "--note looks like it holds a secret or a machine path, and the file is shared through Git; nothing was saved.\nGợi ý: viết lại --note, không kèm giá trị bí mật hay đường dẫn tuyệt đối.",
    );
  return text;
}

function parseMark(line: string): LeftoverMark | undefined {
  try {
    const value = JSON.parse(line) as Partial<Record<keyof LeftoverMark, unknown>> | null;
    const valid =
      value?.schemaVersion === 1 &&
      value.generator === "harnix" &&
      typeof value.id === "string" &&
      typeof value.ref === "string" &&
      isRef(value.ref) &&
      (value.action === "reopen" || (value.action === "done" && typeof value.note === "string")) &&
      typeof value.recordedAt === "string" &&
      Number.isFinite(Date.parse(value.recordedAt));
    return valid ? (value as LeftoverMark) : undefined;
  } catch {
    return undefined;
  }
}

/** The later mark counts; at the same instant `reopen` does, so nothing is hidden by a tie. */
function supersedes(next: LeftoverMark, current: LeftoverMark | undefined): boolean {
  if (current === undefined) return true;
  const difference = Date.parse(next.recordedAt) - Date.parse(current.recordedAt);
  return difference > 0 || (difference === 0 && next.action === "reopen");
}

async function developers(harnixRoot: string): Promise<string[]> {
  try {
    const entries = await readdir(await resolveSafeProjectPath(harnixRoot, "workspace"), { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort(compareCodeUnits);
  } catch (error: unknown) {
    if (isMissingPathError(error)) return [];
    throw error;
  }
}

/** The marks of every developer, so what a colleague finished stays finished. */
export async function readMarks(harnixRoot: string): Promise<MarkState> {
  const state: MarkState = { latest: new Map(), skippedLines: 0, skippedFiles: 0 };
  for (const developer of await developers(harnixRoot)) {
    let text: string;
    try {
      const path = await resolveSafeProjectPath(harnixRoot, `workspace/${developer}/${FILE_NAME}`);
      if ((await stat(path)).size > MAX_FILE_BYTES) throw new Error("The mark file is oversized.");
      text = await readFile(path, "utf8");
    } catch (error: unknown) {
      if (!isMissingPathError(error)) state.skippedFiles += 1;
      continue;
    }
    for (const line of text.split(/\r?\n/u)) {
      if (line.trim() === "") continue;
      const mark = parseMark(line);
      if (mark === undefined) state.skippedLines += 1;
      else if (supersedes(mark, state.latest.get(mark.ref))) state.latest.set(mark.ref, mark);
    }
  }
  return state;
}

export interface AppendMarksInput {
  harnixRoot: string;
  developer: string;
  timezone: string;
  now: number;
  action: MarkAction;
  refs: readonly string[];
  note?: string | undefined;
}

/** Appends one line per ref whose state changes and returns those refs; a ref already in that state writes nothing. */
export async function appendMarks(input: AppendMarksInput): Promise<{ changed: string[]; unchanged: string[] }> {
  return withWorkflowLock(input.harnixRoot, async () => {
    const { latest } = await readMarks(input.harnixRoot);
    const isDone = (ref: string): boolean => latest.get(ref)?.action === "done";
    const changed = input.refs.filter((ref) => isDone(ref) !== (input.action === "done"));
    const lines = changed.map((ref) => {
      // Another machine's clock may run ahead; the new mark must still come after the one it replaces.
      const previous = Date.parse(latest.get(ref)?.recordedAt ?? "");
      const instant = Number.isFinite(previous) ? Math.max(input.now, previous + 1) : input.now;
      const recordedAt = formatInstant(instant, input.timezone);
      const mark: LeftoverMark = {
        schemaVersion: 1,
        generator: "harnix",
        id: `mark-${sha256([ref, input.action, recordedAt].join("|")).slice(0, 16)}`,
        ref,
        action: input.action,
        ...(input.note === undefined ? {} : { note: input.note }),
        recordedAt,
      };
      return JSON.stringify(mark);
    });
    if (lines.length > 0) await appendLines(input.harnixRoot, input.developer, lines);
    return { changed, unchanged: input.refs.filter((ref) => !changed.includes(ref)) };
  });
}

async function appendLines(harnixRoot: string, developer: string, lines: readonly string[]): Promise<void> {
  const path = await resolveSafeProjectPath(harnixRoot, `workspace/${developer}/${FILE_NAME}`);
  await mkdir(dirname(path), { recursive: true });
  const existing = await readFile(path, "utf8").catch((error: unknown) => {
    if (isMissingPathError(error)) return "";
    throw error;
  });
  // A line cut off by a crash must not swallow the first new one.
  const separator = existing === "" || existing.endsWith("\n") ? "" : "\n";
  await appendFile(path, `${separator}${lines.join("\n")}\n`, "utf8");
}
