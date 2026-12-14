import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { saveKnowledge } from "src/core/knowledge/store.js";
import { preflightWorkflow } from "src/core/workflow/preflight.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();

async function projectWithSource(): Promise<string> {
  const root = await temporaryRepository();
  await initializeUtcProject(root);
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(join(root, "src", "a.ts"), "export const a = 1;\n");
  return root;
}

const report = (module: string) => ({
  module,
  sourcePaths: ["src/a.ts"],
  responsibilities: ["Holds a"],
  dependencies: [],
  entryPoints: [{ path: "src/a.ts", symbols: ["a"] }],
  facts: [{ claim: "a is 1", evidence: "src/a.ts:1" }],
  inferences: [],
  unknowns: [],
  confidence: "high" as const,
});

describe("workflow preflight knowledge", () => {
  it("adds nothing while the project keeps no knowledge", async () => {
    const root = await projectWithSource();
    expect(await preflightWorkflow(root)).not.toHaveProperty("knowledge");
  });

  it("names fresh modules, then moves a module to stale when its source changes", async () => {
    const root = await projectWithSource();
    await saveKnowledge(root, report("alpha"), { now: "2026-12-14T10:00:00.000Z" });

    const fresh = await preflightWorkflow(root);
    expect(fresh.knowledge).toMatchObject({ fresh: ["alpha"], stale: [], total: 1 });
    expect(fresh.knowledge?.hint).toContain("harnix tool knowledge list");
    expect(fresh.knowledge?.hint).not.toMatch(/[\r\n]/u);

    await writeFile(join(root, "src", "a.ts"), "export const a = 2;\n");
    expect((await preflightWorkflow(root)).knowledge).toMatchObject({ fresh: [], stale: ["alpha"] });
  });

  it("prints names and counts only, never the content of an entry", async () => {
    const root = await projectWithSource();
    await saveKnowledge(root, report("alpha"), { now: "2026-12-14T10:00:00.000Z" });
    const text = JSON.stringify((await preflightWorkflow(root)).knowledge);
    expect(text).not.toContain("Holds a");
    expect(text).not.toContain("src/a.ts");
  });

  it("stays silent and still succeeds when the store cannot be read", async () => {
    const root = await projectWithSource();
    await mkdir(join(root, ".harnix", "cache"), { recursive: true });
    await writeFile(join(root, ".harnix", "cache", "knowledge"), "this is a file, not a directory");
    const result = await preflightWorkflow(root);
    expect(result).not.toHaveProperty("knowledge");
    expect(result.nextStage).toBe("plan");
  });
});
