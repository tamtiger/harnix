import { access, readFile, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { renderHarnixRules } from "src/templates/harnix/activation.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const fixture = useTemporaryRepositories("harnix-init-");

describe("initializeProject database detection", () => {
  it("auto-detects a database technology without an override flag and writes it into config.yaml", async () => {
    const root = await fixture();
    await writeFile(join(root, "package.json"), '{"dependencies":{"pg":"1","mongodb":"1"}}');

    const result = await initializeProject({ developer: "tam", root, yes: true });

    expect(result.technologies).toEqual(expect.arrayContaining(["mongodb", "postgresql"]));
    const config = await readFile(join(root, ".harnix", "config.yaml"), "utf8");
    expect(config).toContain("- mongodb");
    expect(config).toContain("- postgresql");
    expect(result.detection.matches).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ facet: "technology", id: "postgresql", kind: "database" }),
        expect.objectContaining({ facet: "technology", id: "mongodb", kind: "database" }),
      ]),
    );
  });
});

describe("initializeProject", () => {
  it("creates only the approved Harnix tree and is idempotent", async () => {
    const root = await fixture();
    await writeFile(join(root, "package.json"), '{"dependencies":{"vue":"1"}}');
    await writeFile(join(root, "keep.txt"), "user content");
    await initializeProject({ developer: "tam", root, yes: true });
    const config = await readFile(join(root, ".harnix", "config.yaml"), "utf8");
    expect(config).toContain("developer: tam");
    expect(config).toContain("- vue");
    await expect(access(join(root, ".harnix", "spec", "guides"))).resolves.toBeUndefined();
    await expect(access(join(root, ".harnix", "tasks"))).rejects.toMatchObject({ code: "ENOENT" });
    await expect(access(join(root, ".harnix", "workspace", "tam"))).rejects.toMatchObject({ code: "ENOENT" });
    await expect(access(join(root, ".harnix", ".developer"))).rejects.toMatchObject({ code: "ENOENT" });
    const repoMapPath = join(root, ".harnix", "cache", "repo-map-v1.json");
    await expect(access(repoMapPath)).resolves.toBeUndefined();
    const agentInstructions = await readFile(join(root, "AGENTS.md"), "utf8");
    expect(agentInstructions).toContain(renderHarnixRules());
    // Project profile comes first, before the Harnix rules block.
    expect(agentInstructions.indexOf("## Project profile")).toBeLessThan(
      agentInstructions.indexOf(renderHarnixRules()),
    );
    expect(agentInstructions).toContain("## Project profile");
    expect(agentInstructions).toContain("Harnix version:");
    expect(agentInstructions).toContain("- Languages: not specified.");
    expect(agentInstructions).toContain("- Technologies: Vue.");
    expect(agentInstructions).toContain("- Package paths: `.`.");
    expect(agentInstructions).not.toContain("Detected repository");
    expect(agentInstructions).not.toContain("Project-local skills are generated");
    expect(agentInstructions).toContain("harnix workflow --preflight");
    expect(agentInstructions).toContain("nextStage");
    expect(agentInstructions).toContain("`await` and `stop` are mandatory stops");
    expect(agentInstructions).toContain("harnix skill harnix-<stage>");
    expect(agentInstructions).toContain(".harnix/workflow.md");
    expect(agentInstructions).toContain("never patch `task.json`");
    await expect(readFile(join(root, "keep.txt"), "utf8")).resolves.toBe("user content");
    await writeFile(join(root, "added-after-init.ts"), "export const stale = true;\n");
    await initializeProject({ developer: "tam", root, yes: true });
    await expect(readFile(join(root, ".harnix", "config.yaml"), "utf8")).resolves.toBe(config);
    await expect(readFile(repoMapPath, "utf8")).resolves.not.toContain("added-after-init.ts");
  });
  it("should_initialize_harnix_without_touching_existing_trellis_data", async () => {
    const root = await fixture();
    await writeFile(join(root, ".trellis"), "legacy");
    const result = await initializeProject({ developer: "tam", root, yes: true });
    expect(result).toEqual({
      scope: "project",
      status: "initialized",
      developer: "tam",
      languages: [],
      technologies: [],
      detection: { matches: [] },
      created: [
        ".harnix/.gitattributes",
        ".harnix/.gitignore",
        ".harnix/.template-hashes.json",
        ".harnix/cache/repo-map-v1.json",
        ".harnix/config.yaml",
        ".harnix/spec/guides/common.md",
        ".harnix/spec/project-facts.md",
        ".harnix/workflow.md",
        "AGENTS.md",
      ],
      updated: [],
      unchanged: [],
      preserved: [],
      warnings: [],
    });
    await expect(access(join(root, ".harnix"))).resolves.toBeUndefined();
    await expect(readFile(join(root, ".trellis"), "utf8")).resolves.toBe("legacy");
  });
  it("preserves existing config, supports dry-run, and initializes quickly", async () => {
    const root = await fixture();
    await initializeProject({ developer: "tam", root, yes: true });
    const configPath = join(root, ".harnix", "config.yaml");
    await writeFile(configPath, `${await readFile(configPath, "utf8")}futureCompatibleNote: keep\n`);
    await initializeProject({ developer: "other", root, yes: true });
    await expect(readFile(configPath, "utf8")).resolves.toContain("futureCompatibleNote: keep");
    const dryRunRoot = await fixture();
    await expect(
      initializeProject({ developer: "tam", dryRun: true, root: dryRunRoot, yes: true }),
    ).resolves.toMatchObject({
      scope: "project",
      status: "planned",
      developer: "tam",
      created: expect.arrayContaining([
        ".harnix/config.yaml",
        ".harnix/cache/repo-map-v1.json",
        ".harnix/workflow.md",
        "AGENTS.md",
      ]),
      unchanged: [],
      preserved: [],
    });
    await expect(access(join(dryRunRoot, ".harnix"))).rejects.toMatchObject({ code: "ENOENT" });
    const performanceRoot = await fixture();
    const startedAt = performance.now();
    await initializeProject({ developer: "tam", root: performanceRoot, yes: true });
    expect(performance.now() - startedAt).toBeLessThan(5000);
  });
  it("should_seed_relevant_rules_when_initializing_detected_project", async () => {
    const root = await fixture();
    await writeFile(join(root, "package.json"), JSON.stringify({ dependencies: { vue: "latest" } }));
    await initializeProject({ developer: "tam", root, yes: true });
    const common = await readFile(join(root, ".harnix", "spec", "guides", "common.md"), "utf8");
    expect(common).toContain("harnix verify-plan");
    expect(common).toContain("repository instructions");
    await expect(
      readFile(join(root, ".harnix", "spec", "guides", "technologies", "framework", "vue.md"), "utf8"),
    ).resolves.toContain("# Vue guide");
  });
  it("should_detect_php_composer_projects_and_seed_php_guidance", async () => {
    const root = await fixture();
    await writeFile(join(root, "composer.json"), JSON.stringify({ require: { php: ">=5.4" } }));

    await initializeProject({ developer: "tam", root, yes: true });

    await expect(readFile(join(root, ".harnix", "config.yaml"), "utf8")).resolves.toContain("- php");
    await expect(readFile(join(root, ".harnix", "spec", "guides", "languages", "php.md"), "utf8")).resolves.toContain(
      "composer validate --strict",
    );
    await expect(readFile(join(root, "AGENTS.md"), "utf8")).resolves.toContain("- Languages: PHP.");
  });
  it("should_seed_actionable_dotnet_abp_guidance_instead_of_a_placeholder", async () => {
    const root = await fixture();
    await writeFile(join(root, "sample.csproj"), '<Project><PackageReference Include="Volo.Abp.Core" /></Project>');

    await initializeProject({ developer: "tam", root, yes: true });

    const guide = `${await readFile(join(root, ".harnix", "spec", "guides", "technologies", "framework", "abp.md"), "utf8")}\n${await readFile(join(root, ".harnix", "spec", "guides", "technologies", "runtime", "dotnet.md"), "utf8")}`;
    expect(guide).toContain("Keep DDD layers");
    expect(guide).toContain("Unit of Work");
    expect(guide).toContain("IMultiTenant");
  });
  it("should_preserve_existing_agent_instructions_when_initializing", async () => {
    const root = await fixture();
    await writeFile(join(root, "AGENTS.md"), "# User instructions\n");

    await initializeProject({ developer: "tam", root, yes: true });

    await expect(readFile(join(root, "AGENTS.md"), "utf8")).resolves.toBe("# User instructions\n");
  });

  it("writes the derived project facts with the confirmed stack and verify commands", async () => {
    const root = await fixture();
    await writeFile(join(root, "composer.json"), JSON.stringify({ require: { php: ">=8.1" } }));

    await initializeProject({ developer: "tam", root, yes: true });

    const facts = await readFile(join(root, ".harnix", "spec", "project-facts.md"), "utf8");
    expect(facts).toContain("# Project facts");
    expect(facts).toContain("- Languages: php");
    expect(facts).toContain("## Verify commands");
  });
});
