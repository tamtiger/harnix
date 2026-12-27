import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { projectRulesAdvisories } from "src/core/workflow/project-rules-advisory.js";
import { buildCheck, buildTaskV3 } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const createFixture = useTemporaryRepositories("harnix-rules-advisory-");
const task = (command: string, required = true) => buildTaskV3({ validationPlan: [buildCheck({ command, required })] });

describe("projectRulesAdvisories", () => {
  it("is silent without a rules file", async () => {
    expect(await projectRulesAdvisories(await createFixture(), task("pnpm test"))).toEqual([]);
  });

  it("names the command until a required check runs it", async () => {
    const root = await createFixture();
    await mkdir(join(root, ".harnix", "spec"), { recursive: true });
    await writeFile(join(root, ".harnix", "spec", "rules.yaml"), "anything");
    const [message, ...rest] = await projectRulesAdvisories(root, task("pnpm test"));
    expect(message).toContain("No required check runs `harnix tool rules`");
    expect(message).toContain("--with-check");
    expect(rest).toEqual([]);
    expect(await projectRulesAdvisories(root, task("harnix tool rules", false))).toHaveLength(1);
    expect(await projectRulesAdvisories(root, task("node dist/cli.js tool rules src"))).toEqual([]);
  });
});
