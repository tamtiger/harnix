import { describe, expect, it } from "vitest";

import type { EpicMember } from "src/core/epics/members.js";
import { EPIC_MERGE_MIN_MEMBERS, epicMergeAdvisories } from "src/core/workflow/epic-merge-advisory.js";

const member = (overrides: Partial<EpicMember> = {}): EpicMember => ({
  id: "20261201-100000-member",
  status: "planning",
  mode: "lite",
  title: "Member",
  goal: "Member",
  acceptanceCriteriaCount: 1,
  requiredChecks: [{ command: "pnpm test" }],
  ...overrides,
});

describe("epicMergeAdvisories", () => {
  it("advises merging when three non-cancelled members declare the same required check", () => {
    const found = epicMergeAdvisories([
      member({ id: "a", acceptanceCriteriaCount: 2 }),
      member({ id: "b", acceptanceCriteriaCount: 2 }),
      member({ id: "c", acceptanceCriteriaCount: 2 }),
    ]);

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("3");
    expect(found[0]).toContain("harnix skill harnix-plan --reference epic");
  });

  it("advises merging when every member has at most one criterion, even with different commands", () => {
    const found = epicMergeAdvisories([
      member({ id: "a", requiredChecks: [{ command: "pnpm test a" }] }),
      member({ id: "b", requiredChecks: [{ command: "pnpm test b" }] }),
      member({ id: "c", requiredChecks: [{ command: "pnpm test c" }] }),
    ]);

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("reference epic");
  });

  it("stays silent below the minimum number of non-cancelled members", () => {
    expect(EPIC_MERGE_MIN_MEMBERS).toBe(3);
    expect(
      epicMergeAdvisories([member({ id: "a" }), member({ id: "b" }), member({ id: "c", status: "cancelled" })]),
    ).toEqual([]);
  });

  it("stays silent when members differ in command and each has more than one criterion", () => {
    expect(
      epicMergeAdvisories([
        member({ id: "a", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm test a" }] }),
        member({ id: "b", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm test b" }] }),
        member({ id: "c", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm test c" }] }),
      ]),
    ).toEqual([]);
  });

  it("treats the same command in a different package directory as a different check", () => {
    expect(
      epicMergeAdvisories([
        member({ id: "a", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm test", cwd: "packages/a" }] }),
        member({ id: "b", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm test", cwd: "packages/b" }] }),
        member({ id: "c", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm test", cwd: "packages/c" }] }),
      ]),
    ).toEqual([]);
  });

  it("counts only Lite members, so an epic of Full members is never told to merge", () => {
    expect(
      epicMergeAdvisories([
        member({ id: "a", mode: "full" }),
        member({ id: "b", mode: "full" }),
        member({ id: "c", mode: "full" }),
      ]),
    ).toEqual([]);
  });

  it("does not take the full-scope suite check as a check the members share", () => {
    expect(
      epicMergeAdvisories([
        member({ id: "a", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm run test", scope: "full" }] }),
        member({ id: "b", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm run test", scope: "full" }] }),
        member({ id: "c", acceptanceCriteriaCount: 3, requiredChecks: [{ command: "pnpm run test", scope: "full" }] }),
      ]),
    ).toEqual([]);
  });

  it("ignores cancelled members when counting but keeps them out of the decision", () => {
    const found = epicMergeAdvisories([
      member({ id: "a", acceptanceCriteriaCount: 2 }),
      member({ id: "b", acceptanceCriteriaCount: 2 }),
      member({ id: "c", acceptanceCriteriaCount: 2 }),
      member({ id: "d", status: "cancelled", acceptanceCriteriaCount: 5 }),
    ]);

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("3");
  });
});
