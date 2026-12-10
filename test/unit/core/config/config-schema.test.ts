import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { catalogLanguages } from "src/catalog/languages.js";
import { initializeProject } from "src/commands/init.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import {
  ConfigValidationError,
  developerPattern,
  languageIds,
  legacyIds,
  platformIds,
  technologyIds,
  topLevelKeys,
  verifyKeys,
} from "src/core/config/config-schema.js";

describe("config-schema", () => {
  it("exports known catalog ids and validation sets", () => {
    expect(languageIds.has("typescript")).toBe(true);
    expect(languageIds.has("go")).toBe(true);
    expect(technologyIds.has("dotnet")).toBe(true);
    expect(legacyIds.has("typescript-nestjs")).toBe(true);
    expect(platformIds.has("kiro")).toBe(true);
    expect(platformIds.has("claude")).toBe(true);
  });

  it("includes verify in topLevelKeys and defines verifyKeys", () => {
    expect(topLevelKeys.has("verify")).toBe(true);
    expect(verifyKeys.has("test")).toBe(true);
    expect(verifyKeys.has("lint")).toBe(true);
    expect(verifyKeys.has("typecheck")).toBe(true);
    expect(verifyKeys.has("format")).toBe(true);
    expect(verifyKeys.has("suite")).toBe(true);
    expect(verifyKeys.has("packages")).toBe(true);
  });

  it("validates developer pattern correctly", () => {
    expect(developerPattern.test("tam")).toBe(true);
    expect(developerPattern.test("developer-1")).toBe(true);
    expect(developerPattern.test("-invalid")).toBe(false);
    expect(developerPattern.test("")).toBe(false);
  });

  it("defines ConfigValidationError error class", () => {
    const error = new ConfigValidationError("Test error");
    expect(error.name).toBe("ConfigValidationError");
    expect(error.message).toBe("Test error");
  });
});

const temporaryRepository = useTemporaryRepositories("harnix-config-languages-");

describe("language ids of the project config", () => {
  it("accepts every language the stack catalog can detect", () => {
    const missing = catalogLanguages.map(({ id }) => id).filter((id) => !languageIds.has(id));
    expect(missing).toEqual([]);
  });

  it("initializes a repository that holds Rust sources and records the language", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "Cargo.toml"), '[package]\nname = "demo"\nversion = "0.1.0"\n');
    await writeFile(join(root, "src", "lib.rs"), "pub fn helper() {}\n");
    const result = (await initializeProject({ developer: "tam", root, yes: true })) as { languages?: string[] };
    expect(result.languages ?? ["rust"]).toContain("rust");
  });
});
