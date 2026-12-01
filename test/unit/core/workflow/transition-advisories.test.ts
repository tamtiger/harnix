import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { transitionAdvisories } from "src/core/workflow/transition-advisories.js";
import { at, buildCheck, buildCriterion, buildEvidence, buildTaskV3 } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();

const status = (...lines: string[]) => lines.join("\0") + "\0";
const modified = (path: string) => `1 .M N... 100644 100644 100644 aaaa bbbb ${path}`;
const runner =
  (output: string, log = "") =>
  async (_cwd: string, args: readonly string[]) =>
    args.includes("rev-parse") ? "" : args.includes("log") ? log : output;

async function project(): Promise<string> {
  const root = await temporaryRepository();
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(join(root, "src/a.ts"), "x\n");
  return root;
}

const later = new Date(Date.parse(at(0)) + 10 * 86_400_000).toISOString();

describe("transitionAdvisories skill hints", () => {
  it("adds the ready-review, exercise and review pointers on their own targets", async () => {
    const root = await project();
    const none = runner("");
    const full = buildTaskV3({ mode: "full", status: "planning", createdAt: at(0) });
    const surface = buildTaskV3({ status: "ready", checkpoint: "ready", relevantPaths: ["src/commands/a.ts"] });
    const finishing = buildTaskV3({ status: "verifying", checkpoint: "verifying" });

    expect((await transitionAdvisories(root, full, "ready", "ready", at(0), none)).join("\n")).toContain(
      "--reference ready-review",
    );
    expect(
      (await transitionAdvisories(root, surface, "in_progress", "implementing", at(0), none)).join("\n"),
    ).toContain("harnix skill harnix-exercise");
    expect((await transitionAdvisories(root, finishing, "verifying", "finishing", at(0), none)).join("\n")).toContain(
      "harnix skill harnix-review",
    );
  });
});

describe("transitionAdvisories brownfield pointer", () => {
  it("names brownfield for relevantPaths that exist, also by glob, and stays silent for new or outside paths", async () => {
    const root = await project();
    const none = runner("");
    const advise = async (relevantPaths: string[]) =>
      (
        await transitionAdvisories(
          root,
          buildTaskV3({ status: "ready", checkpoint: "ready", relevantPaths }),
          "in_progress",
          "implementing",
          at(0),
          none,
        )
      ).join("\n");

    const mixed = await advise(["src/a.ts", "src/new.ts"]);
    expect(mixed).toContain("--reference brownfield");
    expect(mixed).toContain("src/a.ts");
    expect(mixed).not.toContain("src/new.ts");
    expect(await advise(["src/**"])).toContain("--reference brownfield");
    expect(await advise(["src/new.ts", "../outside.ts", "**"])).not.toContain("brownfield");
  });
});

describe("transitionAdvisories", () => {
  it("combines the early-edit and stale-draft advisories for the ready target", async () => {
    const root = await project();
    const task = buildTaskV3({ status: "planning", createdAt: at(0), relevantPaths: ["src/**"] });

    const found = await transitionAdvisories(root, task, "ready", "ready", later, runner(status(modified("src/a.ts"))));

    expect(found).toHaveLength(2);
    expect(found.join("\n")).toContain("src/a.ts");
    expect(found.join("\n")).toContain("10 day(s)");
  });

  it("gives only the early-edit advisory for the in_progress/implementing target", async () => {
    const root = await project();
    const task = buildTaskV3({ status: "ready", checkpoint: "ready", createdAt: at(0), relevantPaths: ["src/**"] });

    const found = await transitionAdvisories(
      root,
      task,
      "in_progress",
      "implementing",
      later,
      runner(status(modified("src/a.ts"))),
    );

    expect(found).toHaveLength(2);
    expect(found[0]).toContain("src/a.ts");
    expect(found[1]).toContain("--reference brownfield");
  });

  it("gives the evidence-mode advisory and the review pointer for the verifying/finishing target and nothing from Git", async () => {
    const root = await project();
    const task = buildTaskV3({
      status: "verifying",
      checkpoint: "verifying",
      acceptanceCriteria: [buildCriterion({ id: "ac-1", text: "The page shows the total", status: "met" })],
      validationPlan: [buildCheck({ id: "chk-1", criterionIds: ["ac-1"] })],
      evidence: [buildEvidence({ id: "ev-1", checkId: "chk-1", summary: "mode: code-only" })],
      relevantPaths: ["src/**"],
    });

    const found = await transitionAdvisories(
      root,
      task,
      "verifying",
      "finishing",
      later,
      runner(status(modified("src/a.ts"))),
    );

    expect(found).toHaveLength(2);
    expect(found[0]).toContain("code-only");
    expect(found[1]).toContain("harnix-review");
  });

  it("is empty for every other target", async () => {
    const root = await project();
    const task = buildTaskV3({ status: "planning", createdAt: at(0), relevantPaths: ["src/**"] });

    expect(
      await transitionAdvisories(root, task, "verifying", "verifying", later, runner(status(modified("src/a.ts")))),
    ).toEqual([]);
    expect(
      await transitionAdvisories(root, task, "blocked", "blocked", later, runner(status(modified("src/a.ts")))),
    ).toEqual([]);
  });
});
