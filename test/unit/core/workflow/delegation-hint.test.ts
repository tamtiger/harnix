import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { DELEGATION_HINT, DELEGATION_PREAMBLE } from "src/core/workflow/delegation-hint.js";

describe("DELEGATION_HINT", () => {
  it("is one fixed line that names the subagent work and the delegation reference", () => {
    expect(DELEGATION_HINT).toBe(
      "Delegate bulk collection (reading, searching, long check runs) to the cheapest-model subagent with `harnix skill harnix-plan --reference delegation`; the main model synthesizes, decides and writes workflow state. A subagent prompt names its first `harnix repo-map` command.",
    );
    expect(DELEGATION_HINT.split("\n")).toHaveLength(1);
  });
});

describe("DELEGATION_PREAMBLE", () => {
  it("is a three-line block", () => {
    expect(DELEGATION_PREAMBLE.split("\n")).toHaveLength(3);
  });

  it("opens the delegation reference so the two cannot drift", async () => {
    const content = await readFile(
      join(process.cwd(), "src", "skills", "harnix-plan", "references", "delegation.md"),
      "utf8",
    );

    expect(content).toContain(DELEGATION_PREAMBLE);
  });
});
