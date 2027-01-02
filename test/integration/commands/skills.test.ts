import { describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import {
  reportSkill,
  reportSkillCatalog,
  reportSkillReference,
  SKILL_END_MARKER,
  suggestSkills,
} from "src/commands/skills.js";
import type { WorkflowStageOwner } from "src/core/workflow/routing.js";
import { renderSkill, workflowSkills } from "src/templates/harnix/workflow.js";
import { packageVersion } from "src/version.js";

describe("harnix skill", () => {
  it("should_list_every_canonical_skill_without_body_content", () => {
    const result = reportSkillCatalog();

    expect(result.generator).toBe("harnix");
    expect(result.schemaVersion).toBe(1);
    expect(result.skills.map((skill) => skill.name)).toEqual(workflowSkills.map((skill) => skill.name));
    expect(result.skills.every((skill) => skill.version === packageVersion)).toBe(true);
    expect(result.skills.every((skill) => skill.description.startsWith("Use when "))).toBe(true);
    expect(JSON.stringify(result)).not.toContain("## Harnix rules");
  });

  it("should_list_the_on_demand_references_of_each_skill", () => {
    const skills = new Map(reportSkillCatalog().skills.map((skill) => [skill.name, skill.references]));

    expect(skills.get("harnix-plan")).toEqual([
      "replan",
      "migration",
      "epic",
      "epic-git",
      "multi-repo",
      "ready-review",
      "grilling",
      "decision-discipline",
      "plan-critique",
      "pre-ready-risk",
      "delegation",
    ]);
    expect(skills.get("harnix-implement")).toEqual([
      "feedback",
      "brownfield",
      "commit-hygiene",
      "dotnet-microservices",
      "discoveries",
    ]);
    expect(skills.get("harnix-verify")).toEqual([
      "evidence",
      "finish-cancel",
      "rationalizations",
      "so-what",
      "technical-recap",
      "tools",
      "performance",
      "workflow-routing",
      "task-state",
      "gates",
      "agent-transport",
      "cookbook-notes",
      "cookbook-commands",
    ]);
    expect(skills.get("harnix-review")).toEqual([
      "multi-lens",
      "blast-radius",
      "finding-triage",
      "disclosure",
      "anti-slop",
    ]);
    expect(skills.get("harnix-research")).toEqual(["broad-survey", "scouting-isolation", "source-verification"]);
    expect(skills.get("harnix-debug")).toEqual(["feedback-loop", "rival-hypotheses", "root-cause-gate"]);
  });

  it("should_return_byte_identical_canonical_content_for_one_skill", () => {
    for (const skill of workflowSkills) {
      const result = reportSkill(skill.name);

      expect(result).toEqual({
        generator: "harnix",
        schemaVersion: 1,
        name: skill.name,
        description: skill.description,
        version: packageVersion,
        content: renderSkill(skill),
        references: Object.keys(skill.references),
      });
    }
  });

  it("should_fail_closed_for_an_unknown_or_unsafe_skill_name", () => {
    for (const name of ["", "harnix-unknown", "../../etc/passwd", "HARNIX-IMPLEMENT", "harnix-implement/SKILL.md"]) {
      expect(() => reportSkill(name)).toThrow(/Unknown Harnix skill/u);
    }
  });

  it("should_resolve_an_earlier_skill_name_to_its_replacement", () => {
    expect(reportSkill("harnix-brainstorm")).toMatchObject({ name: "harnix-plan", resolvedFrom: "harnix-brainstorm" });
    expect(reportSkill("harnix-check")).toMatchObject({ name: "harnix-verify", resolvedFrom: "harnix-check" });
    expect(reportSkill("harnix-finish-work")).toMatchObject({
      name: "harnix-verify",
      resolvedFrom: "harnix-finish-work",
    });
    expect(reportSkill("harnix-continue")).toMatchObject({
      name: "harnix-plan",
      resolvedFrom: "harnix-continue",
      note: expect.stringContaining("workflow --preflight"),
    });
    expect("resolvedFrom" in reportSkill("harnix-research")).toBe(false);
  });

  it("should_return_one_reference_and_list_the_valid_topics_for_an_unknown_one", () => {
    const skill = workflowSkills.find(({ name }) => name === "harnix-plan")!;

    expect(reportSkillReference("harnix-plan", "replan")).toEqual({
      generator: "harnix",
      schemaVersion: 1,
      name: "harnix-plan",
      reference: "replan",
      content: skill.references.replan,
    });
    expect(reportSkillReference("harnix-check", "evidence")).toMatchObject({ name: "harnix-verify" });
    expect(() => reportSkillReference("harnix-plan", "nope")).toThrow(
      /Available: replan, migration, epic, epic-git, multi-repo, ready-review, grilling/u,
    );
    expect(() => reportSkillReference("harnix-review", "anything")).toThrow(
      /Available: multi-lens, blast-radius, finding-triage, disclosure/u,
    );
    expect(() => reportSkillReference("harnix-plan", "__proto__")).toThrow(/Unknown reference/u);
    expect(() => reportSkillReference("harnix-unknown", "replan")).toThrow(/Unknown Harnix skill/u);
  });

  it("should_name_every_skill_the_router_can_select", () => {
    const names = new Set(reportSkillCatalog().skills.map((skill) => skill.name));
    const owners: WorkflowStageOwner[] = [
      "harnix-plan",
      "harnix-implement",
      "harnix-verify",
      "harnix-review",
      "harnix-research",
      "harnix-debug",
    ];

    expect([...names].sort()).toEqual([...owners].sort());
  });

  it("should_report_technique_skills_and_include_them_when_all_is_requested", () => {
    const defaultCatalog = reportSkillCatalog();
    expect(defaultCatalog.skills.some((s) => s.name === "harnix-verification-gap")).toBe(false);

    const allCatalog = reportSkillCatalog({ all: true });
    expect(allCatalog.skills.some((s) => s.name === "harnix-verification-gap")).toBe(true);

    const verificationGap = reportSkill("harnix-verification-gap");
    expect(verificationGap.name).toBe("harnix-verification-gap");
    expect(verificationGap.content).toContain("# Verification gap analysis");
  });

  it("should_include_and_report_project_skills_when_provided", () => {
    const customSkill = {
      name: "domain-compliance",
      description: "Use when verifying domain compliance requirements.",
      version: "1.0.0",
      content: "# Domain compliance skill\n",
      body: "Instructions for domain compliance.",
      references: { faq: "# FAQ content\n" },
    };

    const catalog = reportSkillCatalog({ all: true, projectSkills: [customSkill] });
    const found = catalog.skills.find((s) => s.name === "domain-compliance");
    expect(found).toBeDefined();
    expect(found!.kind).toBe("project");
    expect(found!.references).toEqual(["faq"]);

    const reported = reportSkill("domain-compliance", [customSkill]);
    expect(reported.name).toBe("domain-compliance");
    expect(reported.content).toBe(customSkill.content);
    expect(reported.references).toEqual(["faq"]);

    const refReport = reportSkillReference("domain-compliance", "faq", [customSkill]);
    expect(refReport.reference).toBe("faq");
    expect(refReport.content).toBe("# FAQ content\n");
  });

  it("prints raw markdown content directly with --raw flag", async () => {
    const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    vi.spyOn(process.stderr, "write").mockImplementation(() => true);

    const code = await runCli(["node", "harnix", "skill", "harnix-plan", "--raw"]);
    expect(code).toBe(0);

    const out = stdout.mock.calls.map((c) => String(c[0])).join("");
    expect(out).toContain("# Plan a Harnix task");
    expect(out).not.toContain('{"generator":"harnix"');
    stdout.mockRestore();
  });

  it.each(["harnix-plan", "harnix-implement", "harnix-verify"])(
    "prints %s with --raw as exactly its content and shorter than the JSON output",
    async (name) => {
      const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
      vi.spyOn(process.stderr, "write").mockImplementation(() => true);
      const read = async (extra: string[]): Promise<string> => {
        stdout.mockClear();
        expect(await runCli(["node", "harnix", "skill", name, ...extra])).toBe(0);
        return stdout.mock.calls.map((c) => String(c[0])).join("");
      };

      const json = await read([]);
      const raw = await read(["--raw"]);

      expect(raw).toBe(`${reportSkill(name).content}\n${SKILL_END_MARKER}\n`);
      expect(json).toBe(`${JSON.stringify(reportSkill(name))}
`);
      expect(raw.length).toBeLessThan(json.length);
      stdout.mockRestore();
    },
  );

  it("ends a --raw reference with the end-of-skill marker and leaves the JSON form without it", async () => {
    const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const read = async (extra: string[]): Promise<string> => {
      stdout.mockClear();
      expect(await runCli(["node", "harnix", "skill", "harnix-plan", "--reference", "replan", ...extra])).toBe(0);
      return stdout.mock.calls.map((c) => String(c[0])).join("");
    };

    const raw = await read(["--raw"]);
    const json = await read([]);

    expect(raw.endsWith(`\n${SKILL_END_MARKER}\n`)).toBe(true);
    expect(json).not.toContain(SKILL_END_MARKER);
    stdout.mockRestore();
  });

  it("keeps the end-of-skill marker out of the canonical skill content", () => {
    expect(reportSkill("harnix-plan").content).not.toContain(SKILL_END_MARKER);
  });

  it("suggests skills by keywords and references", () => {
    const flaky = suggestSkills("flaky test race condition");
    expect(flaky.suggestions.length).toBeGreaterThan(0);
    expect(flaky.suggestions[0]?.name).toBe("harnix-flaky-test");

    const migration = suggestSkills("zero downtime database schema migration");
    expect(migration.suggestions.length).toBeGreaterThan(0);
    expect(migration.suggestions[0]?.name).toBe("harnix-migration-safety");

    const security = suggestSkills("path traversal symlink escape shell injection");
    expect(security.suggestions.length).toBeGreaterThan(0);
    expect(security.suggestions[0]?.name).toBe("harnix-security-lens");

    const exercise = suggestSkills("call api endpoint run cli drive browser");
    expect(exercise.suggestions.map((s) => s.name)).toContain("harnix-exercise");
    expect(reportSkill("harnix-exercise").content).toContain("# Exercise");

    const dotnet = suggestSkills("dotnet microservices kafka outbox");
    expect(dotnet.suggestions.length).toBeGreaterThan(0);
    expect(dotnet.suggestions.map((s) => s.name)).toContain("harnix-implement");
  });
});
