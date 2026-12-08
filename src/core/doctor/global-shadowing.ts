import { readFile } from "node:fs/promises";

import { finding, type DoctorFinding } from "src/core/doctor/findings.js";
import type { GlobalDoctorPlatform } from "src/core/doctor/global-types.js";
import { resolveSafeGlobalPath } from "src/core/global/managed-files.js";
import { getPlatform } from "src/core/platform/registry.js";
import { selectedUserRoot, type SelectedUserPlatformRoots, type UserPathRoot } from "src/core/platform/user-paths.js";
import { isMissingPathError } from "src/utils/errno.js";
/** A non-empty shadowing file (for example Codex AGENTS.override.md) takes precedence over the Harnix block. */
export async function inspectShadowingFiles(
  platform: GlobalDoctorPlatform,
  roots: SelectedUserPlatformRoots,
): Promise<DoctorFinding[]> {
  const record = getPlatform(platform);
  const findings: DoctorFinding[] = [];
  for (const shadow of record.shadowingFiles) {
    const root = selectedUserRoot(roots, platform, shadow.rootKey);
    if (root === undefined) continue;
    findings.push(...(await inspectShadowingFile(root, shadow, record.label, record.instructionFile ?? "")));
  }
  return findings;
}

async function inspectShadowingFile(
  root: UserPathRoot,
  shadow: { path: string; code: string; subject: string },
  label: string,
  instructionFile: string,
): Promise<DoctorFinding[]> {
  const display = root.display(shadow.path);
  let path: string;
  try {
    path = await resolveSafeGlobalPath(root, shadow.path);
  } catch {
    return [
      finding(
        `${shadow.code}-invalid`,
        "error",
        display,
        `The ${label} ${shadow.subject} path cannot be inspected safely.`,
        false,
      ),
    ];
  }
  try {
    const content = await readFile(path, "utf8");
    return content.trim().length === 0
      ? []
      : [
          finding(
            `${shadow.code}-shadowed`,
            "warning",
            display,
            `A non-empty ${label} ${shadow.path} takes precedence over the Harnix global ${instructionFile} block.`,
            false,
          ),
        ];
  } catch (error: unknown) {
    if (isMissingPathError(error)) return [];
    return [
      finding(
        `${shadow.code}-invalid`,
        "error",
        display,
        `The ${label} ${shadow.subject} cannot be inspected safely.`,
        false,
      ),
    ];
  }
}
