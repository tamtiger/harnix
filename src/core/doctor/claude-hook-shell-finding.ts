import { readFile } from "node:fs/promises";

import {
  resolveSafeGlobalPath,
  type DesiredGlobalManagedFile,
  type GlobalJsonMemberMatcher,
} from "src/core/global/managed-files.js";
import type { GlobalTarget } from "src/core/global/targets.js";

const CLAUDE_HOOK_SOURCE_IDS = new Set([
  "claude-global-context-hook",
  "claude-global-pretool-hook",
  "claude-global-compact-hook",
]);

export const CLAUDE_HOOK_SHELL_FORM_MESSAGE =
  "The installed Claude Code hook has no `shell` field, so on Windows it depends on Git Bash; `doctor --fix --global` (or `update --global`) adds `shell: powershell`.";

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasShell = (group: unknown): boolean =>
  isRecord(group) && Array.isArray(group.hooks) && group.hooks.some((h) => isRecord(h) && "shell" in h);

function withoutShell(group: unknown): string {
  if (!isRecord(group) || !Array.isArray(group.hooks)) return JSON.stringify(group);
  const hooks = group.hooks.map((handler: unknown) => {
    if (!isRecord(handler)) return handler;
    const { shell: ignored, ...rest } = handler;
    void ignored;
    return rest;
  });
  return JSON.stringify({ ...group, hooks });
}

/**
 * Of the `updated` labels of a Claude target, the ones that differ from the current template only by the missing
 * `shell` field of a hook handler (the older form, which still works). They become one `info` finding each instead of a
 * generic "outdated" warning. Read-only; a `settings.json` that cannot be read leaves every label as it was.
 */
export async function claudeHookShellFormLabels(
  target: GlobalTarget & {
    readonly desired: readonly DesiredGlobalManagedFile[];
    readonly memberMatchers?: ReadonlyMap<string, GlobalJsonMemberMatcher> | undefined;
  },
  updated: readonly string[],
): Promise<string[]> {
  if (target.globalPlatform !== "claude") return [];
  const wanted = target.desired.filter(
    (item) =>
      item.kind === "json-member" &&
      CLAUDE_HOOK_SOURCE_IDS.has(item.sourceId) &&
      hasShell(item.member) &&
      updated.includes(`${item.path}#${item.sourceId}`),
  );
  if (wanted.length === 0) return [];
  let settings: unknown;
  try {
    settings = JSON.parse(await readFile(await resolveSafeGlobalPath(target.root, "settings.json"), "utf8"));
  } catch {
    return [];
  }
  const hooks = isRecord(settings) && isRecord(settings.hooks) ? settings.hooks : {};
  const labels: string[] = [];
  for (const item of wanted) {
    if (item.kind !== "json-member") continue;
    const installed = hooks[item.selector.pointer.split("/").pop() ?? ""];
    const older = Array.isArray(installed)
      ? installed.some((group: unknown) => !hasShell(group) && withoutShell(group) === withoutShell(item.member))
      : false;
    if (older) labels.push(`${item.path}#${item.sourceId}`);
  }
  return labels;
}
