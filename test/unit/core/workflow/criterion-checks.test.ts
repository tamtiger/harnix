import { describe, expect, it } from "vitest";

import { declareCriterionChecks, uncoveredCriterionMessage } from "src/core/workflow/criterion-checks.js";
import { parseCheckSpec } from "src/core/workflow/init-spec.js";
import { buildCheck } from "test/support/builders.js";

const task = { validationPlan: [buildCheck({ id: "taken" })] };
const spec = (extra = "", id = "new") => parseCheckSpec(`id=${id};command=pnpm test;input=src/**${extra}`, "ac-2");

describe("declareCriterionChecks", () => {
  it("covers the new criterion when the spec names none, and keeps the scope, cwd and description it gives", () => {
    expect(declareCriterionChecks(task, "ac-2", [spec(";scope=full;cwd=svc;description=Cả bộ")])).toEqual([
      {
        id: "new",
        description: "Cả bộ",
        scope: "full",
        required: true,
        command: "pnpm test",
        cwd: "svc",
        criterionIds: ["ac-2"],
        inputs: ["src/**"],
      },
    ]);
  });

  it("refuses a taken id, a repeated id and a spec that does not cover the criterion", () => {
    expect(() => declareCriterionChecks(task, "ac-2", [spec("", "taken")])).toThrow(/--check taken/u);
    expect(() => declareCriterionChecks(task, "ac-2", [spec(), spec()])).toThrow(/new already exists/u);
    expect(() => declareCriterionChecks(task, "ac-2", [spec(";criteria=ac-1")])).toThrow(/must cover ac-2/u);
  });
});

describe("uncoveredCriterionMessage", () => {
  it("shows both ways to cover the criterion, with its id filled in", () => {
    const message = uncoveredCriterionMessage("ac-9");

    expect(message).toContain("--add-criterion ac-9");
    expect(message).toContain("--check <check-id>");
    expect(message).toContain('--with-check "id=<id>;command=<cmd>;input=<glob>"');
  });
});

describe("uncoveredCriterionMessage with existing checks", () => {
  it("lists their ids", () => {
    expect(uncoveredCriterionMessage("ac-2", ["check-suite", "chk-1"])).toContain("check-suite, chk-1");
  });
});
