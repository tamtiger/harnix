import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { effectiveTimezone, readConfig } from "src/core/config/config.js";
import { platformRecords, type PlatformId } from "src/core/platform/registry.js";
import { atomicWriteFile } from "src/utils/atomic-write.js";
import { formatInstant } from "src/utils/clock.js";
import { resolveSafeHarnixPath, resolveSafeProjectPath } from "src/utils/paths.js";

/** The context hook runs on every prompt; one write an hour is enough to tell a live hook from a dead one. */
export const HOOK_SEEN_INTERVAL_MS = 60 * 60 * 1000;

const DIRECTORY = "hook-seen";
const INSTANT = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}[+-]\d\d:\d\d$/u;

export interface HookSeen {
  platform: PlatformId;
  /** When the context hook of the platform last ran in this project, to within an hour; null when it never did. */
  lastSeen: string | null;
}

const recordPath = async (root: string, platform: PlatformId): Promise<string> =>
  join(await resolveSafeProjectPath(await resolveSafeHarnixPath(root), "tmp"), DIRECTORY, `${platform}.json`);

async function lastSeen(root: string, platform: PlatformId): Promise<string | null> {
  try {
    const record = JSON.parse(await readFile(await recordPath(root, platform), "utf8")) as { lastSeen?: unknown };
    const value = record.lastSeen;
    return typeof value === "string" && INSTANT.test(value) && Number.isFinite(Date.parse(value)) ? value : null;
  } catch {
    return null;
  }
}

/** Notes that the hook ran in this initialized project. Best-effort: the hook must never fail or speak because of it. */
export async function recordHookSeen(root: string, platform: PlatformId, now = Date.now()): Promise<void> {
  try {
    const previous = await lastSeen(root, platform);
    const age = previous === null ? Number.POSITIVE_INFINITY : now - Date.parse(previous);
    if (age >= 0 && age < HOOK_SEEN_INTERVAL_MS) return;
    // Read first: without a valid config there is no project, and nothing is created.
    const timezone = effectiveTimezone(await readConfig(await resolveSafeHarnixPath(root, "config.yaml")));
    const path = await recordPath(root, platform);
    await mkdir(join(path, ".."), { recursive: true });
    await atomicWriteFile(path, JSON.stringify({ lastSeen: formatInstant(now, timezone) }));
  } catch {
    // Best-effort.
  }
}

/** One entry per platform that has a context hook. A fact, not a finding: null may only mean the tool was not used here. */
export async function readHooksSeen(root: string): Promise<HookSeen[]> {
  const platforms = platformRecords().filter((record) => record.contextHook !== null);
  return Promise.all(
    platforms.map(async ({ id }) => {
      const platform = id as PlatformId;
      return { platform, lastSeen: await lastSeen(root, platform) };
    }),
  );
}
