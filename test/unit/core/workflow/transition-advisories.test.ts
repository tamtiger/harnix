import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { saveTask } from "src/core/tasks/task.js";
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
  await mkdir(join(root, ".harnix"), { recursive: true });
  await writeFile(join(root, "src/a.ts"), "x\n");
  return root;
}

const later = new Date(Date.parse(at(0)) + 10 * 86_400_000).toISOString();

describe("transitionAdvisories skill hints", () => {
  it("adds the ready-review, exercise, review and technique pointers on their own targets", async () => {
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
    const fullSurface = { ...surface, mode: "full" as const };
    expect(
      (await transitionAdvisories(root, fullSurface, "in_progress", "implementing", at(0), none)).join("\n"),
    ).toContain("harnix skill harnix-review");
    expect(
      (await transitionAdvisories(root, finishing, "verifying", "finishing", at(0), none)).join("\n"),
    ).not.toContain("harnix skill harnix-review");
    const secure = buildTaskV3({ status: "planning", createdAt: at(0), goal: "Chặn path traversal" });
    expect((await transitionAdvisories(root, secure, "ready", "ready", at(0), none)).join("\n")).toContain(
      "harnix skill harnix-security-lens",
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

describe("transitionAdvisories epic merge", () => {
  const epicId = "20261001-100000-shared-work";
  const twoCriteria = [buildCriterion({ id: "ac-one" }), buildCriterion({ id: "ac-two", text: "Two" })];

  const seedMember = async (root: string, id: string, command = "pnpm test", criteria = twoCriteria): Promise<void> =>
    saveTask(
      join(root, ".harnix"),
      buildTaskV3({
        id,
        epicId,
        acceptanceCriteria: criteria,
        validationPlan: [buildCheck({ criterionIds: criteria.map(({ id: criterionId }) => criterionId), command })],
      }),
    );

  it("advises merging ready epic members that declare the same required check", async () => {
    const root = await project();
    await seedMember(root, "20261001-100000-a");
    await seedMember(root, "20261001-100001-b");
    await seedMember(root, "20261001-100002-c");
    const entering = buildTaskV3({ id: "20261001-100003-d", epicId, status: "ready", checkpoint: "ready" });

    const found = await transitionAdvisories(root, entering, "ready", "ready", at(0), runner(""));

    expect(found.join("\n")).toContain("reference epic");
    expect(entering).toMatchObject({ status: "ready", checkpoint: "ready" });
  });

  it("stays silent when the members differ in command and each has more than one criterion", async () => {
    const root = await project();
    await seedMember(root, "20261001-100000-a", "pnpm test a");
    await seedMember(root, "20261001-100001-b", "pnpm test b");
    await seedMember(root, "20261001-100002-c", "pnpm test c");
    const entering = buildTaskV3({ id: "20261001-100003-d", epicId, status: "ready", checkpoint: "ready" });

    expect((await transitionAdvisories(root, entering, "ready", "ready", at(0), runner(""))).join("\n")).not.toContain(
      "reference epic",
    );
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

  it("gives the evidence-mode and precommit advisories for the verifying/finishing target", async () => {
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
    expect(found[1]).toContain("harnix tool precommit");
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

describe("transitionAdvisories diff size and vague criteria", () => {
  const bigDiff = async (_cwd: string, args: readonly string[]) => (args.includes("diff") ? "500\t0\tsrc/a.ts\n" : "");

  it("adds the diff size advisory at verifying/finishing only", async () => {
    const root = await project();
    const finishing = buildTaskV3({ status: "verifying", checkpoint: "verifying" });

    expect(
      (await transitionAdvisories(root, finishing, "verifying", "finishing", at(0), bigDiff)).join("\n"),
    ).toContain("500");
    expect(
      (await transitionAdvisories(root, finishing, "in_progress", "implementing", at(0), bigDiff)).join("\n"),
    ).not.toContain("changed lines");
  });

  it("adds the vague wording advisory at ready/ready only", async () => {
    const root = await project();
    const vague = buildTaskV3({
      status: "planning",
      createdAt: at(0),
      acceptanceCriteria: [buildCriterion({ id: "ac-1", text: "Mã sạch hơn" })],
    });

    const atReady = await transitionAdvisories(root, vague, "ready", "ready", at(0), runner(""));
    expect(atReady.join("\n")).toContain("ac-1");
    expect(atReady.join("\n")).toContain("--reference ready-review");
    expect(
      (await transitionAdvisories(root, vague, "in_progress", "implementing", at(0), runner(""))).join("\n"),
    ).not.toContain("vague");
  });
});

describe("transitionAdvisories static check", () => {
  it("names a detected lint and typecheck command at ready/ready only when no required check runs them", async () => {
    const root = await project();
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ scripts: { test: "vitest run", lint: "eslint .", typecheck: "tsc --noEmit" } }),
    );
    const task = buildTaskV3({ status: "planning", createdAt: at(0) });

    const atReady = (await transitionAdvisories(root, task, "ready", "ready", at(0), runner(""))).join("\n");
    expect(atReady).toContain("No required check runs");
    expect(atReady).toContain("lint");
    expect(
      (await transitionAdvisories(root, task, "in_progress", "implementing", at(0), runner(""))).join("\n"),
    ).not.toContain("No required check runs");
  });
});

describe("transitionAdvisories precommit", () => {
  const finishingAdvice = async (git: (_cwd: string, args: readonly string[]) => Promise<string>) => {
    const root = await project();
    const task = buildTaskV3({ status: "verifying", checkpoint: "verifying" });
    return (await transitionAdvisories(root, task, "verifying", "finishing", at(0), git)).join("\n");
  };

  it("counts tracked and untracked changes outside .harnix", async () => {
    const found = await finishingAdvice(async (_cwd, args) =>
      args.includes("--name-only") ? "src/a.ts\0.harnix/tệp.md\0" : args.includes("ls-files") ? "src/new.ts\0" : "",
    );

    expect(found).toContain("2 changed file(s)");
    expect(found).toContain("harnix tool precommit");
  });

  it("is silent for a clean tree, for .harnix-only changes and without Git", async () => {
    expect(await finishingAdvice(async () => "")).not.toContain("precommit");
    expect(
      await finishingAdvice(async (_cwd, args) => (args.includes("--name-only") ? ".harnix/x\0" : "")),
    ).not.toContain("precommit");
    expect(
      await finishingAdvice(async () => {
        throw new Error("not a git repository");
      }),
    ).not.toContain("precommit");
  });
});
