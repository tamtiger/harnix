import type { EpicMember } from "src/core/epics/members.js";
import { EPIC_MERGE_MIN_MEMBERS, epicMergeAdvisories } from "./epic-merge-advisory.js";

/**
 * Advisory only (printed as `notice:` on stderr by `--init-epic`, also with `--dry-run`): the merge advice that
 * otherwise appears at the first member's ready/ready, plus how to get Full members when three or more are all Lite.
 * It changes no result, exit code or record.
 */
export function epicInitAdvisories(members: readonly EpicMember[]): string[] {
  const active = members.filter((member) => member.status !== "cancelled");
  const advisories = epicMergeAdvisories(active);
  if (active.length >= EPIC_MERGE_MIN_MEMBERS && active.every((member) => member.mode !== "full"))
    advisories.push(
      "every member is Lite: pass --mode full to --init-epic, or raise a planning member with `harnix workflow --set-mode full --task <id>`; merge members of one module or one check into a single Full task with several criteria.",
    );
  return advisories;
}
