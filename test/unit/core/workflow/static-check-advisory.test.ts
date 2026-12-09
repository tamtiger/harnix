import { describe, expect, it } from "vitest";

import { staticCheckAdvisories } from "src/core/workflow/static-check-advisory.js";
import { buildCheck, buildTaskV3 } from "test/support/builders.js";

const withChecks = (...commands: string[]) =>
  buildTaskV3({
    validationPlan: commands.map((command, index) => buildCheck({ id: `check-${index + 1}`, command })),
  });

describe("staticCheckAdvisories", () => {
  it("names the lint and typecheck commands that no required check runs", () => {
    const found = staticCheckAdvisories(withChecks("pnpm run test"), {
      lint: "pnpm run lint",
      typecheck: "pnpm run typecheck",
    });

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("`pnpm run lint`");
    expect(found[0]).toContain("`pnpm run typecheck`");
    expect(found[0]).toContain("--with-lint");
  });

  it("stays silent for a command that a required check already contains", () => {
    const task = withChecks("pnpm run test", "pnpm  run  lint && pnpm run typecheck");

    expect(staticCheckAdvisories(task, { lint: "pnpm run lint", typecheck: "pnpm run typecheck" })).toEqual([]);
  });

  it("names only the command that is still missing", () => {
    const found = staticCheckAdvisories(withChecks("pnpm run lint"), {
      lint: "pnpm run lint",
      typecheck: "pnpm run typecheck",
    });

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("`pnpm run typecheck`");
    expect(found[0]).not.toContain("`pnpm run lint`");
  });

  it("ignores a command that rewrites files and a project with neither command", () => {
    expect(staticCheckAdvisories(withChecks("pnpm run test"), { lint: "eslint . --fix" })).toEqual([]);
    expect(staticCheckAdvisories(withChecks("pnpm run test"), {})).toEqual([]);
  });
});
