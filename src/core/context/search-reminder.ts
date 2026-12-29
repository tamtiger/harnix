/**
 * The one repo-map reminder a conversation gets after its first symbol search. Unlike the context slots it fails
 * closed: without a writable slot there is no reminder, so a broken cache can never repeat it on every search. The
 * slot holds the state only, never the command that earned it.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { HINT_DIRECTORY, pruneSlots, slotPath } from "src/core/context/session-cache.js";
import type { PlatformId } from "src/core/platform/registry.js";
import { atomicWriteFile } from "src/utils/atomic-write.js";
import { resolveSafeHarnixPath, resolveSafeProjectPath } from "src/utils/paths.js";

/** Static: the marker Antigravity reads later stores no symbol, so neither host names one. */
export const SEARCH_REMINDER =
  "Harnix: for the next symbol search run `harnix repo-map --refs <symbol>` (call sites) or `--outline <path> --symbol <symbol> --body` instead of grep; grep stays right for text.";

export interface SearchReminder {
  readonly root: string;
  readonly platform: PlatformId;
  readonly conversation: string;
}

/**
 * Takes the slot: `sent` when the reminder is shown now, `pending` when a later model call shows it. The exclusive
 * create lets only one of two parallel tool calls win.
 */
export async function claimSearchReminder(reminder: SearchReminder, state: "pending" | "sent"): Promise<boolean> {
  try {
    const directory = await hintDirectory(reminder.root);
    await mkdir(directory, { recursive: true });
    await writeFile(slot(directory, reminder), JSON.stringify({ state }), { flag: "wx" });
    await pruneSlots(directory).catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

/** The reminder text once for a `pending` slot, after it is recorded as `sent`; empty otherwise. */
export async function takePendingSearchReminder(
  root: string,
  platform: PlatformId,
  conversation: string | undefined,
): Promise<string> {
  if (conversation === undefined) return "";
  try {
    const reminder = { root, platform, conversation };
    const path = slot(await hintDirectory(reminder.root), reminder);
    const stored = JSON.parse(await readFile(path, "utf8")) as { state?: unknown };
    if (stored.state !== "pending") return "";
    await atomicWriteFile(path, JSON.stringify({ state: "sent" }));
    return SEARCH_REMINDER;
  } catch {
    return "";
  }
}

const slot = (directory: string, reminder: SearchReminder): string =>
  slotPath(directory, `${reminder.platform}:${reminder.conversation}:repo-map`);

async function hintDirectory(root: string): Promise<string> {
  return join(await resolveSafeProjectPath(await resolveSafeHarnixPath(root), "tmp"), HINT_DIRECTORY);
}
