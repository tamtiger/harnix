import { describe, expect, it } from "vitest";

import { assertFlagGroups } from "src/commands/workflow-flags.js";
import { FLAG_OWNERS } from "src/commands/workflow-flag-owners.js";
import { actionFlagName } from "src/core/workflow/actions.js";

function message(action: string, flags: Parameters<typeof assertFlagGroups>[1]): string {
  try {
    assertFlagGroups(action, flags);
  } catch (error) {
    return (error as Error).message;
  }
  return "";
}

describe("--task on an action that does not take it", () => {
  const taskActions = FLAG_OWNERS.find((owner) => owner.name === "--task")?.actions ?? [];

  it("keeps the rejection and adds a Gợi ý line naming every action that takes --task", () => {
    const text = message("runCheck", { task: "20260101-000000-x" });

    expect(text).toMatch(/^--task requires /u);
    expect(text).toMatch(/\nGợi ý: /u);
    const hint = text.slice(text.indexOf("Gợi ý:"));
    for (const action of taskActions) expect(hint).toContain(actionFlagName(action));
  });
});

describe("--transition with --task and no --dry-run", () => {
  it("keeps the sentence and adds the two correct commands", () => {
    const text = message("transition", { task: "20260101-000000-x" });

    expect(text).toMatch(/^--task works with workflow --transition only together with --dry-run/u);
    expect(text).toMatch(/\nGợi ý: /u);
    expect(text).toContain("--dry-run");
    expect(text).toContain("harnix resume <id> --force");
  });
});

describe("--add-criterion with missing flags", () => {
  it("reports --text and --check together, with one full example, when both are missing", () => {
    const text = message("addCriterion", {});

    expect(text).toMatch(/^workflow --add-criterion requires --text and --check <check-id>/u);
    expect(text).toMatch(/\nGợi ý: harnix workflow --add-criterion <id> --text /u);
    expect(text).toContain("--check <check-id>");
  });

  it("names only --text when --check is already given", () => {
    const text = message("addCriterion", { check: "chk-1" });

    expect(text).toMatch(/^workflow --add-criterion requires --text/u);
    expect(text).not.toMatch(/requires --text and --check/u);
  });

  it("keeps --add-decision reporting both flags in one error", () => {
    const text = message("addDecision", {});

    expect(text).toContain("--text");
    expect(text).toContain("--rationale");
    expect(text).toMatch(/\nGợi ý: /u);
  });
});
