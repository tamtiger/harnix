import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { refreshRepoMap } from "src/core/repo-map/service.js";
import { compactContext, repoMapContext } from "src/core/repo-map/context.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-context-");

async function fixture(): Promise<string> {
  const root = await temporaryRepository();
  await mkdir(join(root, "src"), { recursive: true });
  await mkdir(join(root, "test"), { recursive: true });
  await writeFile(join(root, "src", "dep.ts"), "export const dependency = true;\n");
  await writeFile(
    join(root, "src", "billing.ts"),
    "import './dep';\nexport function bill(orderId: string) { return orderId; }\nexport class Invoice {}\n",
  );
  await writeFile(join(root, "src", "api.ts"), "import './billing';\nexport const api = true;\n");
  await writeFile(
    join(root, "test", "billing.test.ts"),
    ["import { bill } from '..", "/src/billing';\nbill('a');\n"].join(""),
  );
  await initializeProject({ developer: "tam", root, yes: true });
  await refreshRepoMap({ root });
  return root;
}

describe("repoMapContext", () => {
  it("gathers the outline, the dependents and the tests of one file in a single result", async () => {
    const root = await fixture();
    const result = await repoMapContext({ root, target: "src/billing.ts", limit: 10, depth: 2 });
    expect(result).toMatchObject({ generator: "harnix", schemaVersion: 1, scope: "project", status: "ready" });
    expect(result.target).toBe("src/billing.ts");
    expect(result.outline.symbols.map((symbol) => symbol.name)).toEqual(expect.arrayContaining(["bill", "Invoice"]));
    expect(result.impact.dependencies).toContain("src/dep.ts");
    expect(result.impact.dependents).toEqual(expect.arrayContaining([expect.objectContaining({ path: "src/api.ts" })]));
    expect(result.tests.tests).toContain("test/billing.test.ts");
  });

  it("caps every part at the limit and flags each cut", async () => {
    const root = await fixture();
    const result = await repoMapContext({ root, target: "src/billing.ts", limit: 1, depth: 2 });
    expect(result.outline.symbols).toHaveLength(1);
    expect(result.outline.truncated).toBe(true);
  });

  it("shortens each part with the compact format", async () => {
    const root = await fixture();
    const compact = compactContext(await repoMapContext({ root, target: "src/billing.ts", limit: 10, depth: 2 }));
    expect(compact.format).toBe("compact");
    expect((compact.outline as { symbols: unknown[] }).symbols[0]).toEqual(expect.any(String));
    expect((compact.impact as { dependents: unknown[] }).dependents[0]).toEqual(
      expect.stringMatching(/^src\/api\.ts@\d+$/u),
    );
  });

  it("answers not-found with the nearest mapped paths instead of three empty parts", async () => {
    const root = await fixture();
    const result = await repoMapContext({ root, target: "billing.ts", limit: 10, depth: 2 });
    expect(result.status).toBe("not-found");
    expect(result.suggestions).toContain("src/billing.ts");
    expect(result.outline.symbols).toEqual([]);
  });
});
