import { describe, expect, it } from "vitest";

import { workflowSkills } from "src/skills/catalog.js";

/**
 * Contract of the scout report, the local knowledge cache and the "summary is a map" rule that the
 * delegation reference of harnix-plan gives to a cheap read-only subagent.
 */
const plan = workflowSkills.find((skill) => skill.name === "harnix-plan");
const text = (plan?.references.delegation ?? "").toLowerCase();

const REPORT_FIELDS = [
  "module",
  "responsibilities",
  "dependencies",
  "entrypoints",
  "facts",
  "inferences",
  "unknowns",
  "confidence",
  "sourcepaths",
];

describe("delegation reference: scout report and knowledge cache", () => {
  it.each(REPORT_FIELDS)("names the scout report field %s", (field) => {
    expect(text).toContain(`"${field}"`);
  });

  it("requires path:line evidence on facts and none on inferences", () => {
    expect(text).toContain("path:line");
    expect(text).toMatch(/inferences? and unknowns? carry no/u);
  });

  it("keeps the knowledge cache local, rebuildable and never evidence or a decision", () => {
    expect(text).toContain(".harnix/cache/knowledge/<module>.json");
    expect(text).toContain("git-ignored");
    expect(text).toContain("rebuildable");
    expect(text).toMatch(/never (an )?evidence/u);
  });

  it("saves, lists and removes through the knowledge tool and marks stale by source hash, without Git", () => {
    for (const command of [
      "harnix tool knowledge save",
      "harnix tool knowledge list",
      "harnix tool knowledge remove <module>",
    ]) {
      expect(text).toContain(command);
    }
    expect(text).toContain("sha256");
    expect(text).toMatch(/without git/u);
    expect(text).toMatch(/stale/u);
    expect(text).not.toContain("git diff");
  });

  it("tells the model to list every file it read in sourcePaths, with evidence inside them", () => {
    expect(text).toMatch(/lists every file read/u);
    expect(text).toMatch(/inside `sourcepaths`/u);
  });

  it("states that a summary is a map and the source is reopened before a decision", () => {
    expect(text).toMatch(/summary is a map/u);
    expect(text).toContain("harnix repo-map --outline <path> --symbol <name> --body");
  });

  it("describes a trial on 10 to 20 real tasks with the existing audit counters", () => {
    expect(text).toContain("10 to 20");
    for (const counter of ["mainbulkreads", "repeatedreads", "childrepomapshare"]) {
      expect(text).toContain(counter);
    }
    expect(text).toMatch(/total tokens/u);
  });

  it("keeps exactly one pointer line to the reference in the skill", () => {
    const pointer = "harnix skill harnix-plan --reference delegation";
    const lines = (plan?.content ?? "").split("\n").filter((line) => line.includes(pointer));
    expect(lines).toHaveLength(1);
  });
});
