import { describe, expect, it } from "vitest";

import {
  FAILED_CHECK_HINT,
  brownfieldSkillHints,
  implementingSkillHints,
  readySkillHints,
  reviewSkillHints,
  techniqueSkillHints,
} from "src/core/workflow/skill-hints.js";
import { buildCheck, buildTaskV3 } from "test/support/builders.js";

describe("readySkillHints", () => {
  it("points a Full task at the ready self-review and says nothing for a Lite task", () => {
    expect(readySkillHints(buildTaskV3({ mode: "full" })).join("\n")).toContain(
      "harnix skill harnix-plan --reference ready-review",
    );
    expect(readySkillHints(buildTaskV3({ mode: "lite" }))).toEqual([]);
  });
});

describe("implementingSkillHints", () => {
  it("points at harnix-exercise when relevantPaths touch the CLI or skill surface and no exercise check exists", () => {
    const hints = implementingSkillHints(buildTaskV3({ relevantPaths: ["src/commands/skills.ts"] }));

    expect(hints).toHaveLength(1);
    expect(hints[0]).toContain("harnix skill harnix-exercise");
    expect(hints[0]).toContain("src/commands/skills.ts");
  });

  it("stays silent for a non-surface path or when a required exercise check exists", () => {
    expect(implementingSkillHints(buildTaskV3({ relevantPaths: ["src/core/a.ts"] }))).toEqual([]);
    expect(
      implementingSkillHints(
        buildTaskV3({
          relevantPaths: ["src/commands/a.ts"],
          validationPlan: [buildCheck({ id: "chk-exercise-cli" })],
        }),
      ),
    ).toEqual([]);
  });
});

describe("brownfieldSkillHints", () => {
  it("names the brownfield reference when relevantPaths already exist and stays silent otherwise", () => {
    const hints = brownfieldSkillHints(["src/core/a.ts", "src/core/b.ts"], ["src/core/**"]);

    expect(hints).toHaveLength(1);
    expect(hints[0]).toContain("harnix skill harnix-implement --reference brownfield");
    expect(hints[0]).toContain("src/core/a.ts");
    expect(brownfieldSkillHints([], ["src/new.ts"])).toEqual([]);
  });
});

describe("brownfieldSkillHints without relevantPaths", () => {
  it("still names the reference, conditionally", () => {
    const hints = brownfieldSkillHints([], []).join(" ");

    expect(hints).toContain("relevantPaths is empty");
    expect(hints).toContain("--reference brownfield");
  });
});

describe("techniqueSkillHints", () => {
  it.each([
    ["harnix-migration-safety", { title: "Di trú dữ liệu", goal: "Chuyển đổi schema của bảng" }],
    ["harnix-security-lens", { relevantPaths: ["src/auth/session.ts"] }],
    ["harnix-arch-review", { goal: "Đánh giá kiến trúc enterprise" }],
  ])("names %s from the title, goal, criteria or paths", (skill, overrides) => {
    expect(techniqueSkillHints(buildTaskV3(overrides)).join(" ")).toContain(`harnix skill ${skill} --raw`);
  });

  it("stays silent for words that only contain a trigger", () => {
    expect(
      techniqueSkillHints(
        buildTaskV3({ title: "Sửa tên tác giả", goal: "Đổi author trong search", relevantPaths: ["src/core/a.ts"] }),
      ),
    ).toEqual([]);
  });
});

describe("reviewSkillHints", () => {
  it("asks a standalone Full task for a read-only review and leaves an epic member to the epic review", () => {
    expect(reviewSkillHints(buildTaskV3({ mode: "full" })).join("\n")).toContain("harnix skill harnix-review");
    expect(reviewSkillHints(buildTaskV3({ mode: "full", epicId: "20260101-000000-epic" }))).toEqual([]);
  });

  it("says nothing for a Lite task, whose own verification is the review", () => {
    expect(reviewSkillHints(buildTaskV3({ mode: "lite" }))).toEqual([]);
  });
});

describe("FAILED_CHECK_HINT", () => {
  it("is one line naming the debug skill", () => {
    expect(FAILED_CHECK_HINT).toContain("harnix skill harnix-debug --raw");
    expect(FAILED_CHECK_HINT).not.toContain("\n");
  });
});
