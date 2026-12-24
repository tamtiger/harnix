/** An epic with more members than this is more likely over-split than well sized. */
export const EPIC_MEMBER_SOFT_LIMIT = 4;

/**
 * Advisory only (in `advisories` of `--init-epic` and as `notice:` on stderr, also for `--dry-run`): every member pays a full
 * lifecycle, so many small members of one kind are better merged into one task with several criteria. It changes no
 * result, exit code or record.
 */
export function epicSizeAdvisories(memberCount: number): string[] {
  if (memberCount <= EPIC_MEMBER_SOFT_LIMIT) return [];
  return [
    `epic has ${memberCount} members (more than ${EPIC_MEMBER_SOFT_LIMIT}): merge members of one module, one kind and one focused check into one task with several criteria; see \`harnix skill harnix-plan --reference epic\`.`,
  ];
}
