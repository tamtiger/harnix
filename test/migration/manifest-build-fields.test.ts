import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { ManagedManifestError, readManifest, validateManifest, writeManifest } from "src/core/managed/project-files.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-manifest-build-");
const entry = {
  path: "a.md",
  sourceId: "s",
  scope: "project",
  generatedHash: "0".repeat(64),
  generatorVersion: "2.0.0",
};
const old = { generator: "harnix", schemaVersion: 1, entries: [entry] };

describe("project manifest build fields", () => {
  it("reads a manifest written before the fields existed and writes it back without inventing them", async () => {
    const path = join(await temporaryRepository(), "manifest.json");
    await writeFile(path, JSON.stringify(old));

    const manifest = await readManifest(path);
    await writeManifest(path, manifest);

    expect(manifest).toEqual(old);
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual(old);
  });

  it("reads a valid sourceCommit and artifactSha256, and a write from source never keeps an earlier build's stamp", async () => {
    const path = join(await temporaryRepository(), "manifest.json");
    const built = { ...old, sourceCommit: "a".repeat(40), artifactSha256: "b".repeat(64) };
    await writeFile(path, JSON.stringify(built));

    expect(await readManifest(path)).toEqual(built);
    await writeManifest(path, await readManifest(path));

    expect(JSON.parse(await readFile(path, "utf8"))).toEqual(old);
  });

  it("rejects a malformed commit or hash, and any path-like value", () => {
    expect(() => validateManifest({ ...old, sourceCommit: "not-hex" })).toThrow(ManagedManifestError);
    expect(() => validateManifest({ ...old, artifactSha256: "abc" })).toThrow(ManagedManifestError);
    expect(() => validateManifest({ ...old, sourceCommit: "C:/repo/harnix" })).toThrow(ManagedManifestError);
    expect(() => validateManifest({ ...old, sourceCommit: 7 })).toThrow(ManagedManifestError);
  });
});
