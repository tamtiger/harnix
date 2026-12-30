import { describe, expect, it } from "vitest";

import type { EpicMember } from "src/core/epics/members.js";
import { epicInitAdvisories, unstartedEpicAdvisories } from "src/core/workflow/epic-init-advisory.js";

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

describe("unstartedEpicAdvisories", () => {
  const NOW = Date.parse("2026-12-10T00:00:00Z");

  it("leaves out an epic nobody started for more than 30 days", () => {
    const epics = new Map([
      ["20261021-090000-old", [member()]],
      ["20261201-090000-recent", [member()]],
    ]);

    const [line] = unstartedEpicAdvisories(epics, NOW);

    expect(line).toContain("20261201-090000-recent");
    expect(line).not.toContain("20261021-090000-old");
  });
  const advise = (...statuses: string[]) =>
    unstartedEpicAdvisories(new Map([["20261201-090000-other", statuses.map((status) => member({ status }))]]), NOW);

  it("names an epic nobody started and asks for the user's agreement before a second one", () => {
    const [line, ...rest] = advise("planning", "planning", "cancelled");

    expect(rest).toEqual([]);
    expect(line).toContain("20261201-090000-other");
    expect(line).toMatch(/one request.*one epic/iu);
    expect(line).toMatch(/user/u);
  });

  it.each([
    ["started", ["in_progress", "planning"]],
    ["ready for its first member", ["ready", "planning"]],
    ["partly done", ["completed", "planning"]],
    ["finished", ["completed", "completed"]],
    ["cancelled", ["cancelled", "cancelled"]],
    ["empty", []],
  ])("stays silent for an epic that is %s", (_name, statuses) => {
    expect(advise(...statuses)).toEqual([]);
  });

  it("lists at most three epics, newest first, and counts the rest", () => {
    const epics = new Map(
      [1, 2, 3, 4, 5].map((day) => [`2026120${String(day)}-090000-epic`, [member()]] as [string, EpicMember[]]),
    );

    const [line] = unstartedEpicAdvisories(epics, NOW);

    expect(line).toContain("20261205-090000-epic, 20261204-090000-epic, 20261203-090000-epic and 2 more");
    expect(line).not.toContain("20261202-090000-epic");
  });
});
