import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  ConfigValidationError,
  createConfig,
  effectiveTimezone,
  migrateConfig,
  readConfig,
  readConfigDocument,
  validateConfig,
  writeConfig,
} from "src/core/config/config.js";
import { FOREIGN_ENCODINGS, reencodeFile } from "test/support/encodings.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const createFixture = useTemporaryRepositories("harnix-config-");

describe("Harnix config v2", () => {
  it("creates a deterministic valid default config", () => {
    expect(
      createConfig({
        developer: "tam",
        languages: ["go", "go"],
        technologies: ["vue", "vue"],
        packages: [{ path: ".", languages: ["go"], technologies: ["vue"] }],
        timezone: "Asia/Ho_Chi_Minh",
      }),
    ).toEqual({
      context: { maxCharacters: 24000, tokenApproximation: 4 },
      developer: "tam",
      generator: "harnix",
      languages: ["go"],
      technologies: ["vue"],
      packages: [{ languages: ["go"], path: ".", technologies: ["vue"] }],
      platforms: [],
      runtime: { fullContext: false, research: "conditional" },
      schemaVersion: 2,
      timezone: "Asia/Ho_Chi_Minh",
    });
  });

  it("defaults the timezone to the system zone at creation and validates IANA names", () => {
    const created = createConfig({ developer: "tam" });

    expect(typeof created.timezone).toBe("string");
    expect(() => validateConfig(created)).not.toThrow();
    expect(() => validateConfig({ ...created, timezone: "Not/AZone" })).toThrow(ConfigValidationError);
    expect(() => validateConfig({ ...created, timezone: "" })).toThrow(ConfigValidationError);
  });

  it("still reads a config written before timezone existed and falls back to the system zone", async () => {
    const root = await createFixture();
    const path = join(root, "config.yaml");
    await writeFile(
      path,
      [
        "generator: harnix",
        "schemaVersion: 2",
        "developer: tam",
        "languages: []",
        "technologies: []",
        "packages: []",
        "platforms: []",
        "context:",
        "  maxCharacters: 24000",
        "  tokenApproximation: 4",
        "runtime:",
        "  research: conditional",
        "  fullContext: false",
        "",
      ].join("\n"),
    );

    const config = await readConfig(path);

    expect(config.timezone).toBeUndefined();
    expect(effectiveTimezone(config)).toBe(effectiveTimezone({}));
    expect(await readFile(path, "utf8")).not.toContain("timezone");
  });

  it.each(FOREIGN_ENCODINGS)("refuses a %s config instead of reading it with replaced characters", async (encoding) => {
    const path = join(await createFixture(), "config.yaml");
    await writeConfig(path, createConfig({ developer: "tam", languages: ["go"] }));
    const bytes = await reencodeFile(path, encoding);

    await expect(readConfig(path)).rejects.toThrow(/not UTF-8: save it as UTF-8/u);
    expect((await readFile(path)).equals(bytes)).toBe(true);
  });

  it("names the broken line and the repair, and never quotes the file", async () => {
    const root = await createFixture();
    const path = join(root, "config.yaml");
    await writeFile(path, "generator: harnix\nlanguages:\n  - ts\n note: private words\n");

    const error = await readConfig(path).catch((reason: unknown) => reason as Error);

    expect(error).toBeInstanceOf(ConfigValidationError);
    expect((error as Error).message).toMatch(
      /invalid at line \d+ \([A-Z_]+\)\. Correct that line .* restore the file from Git/u,
    );
    expect((error as Error).message).not.toContain("private words");
  });

  it("hides the system error of a config it cannot read, and still reports a missing one as missing", async () => {
    const root = await createFixture();
    await mkdir(join(root, "config.yaml"));

    await expect(readConfig(join(root, "config.yaml"))).rejects.toThrow(ConfigValidationError);
    await expect(readConfig(join(root, "config.yaml"))).rejects.toThrow("Harnix config YAML is invalid.");
    await expect(readConfig(join(root, "absent.yaml"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("persists a configured timezone in the written YAML", async () => {
    const root = await createFixture();
    const path = join(root, "config.yaml");
    await writeConfig(path, createConfig({ developer: "tam", timezone: "Asia/Ho_Chi_Minh" }));

    expect(await readFile(path, "utf8")).toContain("timezone: Asia/Ho_Chi_Minh");
    expect((await readConfig(path)).timezone).toBe("Asia/Ho_Chi_Minh");
  });

  it("should_accept_claude_as_a_supported_platform_when_creating_config", () => {
    const config = createConfig({ developer: "tam", platforms: ["kiro", "claude", "claude"] });

    expect(config.platforms).toEqual(["claude", "kiro"]);
    expect(() => validateConfig(config)).not.toThrow();
  });

  it("should_sort_unicode_package_paths_by_code_unit_when_creating_config", () => {
    const config = createConfig({
      developer: "tam",
      packages: [
        { path: "ä-package", languages: [], technologies: [] },
        { path: "z-package", languages: [], technologies: [] },
      ],
    });

    expect(config.packages.map(({ path }) => path)).toEqual(["z-package", "ä-package"]);
  });

  it.each([
    [{ developer: "invalid user" }],
    [{ languages: ["invalid"] }],
    [{ technologies: ["invalid"] }],
    [{ packages: [{ path: "../escape", languages: ["go"], technologies: [] }] }],
    [{ platforms: ["gemini"] }],
    [{ context: { maxCharacters: 0, tokenApproximation: 4 } }],
    [{ schemaVersion: 3 }],
  ])("rejects invalid config %j", (override) => {
    expect(() => validateConfig({ ...createConfig({ developer: "tam" }), ...override })).toThrow(ConfigValidationError);
  });

  it("round-trips compatible unknown keys without changing known schema values", async () => {
    const root = await createFixture();
    const path = join(root, "config.yaml");
    await writeFile(
      path,
      [
        "generator: harnix",
        "schemaVersion: 2",
        "developer: tam",
        "languages: [go]",
        "technologies: [vue]",
        "packages:",
        "  - path: .",
        "    languages: [go]",
        "    technologies: [vue]",
        "    packageNote: keep package",
        "platforms: []",
        "context: { maxCharacters: 24000, tokenApproximation: 4, contextNote: keep context }",
        "runtime: { research: conditional, fullContext: false, runtimeNote: keep runtime }",
        "futureCompatibleNote: preserve me",
        "",
      ].join("\n"),
    );

    const config = await readConfig(path);
    await writeConfig(path, config);

    const output = await readFile(path, "utf8");
    expect(output).toContain("futureCompatibleNote: preserve me");
    expect(output).toContain("packageNote: keep package");
    expect(output).toContain("contextNote: keep context");
    expect(output).toContain("runtimeNote: keep runtime");
  });

  it("normalizes every valid v1 stack ID in memory without writing", async () => {
    const root = await createFixture();
    const path = join(root, "config.yaml");
    const original = [
      "generator: harnix",
      "schemaVersion: 1",
      "developer: tam",
      "languages: [csharp-dotnet-abp, go, java-spring, php, python, react-web, typescript-nestjs, vue]",
      "packages:",
      "  - path: .",
      "    languages: [csharp-dotnet-abp, react-web]",
      "    packageNote: keep",
      "platforms: []",
      "context: { maxCharacters: 24000, tokenApproximation: 4 }",
      "runtime: { research: conditional, fullContext: false }",
      "futureCompatibleNote: keep",
      "",
    ].join("\n");
    await writeFile(path, original);

    const document = await readConfigDocument(path);

    expect(document.sourceSchemaVersion).toBe(1);
    expect(document.config.languages).toEqual(["csharp", "go", "java", "php", "python", "typescript"]);
    expect(document.config.technologies).toEqual(["abp", "dotnet", "nestjs", "react-web", "spring", "vue"]);
    expect(document.config.packages).toEqual([
      { languages: ["csharp"], packageNote: "keep", path: ".", technologies: ["abp", "dotnet", "react-web"] },
    ]);
    await expect(readFile(path, "utf8")).resolves.toBe(original);
  });

  it("migrates v1 atomically and idempotently without rescanning", async () => {
    const root = await createFixture();
    const path = join(root, "config.yaml");
    await writeFile(
      path,
      [
        "generator: harnix",
        "schemaVersion: 1",
        "developer: tam",
        "languages: [typescript-nestjs]",
        "packages: [{ path: ., languages: [typescript-nestjs] }]",
        "platforms: []",
        "context: { maxCharacters: 24000, tokenApproximation: 4 }",
        "runtime: { research: conditional, fullContext: false }",
        "unknown: keep",
        "",
      ].join("\n"),
    );

    await expect(migrateConfig(path)).resolves.toMatchObject({ status: "migrated", config: { schemaVersion: 2 } });
    const migrated = await readFile(path, "utf8");
    expect(migrated).toContain("schemaVersion: 2");
    expect(migrated).toContain("languages:\n  - typescript");
    expect(migrated).toContain("technologies:\n  - nestjs");
    expect(migrated).toContain("unknown: keep");
    await expect(migrateConfig(path)).resolves.toMatchObject({ status: "unchanged" });
    await expect(readFile(path, "utf8")).resolves.toBe(migrated);
  });

  it.each([
    ["future", "generator: harnix\nschemaVersion: 3\n"],
    ["corrupt", "generator: [invalid"],
  ])("rejects %s state before write", async (_name, content) => {
    const root = await createFixture();
    const path = join(root, "config.yaml");
    await writeFile(path, content);
    await expect(migrateConfig(path)).rejects.toThrow(ConfigValidationError);
    await expect(readFile(path, "utf8")).resolves.toBe(content);
  });

  it("persists and reads verify section in config.yaml", async () => {
    const root = await createFixture();
    const path = join(root, "config.yaml");
    const configWithVerify = createConfig({
      developer: "tam",
      verify: {
        test: "pnpm test",
        lint: "pnpm lint",
        typecheck: "pnpm typecheck",
        format: "pnpm format:check",
        packages: [
          {
            path: "packages/core",
            test: "pnpm --filter core test",
          },
        ],
      },
    });

    await writeConfig(path, configWithVerify);
    const read = await readConfig(path);
    expect(read.verify).toEqual({
      test: "pnpm test",
      lint: "pnpm lint",
      typecheck: "pnpm typecheck",
      format: "pnpm format:check",
      packages: [
        {
          path: "packages/core",
          test: "pnpm --filter core test",
        },
      ],
    });
    const rawYaml = await readFile(path, "utf8");
    expect(rawYaml).toContain("verify:");
    expect(rawYaml).toContain("test: pnpm test");
    expect(rawYaml).toContain("path: packages/core");
  });
});
