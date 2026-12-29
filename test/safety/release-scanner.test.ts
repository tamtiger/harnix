import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

// The release scanner is deliberately exercised through its real script helpers so
// negative fixtures cover the same checks used by `pnpm scan:release`.
type ReleaseScanner = {
  assertAttribution(notice: string): void;
  assertLockfileSources(lockfile: string, packageJson: Record<string, unknown>): void;
  assertExpectedGlobalSurfaces(home: string): Promise<void>;
  assertNonHarnixContextNoOutput(stdout: string, stderr?: string): void;
  assertNonHarnixContextPerformance(samples: number[]): {
    max: number;
    median: number;
    p95: number;
    repetitions: number;
    samples: number[];
  };
  assertNoDeadPackagedImports(
    packageRoot: string,
    packageJson: { dependencies?: Record<string, string> },
    options?: { resolveBareSpecifier?(specifier: string): string },
  ): Promise<void>;
  assertNoProjectLocalPlatformSurfaces(project: string): Promise<void>;
  assertSingleHarnixExecutable(packageJson: { bin?: Record<string, string> }): void;
  assertSingleHooks(home: string): Promise<void>;
  assertTarballListing(listing: string[]): Promise<void>;
  contextFastPathArguments(platform: "kiro" | "antigravity" | "codex"): string[];
  scanTextFiles(files: string[], scope: string, generated: boolean): Promise<void>;
};

const releaseScanner = (await import(
  new URL("../../scripts/scan-release.mjs", import.meta.url).href
)) as ReleaseScanner;
const {
  assertAttribution,
  assertExpectedGlobalSurfaces,
  assertLockfileSources,
  assertNonHarnixContextNoOutput,
  assertNonHarnixContextPerformance,
  assertNoDeadPackagedImports,
  assertNoProjectLocalPlatformSurfaces,
  assertSingleHarnixExecutable,
  assertSingleHooks,
  assertTarballListing,
  contextFastPathArguments,
  scanTextFiles,
} = releaseScanner;
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const fixture = useTemporaryRepositories("harnix-release-scanner-");

async function writeFixtureFile(root: string, relativePath: string, content: string): Promise<string> {
  const path = join(root, ...relativePath.split("/"));
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
  return path;
}

describe("release scanner negative fixtures", () => {
  it.each([
    ["machine_path", "C:\\Users\\release-user\\secret.txt", /Machine path found/u],
    ["machine_path_forward_slash", "C:/Users/release-user/secret.txt", /Machine path found/u],
    ["machine_path_macos", "/Users/release-user/secret.txt", /Machine path found/u],
    ["machine_path_unc", "\\\\server\\private-share\\release-user\\secret.txt", /Machine path found/u],
    ["secret", 'api_key = "12345678"', /Potential secret found/u], // harnix-ignore-secret: fake value the scanner must reject
    ["unquoted_secret", "token=12345678", /Potential secret found/u],
    ["unquoted_alphabetic_secret", "token=abcdefgh", /Potential secret found/u],
    ["unquoted_colon_secret", "token: abcdefgh", /Potential secret found/u],
    ["required_todo", "REQUIRED TODO: ship this", /Required TODO found/u],
  ])("should_reject_%s_when_packaged_text_contains_a_release_violation", async (_category, content, error) => {
    const root = await fixture();
    const file = await writeFixtureFile(root, "dist/index.js", content);

    await expect(scanTextFiles([file], "negative fixture", false)).rejects.toThrow(error);
  });

  it.each([
    ["aws_access_key", "AKIA" + "IOSFODNN7EXAMPLE"],
    ["github_classic_token", "gh" + "p_16C7e42F292c6912E7710c838347Ae178B4a"],
    [
      "github_fine_grained_token",
      "github_pat_" +
        "11AAAAAAA0aaaaaaaaaaaa_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    ],
    ["stripe_live_key", "sk_live_" + "4eC39HqLyjWDarjtT1zdp7dc"],
    ["stripe_restricted_key", "rk_live_" + "4eC39HqLyjWDarjtT1zdp7dc"],
    ["slack_token", "xoxb-" + "1234567890-abcdefghijklmnop"],
    ["google_api_key", "AIza" + "SyD-9tSrke72PouQMnMX-a7eZSW0jkFMBWY"],
    ["anthropic_api_key", "sk-ant-" + "api03-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"],
    ["private_key_header", "-----BEGIN " + "RSA PRIVATE KEY-----"],
    ["jwt_three_part_token", "eyJhbGciOiJIUzI1NiJ9" + "." + "eyJzdWIiOiIxMjMifQ" + "." + "abcdefghijklmnopqrstuv"],
    ["database_connection_string_with_credential", "postgres://admin:" + "Sup3rS3cret" + "@db.internal:5432/app"],
  ])("should_reject_%s_when_packaged_text_contains_a_structured_secret", async (_category, content) => {
    const root = await fixture();
    const file = await writeFixtureFile(root, "dist/index.js", content);

    await expect(scanTextFiles([file], "negative fixture", false)).rejects.toThrow(/Potential secret found/u);
  });

  it("should_accept_ordinary_prose_and_identifiers_without_a_structured_secret_shape", async () => {
    const root = await fixture();
    const file = await writeFixtureFile(
      root,
      "dist/index.js",
      'export const releaseNotes = "See CHANGELOG for the AKIA-style example naming convention.";\n',
    );

    await expect(scanTextFiles([file], "negative control", false)).resolves.toBeUndefined();
  });

  it("should_accept_code_like_escaped_path_separators_without_treating_them_as_a_UNC_path", async () => {
    const root = await fixture();
    const file = await writeFixtureFile(root, "dist/index.js", 'const separators = ["\\\\", "/"];\n');

    await expect(scanTextFiles([file], "negative control", false)).resolves.toBeUndefined();
  });

  it("should_accept_an_HTTPS_URL_without_treating_its_authority_as_a_UNC_path", async () => {
    const root = await fixture();
    const file = await writeFixtureFile(root, "LICENSE", "License text: https://www.gnu.org/licenses/example\n");

    await expect(scanTextFiles([file], "negative control", false)).resolves.toBeUndefined();
  });

  it("should_accept_a_capitalized_TypeScript_type_annotation_without_treating_it_as_a_secret", async () => {
    const root = await fixture();
    const file = await writeFixtureFile(
      root,
      "dist/index.js.map",
      JSON.stringify({
        mappings: "",
        names: [],
        sources: ["../src/file-lock.ts"],
        sourcesContent: ["type LockSnapshot = { token: ObservedLockToken; secret: Credential };\n"],
        version: 3,
      }),
    );

    await expect(scanTextFiles([file], "negative control", false)).resolves.toBeUndefined();
  });

  it("should_reject_a_PascalCase_object_value_in_a_source_map_when_it_is_not_a_type_annotation", async () => {
    const root = await fixture();
    const file = await writeFixtureFile(
      root,
      "dist/index.js.map",
      JSON.stringify({
        mappings: "",
        names: [],
        sources: ["../src/config.ts"],
        sourcesContent: ["const config = { token: MySecretToken };\n"],
        version: 3,
      }),
    );

    await expect(scanTextFiles([file], "negative fixture", false)).rejects.toThrow(/Potential secret found/u);
  });

  it.each([
    ["unsupported_platform", "gemini-cli", /Forbidden platform surface found/u],
    ["legacy_product_reference", "@tamtiger/trellis", /Forbidden legacy product reference found/u],
  ])("should_reject_%s_when_generated_output_contains_forbidden_surface", async (_category, content, error) => {
    const root = await fixture();
    const file = await writeFixtureFile(root, ".harnix/generated.md", content);

    await expect(scanTextFiles([file], "negative fixture", true)).rejects.toThrow(error);
  });

  it("should_allow_supported_claude_platform_surface_in_generated_output", async () => {
    const root = await fixture();
    const file = await writeFixtureFile(
      root,
      ".harnix/generated.md",
      "harnix setup --claude installs ~/.claude skills.",
    );

    await expect(scanTextFiles([file], "generated fixture", true)).resolves.toBeUndefined();
  });

  it("should_reject_unsafe_or_workspace_tarball_entries_when_release_listing_is_invalid", async () => {
    await expect(assertTarballListing(["package/package.json", "../escape"])).rejects.toThrow(/unsafe path/u);
    await expect(assertTarballListing(["package/package.json", "package/pnpm-workspace.yaml"])).rejects.toThrow(
      /workspace file/u,
    );
    await expect(assertTarballListing(["package/README.md"])).rejects.toThrow(/exactly one package/u);
  });

  it("should_reject_missing_attribution_when_notice_is_incomplete", async () => {
    expect(() => assertAttribution("Trellis\nECC\n")).toThrow(/Superpowers/u);
    expect(() => assertAttribution("Trellis\nECC\nSuperpowers\n")).toThrow(/microsoft\/hve-core/u);
    expect(() => assertAttribution("Trellis\nECC\nSuperpowers\nmicrosoft/hve-core\n")).not.toThrow();
  });

  it("should_accept_a_registry_only_lockfile_and_reject_every_other_source", () => {
    const clean = "  yaml@2.9.0:\n    resolution: {integrity: sha512-abc}\n    deprecated: see https://eslint.org/x\n";
    const pkg = { dependencies: { yaml: "^2.9.0" }, devDependencies: { vitest: "3.2.7" } };
    expect(() => assertLockfileSources(clean, pkg)).not.toThrow();

    const bad: [string, RegExp][] = [
      ["  a@1.0.0:\n    resolution: {tarball: https://x.test/a.tgz}\n", /tarball/u],
      ["  a@1.0.0:\n    resolution: {type: git, repo: ssh://x/a.git, commit: abc}\n", /git/u],
      ["  a@1.0.0:\n    resolution: {integrity: sha512-a, url: http://x.test/a}\n", /http URL/u],
      ["  a@1.0.0:\n    resolution: {integrity: sha512-a, url: https://user:pw@x.test/a}\n", /credentials/u], // harnix-ignore-secret: fake credential the check must reject
      ["  a@1.0.0:\n    resolution: {directory: ../a, type: directory}\n", /integrity/u],
      ["  a@1.0.0:\n    registry: https://evil.test\n", /not npmjs/u],
    ];
    for (const [lockfile, message] of bad)
      expect(() => assertLockfileSources(lockfile, pkg), lockfile).toThrow(message);
  });

  it("should_reject_a_dependency_that_is_not_a_plain_registry_range", () => {
    for (const spec of ["https://x.test/a.tgz", "git+https://x.test/a.git", "github:o/a", "file:../a", "link:../a"]) {
      expect(() => assertLockfileSources("", { devDependencies: { a: spec } }), spec).toThrow(/plain registry range/u);
    }
    expect(() => assertLockfileSources("", { publishConfig: { registry: "https://evil.test" } })).toThrow(
      /npm registry/u,
    );
    expect(() =>
      assertLockfileSources("", { publishConfig: { registry: "https://registry.npmjs.org/" } }),
    ).not.toThrow();
  });

  it("should_reject_non_single_harnix_bin_when_package_metadata_is_invalid", () => {
    expect(() => assertSingleHarnixExecutable({ bin: { harnix: "./dist/cli.js", extra: "./dist/extra.js" } })).toThrow(
      /exactly one harnix executable/u,
    );
  });

  it("should_reject_missing_relative_import_when_packaged_module_is_unresolvable", async () => {
    const root = await fixture();
    await writeFixtureFile(root, "dist/index.js", 'import "./missing.js";\n');

    await expect(assertNoDeadPackagedImports(root, { dependencies: {} })).rejects.toThrow(/Dead packaged import/u);
  });

  it.each([
    ["dynamic_import", 'await import("./missing.js");\n'],
    ["template_literal_dynamic_import", "await import(`./missing.js`);\n"],
    ["commonjs_require", 'require("./missing.js");\n'],
    ["re_export", 'export { value } from "./missing.js";\n'],
  ])("should_reject_%s_when_packaged_module_target_is_missing", async (_kind, source) => {
    const root = await fixture();
    await writeFixtureFile(root, "dist/index.js", source);

    await expect(assertNoDeadPackagedImports(root, { dependencies: {} })).rejects.toThrow(/Dead packaged import/u);
  });

  it("should_reject_undeclared_external_import_when_packaged_module_is_not_a_runtime_dependency", async () => {
    const root = await fixture();
    await writeFixtureFile(root, "dist/index.js", 'import "not-declared";\n');

    await expect(assertNoDeadPackagedImports(root, { dependencies: {} })).rejects.toThrow(/not declared/u);
  });

  it("should_reject_unresolvable_external_subpath_when_declared_dependency_has_no_target", async () => {
    const root = await fixture();
    await writeFixtureFile(root, "dist/index.js", 'import "declared/missing";\n');

    await expect(
      assertNoDeadPackagedImports(
        root,
        { dependencies: { declared: "1.0.0" } },
        {
          resolveBareSpecifier: () => {
            throw new Error("module not found");
          },
        },
      ),
    ).rejects.toThrow(/cannot be resolved/u);
  });

  it("should_ignore_commented_import_text_when_scanning_packaged_modules", async () => {
    const root = await fixture();
    await writeFixtureFile(root, "dist/index.js", '// import "not-declared";\nimport "node:fs";\n');

    await expect(assertNoDeadPackagedImports(root, { dependencies: {} })).resolves.toBeUndefined();
  });

  it("should_accept_live_relative_import_when_packaged_target_exists", async () => {
    const root = await fixture();
    await writeFixtureFile(root, "dist/index.js", 'import "./shared.js";\n');
    await writeFixtureFile(root, "dist/shared.js", "export const shared = true;\n");

    await expect(assertNoDeadPackagedImports(root, { dependencies: {} })).resolves.toBeUndefined();
  });

  it("should_reject_duplicate_harnix_hook_when_global_fixture_contains_two_codex_entries", async () => {
    const home = await fixture();
    await writeFixtureFile(
      home,
      ".codex/config.toml",
      '[[hooks.UserPromptSubmit]]\n[[hooks.UserPromptSubmit.hooks]]\ncommand = "harnix context --platform codex"\n\n[[hooks.UserPromptSubmit]]\n[[hooks.UserPromptSubmit.hooks]]\ncommand = "harnix context --platform codex"\n',
    );

    await expect(assertSingleHooks(home)).rejects.toThrow(/one Codex Harnix hook, found 2/u);
  });

  it("should_accept_current_user_global_hook_locations_when_each_platform_has_one_handler", async () => {
    const home = await fixture();
    await writeFixtureFile(
      home,
      ".codex/config.toml",
      '[[hooks.UserPromptSubmit]]\n[[hooks.UserPromptSubmit.hooks]]\ncommand = "harnix context --platform codex"\n',
    );
    await writeFixtureFile(
      home,
      ".kiro/hooks/harnix-context.json",
      JSON.stringify({
        hooks: ["UserPromptSubmit", "PostToolUse"].map((trigger) => ({
          trigger,
          action: { command: "harnix context --platform kiro" },
        })),
        version: "v1",
      }),
    );
    for (const root of [".gemini/config/plugins/harnix", ".gemini/antigravity-cli/plugins/harnix"]) {
      await writeFixtureFile(
        home,
        `${root}/hooks.json`,
        JSON.stringify({
          "harnix-context": {
            PreInvocation: [{ command: "harnix context --platform antigravity", type: "command" }],
            PostToolUse: [{ hooks: [{ command: "harnix context --platform antigravity", type: "command" }] }],
          },
        }),
      );
    }

    await expect(assertSingleHooks(home)).resolves.toBeUndefined();
  });

  it("should_reject_a_missing_search_reminder_hook_when_kiro_only_registers_the_prompt_hook", async () => {
    const home = await fixture();
    await writeFixtureFile(home, ".codex/config.toml", 'command = "harnix context --platform codex"\n');
    await writeFixtureFile(
      home,
      ".kiro/hooks/harnix-context.json",
      JSON.stringify({
        hooks: [{ trigger: "UserPromptSubmit", action: { command: "harnix context --platform kiro" } }],
        version: "v1",
      }),
    );

    await expect(assertSingleHooks(home)).rejects.toThrow(/one Kiro Harnix PostToolUse hook, found 0/u);
  });

  it("should_reject_project_local_platform_surfaces_when_release_fixture_contains_legacy_setup_output", async () => {
    const project = await fixture();
    await writeFixtureFile(project, ".kiro/hooks/harnix-context.kiro.hook", "{}\n");

    await expect(assertNoProjectLocalPlatformSurfaces(project)).rejects.toThrow(/Project-local platform surfaces/u);
  });

  it("should_reject_missing_user_global_surfaces_when_release_fixture_is_incomplete", async () => {
    const home = await fixture();
    await writeFixtureFile(home, ".kiro/harnix/managed.json", "{}\n");

    await expect(assertExpectedGlobalSurfaces(home)).rejects.toThrow(/global integration surface is missing/u);
  });

  it("should_reject_non_empty_hook_output_when_the_release_context_fixture_runs_outside_harnix", () => {
    expect(() => assertNonHarnixContextNoOutput("", "")).not.toThrow();
    expect(() => assertNonHarnixContextNoOutput('{"injectSteps":[]}\n')).toThrow(/must not emit output/u);
    expect(() => assertNonHarnixContextNoOutput("", "unexpected warning\n")).toThrow(/must not emit output/u);
  });

  it("should_report_cold_non_harnix_context_metrics_when_all_release_thresholds_are_met", () => {
    const samples = [120, 130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240, 250, 300];

    expect(assertNonHarnixContextPerformance(samples)).toMatchObject({
      max: 300,
      median: 190,
      p95: 300,
      repetitions: 15,
    });
  });

  it("should_benchmark_the_canonical_installed_context_hook_command", () => {
    expect(contextFastPathArguments("antigravity")).toEqual(["context", "--platform", "antigravity"]);
  });

  it("should_reject_cold_non_harnix_context_metrics_when_a_release_threshold_is_exceeded", () => {
    const slowMedian = Array.from({ length: 15 }, () => 300);
    const slowP95 = [...Array.from({ length: 14 }, () => 100), 750];

    expect(() => assertNonHarnixContextPerformance(slowMedian)).toThrow(/startup exceeds release thresholds/u);
    expect(() => assertNonHarnixContextPerformance(slowP95)).toThrow(/startup exceeds release thresholds/u);
  });
});
