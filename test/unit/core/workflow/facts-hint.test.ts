import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { PROJECT_FACTS_PATH, writeProjectFacts } from "src/core/spec/project-facts.js";
import { FACTS_HINT } from "src/core/workflow/facts-hint.js";
import { preflightWorkflow } from "src/core/workflow/preflight.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();

describe("project facts hint in preflight", () => {
  it("appears only once the project no longer matches its facts", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await rm(join(root, PROJECT_FACTS_PATH), { force: true });
    expect(await preflightWorkflow(root)).not.toHaveProperty("projectFactsStale");

    await writeProjectFacts(root);
    const fresh = await preflightWorkflow(root);
    expect(fresh.projectFactsStale).toBe(false);
    expect(fresh.factsHint).toBeUndefined();

    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "vitest run", lint: "eslint ." } }));
    const stale = await preflightWorkflow(root);
    expect(stale.projectFactsStale).toBe(true);
    expect(stale.factsHint).toBe(FACTS_HINT);
  });
});
