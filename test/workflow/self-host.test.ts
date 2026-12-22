import { access, readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import { workflowTemplate } from "src/templates/harnix/workflow.js";
import { sha256 } from "src/utils/hashing.js";
import { packageVersion } from "src/version.js";

describe("repository self-host state", () => {
  it("tracks the current canonical workflow and initialized project surfaces", async () => {
    const root = process.cwd();
    const workflow = await readFile(join(root, ".harnix", "workflow.md"), "utf8");
    const manifest = JSON.parse(await readFile(join(root, ".harnix", ".template-hashes.json"), "utf8")) as {
      entries: Array<{ generatedHash: string; generatorVersion: string; path: string }>;
    };
    const config = parse(await readFile(join(root, ".harnix", "config.yaml"), "utf8")) as { schemaVersion?: number };
    const workflowEntry = manifest.entries.find((entry) => entry.path === ".harnix/workflow.md");

    const fix = "run `pnpm selfhost:sync` to regenerate .harnix/workflow.md and its manifest hash";
    expect(sha256(workflow), `.harnix/workflow.md differs from the template: ${fix}`).toBe(sha256(workflowTemplate));
    expect(workflowEntry?.generatedHash, `manifest hash differs from the template: ${fix}`).toBe(
      sha256(workflowTemplate),
    );
    expect(workflowEntry?.generatorVersion, `manifest generatorVersion differs from package.json: ${fix}`).toBe(
      packageVersion,
    );
    expect(config.schemaVersion).toBe(2);
    await expect(access(join(root, ".harnix", "spec", "guides", "common.md"))).resolves.toBeUndefined();
  });

  it("keeps the rebuildable repository map out of Git", async () => {
    const ignored = await readFile(join(process.cwd(), ".harnix", ".gitignore"), "utf8");
    expect(ignored.split(/\r?\n/u)).toContain("/cache/");
  });
});
