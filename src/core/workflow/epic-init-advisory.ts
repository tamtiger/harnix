import { listEpicIds, sortEpicIdsNewestFirst } from "src/core/epics/epic-location.js";
import { collectEpicMembersByEpic, type EpicMember } from "src/core/epics/members.js";
import { EPIC_MERGE_MIN_MEMBERS, epicMergeAdvisories } from "./epic-merge-advisory.js";

/**
 * Advisory only (in `advisories` of `--init-epic` and as `notice:` on stderr, also with `--dry-run`): the merge advice that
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

const NAMED_EPICS = 3;

/**
 * One request makes at most one epic, so an epic whose members were all left in planning is most likely the one this
 * request belongs to. Cancelled members do not count, and an epic with a started or finished member is left out.
 */
export function unstartedEpicAdvisories(epics: ReadonlyMap<string, readonly EpicMember[]>): string[] {
  const unstarted = sortEpicIdsNewestFirst(
    [...epics].flatMap(([id, members]) => {
      const active = members.filter((member) => member.status !== "cancelled");
      return active.length > 0 && active.every((member) => member.status === "planning") ? [id] : [];
    }),
  );
  if (unstarted.length === 0) return [];
  const more = unstarted.length - NAMED_EPICS;
  const names = unstarted.slice(0, NAMED_EPICS).join(", ") + (more > 0 ? ` and ${String(more)} more` : "");
  return [
    `not started yet: ${names}. One request makes at most one epic: add this work to it as criteria or slices of a Full task, or open a second epic only when the user agrees; see \`harnix skill harnix-plan --reference epic\`.`,
  ];
}

/** Every live epic with its members, read before the new epic is saved so it never names itself. */
export async function readLiveEpicMembers(harnixRoot: string): Promise<Map<string, EpicMember[]>> {
  return collectEpicMembersByEpic(harnixRoot, await listEpicIds(harnixRoot));
}
