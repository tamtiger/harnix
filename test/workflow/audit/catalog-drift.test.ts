import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { TOOLS } from "src/core/tools/registry.js";
import { WORKFLOW_ACTIONS, actionFlagName } from "src/core/workflow/actions.js";

interface Feature {
  id: string;
  kind: string;
  trace: string;
  level: string;
}

const catalog = (await import(new URL("../../../scripts/audit/catalog.mjs", import.meta.url).href)) as {
  FEATURES: Feature[];
  LEVELS: string[];
  diffCatalog(features: Feature[], expected: Record<string, string[]>): { missing: string[]; unknown: string[] };
  REMOVED_COMMANDS: string[];
};

const root = join(import.meta.dirname, "..", "..", "..");
const idsOf = (kind: string, features: Feature[] = catalog.FEATURES) =>
  features.filter((feature) => feature.kind === kind).map((feature) => feature.id.slice(kind.length + 1));

function skillsAndReferences(): { skills: string[]; references: string[] } {
  const skillsDirectory = join(root, "src", "skills");
  const skills = readdirSync(skillsDirectory).filter((name) => name.startsWith("harnix-"));
  const references = skills.flatMap((skill) => {
    try {
      return readdirSync(join(skillsDirectory, skill, "references")).map(
        (file) => `${skill}:${file.replace(/\.md$/u, "")}`,
      );
    } catch {
      return [];
    }
  });
  return { skills, references };
}

function publicCommands(): string[] {
  const names = new Set<string>();
  for (const directory of ["src", join("src", "commands")])
    for (const file of readdirSync(join(root, directory)).filter((name) =>
      /^(cli.*|workflow-command)\.ts$/u.test(name),
    ))
      for (const match of readFileSync(join(root, directory, file), "utf8").matchAll(/command\("([a-z-]+)"/gu))
        names.add(match[1]!);
  return [...names];
}

const expected = (): Record<string, string[]> => ({
  command: publicCommands(),
  "workflow-flag": WORKFLOW_ACTIONS.map((action) => actionFlagName(action.name)),
  skill: skillsAndReferences().skills,
  reference: skillsAndReferences().references,
  tool: TOOLS.map((tool) => tool.name),
});

const sorted = (values: string[]) => [...values].sort();

describe("feature catalog drift", () => {
  it.each(["command", "workflow-flag", "skill", "reference", "tool"])(
    "lists every %s of the repository and no other",
    (kind) => {
      expect(sorted(idsOf(kind))).toEqual(sorted(expected()[kind]!));
    },
  );

  it("gives every feature a trace and one of the measurement levels", () => {
    for (const feature of catalog.FEATURES) {
      expect(catalog.LEVELS).toContain(feature.level);
      expect(feature.trace.length).toBeGreaterThan(0);
    }
    expect(new Set(catalog.FEATURES.map((feature) => feature.id)).size).toBe(catalog.FEATURES.length);
  });

  it("fails when a flag, skill or reference is added and the catalog is not", () => {
    const grown: Record<string, string[]> = {
      ...expected(),
      "workflow-flag": [...expected()["workflow-flag"]!, "--brand-new"],
    };
    grown.skill = [...grown.skill!, "harnix-new-skill"];
    grown.reference = [...grown.reference!, "harnix-plan:new-topic"];

    const drift = catalog.diffCatalog(catalog.FEATURES, grown);

    expect(drift.missing).toEqual(
      expect.arrayContaining([
        "workflow-flag:--brand-new",
        "skill:harnix-new-skill",
        "reference:harnix-plan:new-topic",
      ]),
    );
    expect(catalog.diffCatalog(catalog.FEATURES, expected())).toEqual({ missing: [], unknown: [] });
  });

  it("names the commands the CLI removed so stale use can be told apart", () => {
    expect(catalog.REMOVED_COMMANDS).toEqual(expect.arrayContaining(["roadmap", "--audit-ready"]));
    for (const removed of catalog.REMOVED_COMMANDS.filter((name) => !name.startsWith("--")))
      expect(publicCommands()).not.toContain(removed);
  });
});
