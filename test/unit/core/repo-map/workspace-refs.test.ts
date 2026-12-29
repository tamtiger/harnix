import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { findWorkspaceReferences } from "src/core/repo-map/workspace-refs.js";
import { refreshWorkspaceRepoMap } from "src/core/repo-map/workspace.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-workspace-refs-");

describe("findWorkspaceReferences", () => {
  it("names the sub-repository of each hit and stops at the limit", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    for (const name of ["service-a", "service-b"]) {
      await mkdir(join(root, name, ".git"), { recursive: true });
      await writeFile(join(root, name, "package.json"), `{"name":"${name}"}\n`);
      await writeFile(join(root, name, "index.ts"), "export function charge() {}\ncharge();\n");
    }
    await refreshWorkspaceRepoMap(root);

    const all = await findWorkspaceReferences({ root, symbol: "charge", limit: 20 });
    expect([...new Set(all.results.map((item) => item.project))].sort()).toEqual(["service-a", "service-b"]);
    expect(all.truncated).toBe(false);
    const one = await findWorkspaceReferences({ root, symbol: "charge", limit: 1 });
    expect(one.results).toHaveLength(1);
    expect(one.truncated).toBe(true);
  });
});
