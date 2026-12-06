import type { EpicMember } from "src/core/epics/members.js";

/** Fewer non-cancelled members than this are never worth merging into one task. */
export const EPIC_MERGE_MIN_MEMBERS = 3;

function checkKeys(member: EpicMember): Set<string> {
  return new Set(member.requiredChecks.map((check) => `${check.cwd ?? ""}\u0000${check.command}`));
}

/** True when every member declares at least one required check and they share one identical check. */
function allShareRequiredCheck(members: readonly EpicMember[]): boolean {
  let shared: Set<string> | undefined;
  for (const member of members) {
    const keys = checkKeys(member);
    if (keys.size === 0) return false;
    if (shared === undefined) {
      shared = keys;
      continue;
    }
    for (const key of shared) if (!keys.has(key)) shared.delete(key);
    if (shared.size === 0) return false;
  }
  return shared !== undefined && shared.size > 0;
}

/**
 * Advisory only (printed as `notice:` on stderr when an epic member enters ready/ready): an epic whose non-cancelled
 * members declare the same required check, or each have at most one criterion, is better merged into one Full task
 * with several criteria. It changes no result, exit code or record.
 */
export function epicMergeAdvisories(members: readonly EpicMember[]): string[] {
  const active = members.filter((member) => member.status !== "cancelled");
  if (active.length < EPIC_MERGE_MIN_MEMBERS) return [];
  const singleCriterion = active.every((member) => member.acceptanceCriteriaCount <= 1);
  if (!singleCriterion && !allShareRequiredCheck(active)) return [];
  return [
    `epic has ${active.length} non-cancelled members with the same required check or at most one criterion: merge them into one Full task with several criteria instead of many members; see \`harnix skill harnix-plan --reference epic\`.`,
  ];
}
