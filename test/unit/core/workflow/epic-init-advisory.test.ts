import { describe, expect, it } from "vitest";

import type { EpicMember } from "src/core/epics/members.js";
import { epicInitAdvisories } from "src/core/workflow/epic-init-advisory.js";

const member = (overrides: Partial<EpicMember> = {}): EpicMember => ({
  id: "20261201-100000-member",
  status: "planning",
  mode: "lite",
  title: "Member",
  goal: "Member",
  acceptanceCriteriaCount: 1,
  requiredChecks: [{ command: "pnpm test", scope: "full" }],
  ...overrides,
});

describe("epicInitAdvisories", () => {
  it("tells how to choose Full and how to merge when three or more members are all Lite", () => {
    const found = epicInitAdvisories([member({ id: "a" }), member({ id: "b" }), member({ id: "c" })]);

    expect(found.some((line) => line.includes("--mode full") && line.includes("--set-mode full"))).toBe(true);
    expect(found.some((line) => line.includes("harnix skill harnix-plan --reference epic"))).toBe(true);
  });

  it("stays silent for an epic whose members are all Full, even when they share the suite check", () => {
    const found = epicInitAdvisories([
      member({ id: "a", mode: "full", acceptanceCriteriaCount: 4 }),
      member({ id: "b", mode: "full", acceptanceCriteriaCount: 4 }),
      member({ id: "c", mode: "full", acceptanceCriteriaCount: 4 }),
    ]);

    expect(found).toEqual([]);
  });

  it("stays silent below three members", () => {
    expect(epicInitAdvisories([member({ id: "a" }), member({ id: "b" })])).toEqual([]);
  });
});
