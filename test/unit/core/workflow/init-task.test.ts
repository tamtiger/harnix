import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { assertFlagGroups } from "src/commands/workflow-flags.js";
import { upsertEpic } from "src/core/epics/epic.js";
import { resolveActiveTask } from "src/core/tasks/task.js";
import { clearActiveTask } from "src/core/tasks/task-store.js";
import { initTaskWorkflow } from "src/core/workflow/init-task.js";
import { buildEpic } from "test/support/builders.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { taskMonth } from "test/support/task-paths.js";

const temporaryRepository = useTemporaryRepositories();

async function writeTestProject(root: string, ...extraFiles: string[]): Promise<void> {
  await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
  await mkdir(join(root, "test"), { recursive: true });
  await writeFile(join(root, "test", "sample.test.ts"), "");
  for (const file of extraFiles) await writeFile(join(root, file), "");
}

describe("initTaskWorkflow", () => {
  it("should create a valid TaskRecord v3 and set it as active task", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    const task = await initTaskWorkflow(root, {
      title: "Fix Payment Portal Lint",
    });

    expect(task.schemaVersion).toBe(3);
    expect(task.title).toBe("Fix Payment Portal Lint");
    expect(task.mode).toBe("lite");
    expect(task.status).toBe("planning");
    expect(task.checkpoint).toBe("planning");
    expect(task.acceptanceCriteria).toHaveLength(1);
    expect(task.acceptanceCriteria[0]?.text).toBe("Fix Payment Portal Lint");
    expect(task.validationPlan).toHaveLength(1);
    expect(task.validationPlan[0]?.required).toBe(true);

    const active = await resolveActiveTask(`${root}/.harnix`);
    expect(active?.id).toBe(task.id);
  });

  it("should support custom mode, goal, criterion text, command, and inputs", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    const task = await initTaskWorkflow(root, {
      title: "Add Microservice Gateway",
      mode: "full",
      goal: "Implement API Gateway",
      criteria: ["Gateway routes payment requests correctly"],
      command: "dotnet test services/gateway",
      input: ["services/gateway/**"],
    });

    expect(task.mode).toBe("full");
    expect(task.goal).toBe("Implement API Gateway");
    expect(task.acceptanceCriteria[0]?.text).toBe("Gateway routes payment requests correctly");
    expect(task.validationPlan[0]?.command).toBe("dotnet test services/gateway");
    expect(task.validationPlan[0]?.inputs).toEqual(["services/gateway/**"]);
    expect(task.validationPlan[0]).toMatchObject({ id: "check-1", scope: "focused" });
  });

  it("turns the project test command into a Vietnamese full-scope check-suite", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    const implicit = await initTaskWorkflow(root, { title: "Default suite" });
    await clearActiveTask(`${root}/.harnix`, implicit.id);
    const explicit = await initTaskWorkflow(root, { title: "Same suite", command: "pnpm run test" });

    for (const task of [implicit, explicit])
      expect(task.validationPlan[0]).toMatchObject({
        id: "check-suite",
        scope: "full",
        description: "Toàn bộ test của dự án phải xanh",
        criterionIds: ["ac-1"],
      });
  });

  it("names the technique skills the title and goal call for", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    await initTaskWorkflow(root, { title: "Sửa test lúc xanh lúc đỏ", slug: "fix-flaky" });
    const said = stderr.mock.calls.join("");
    stderr.mockRestore();
    expect(said).toContain("harnix skill harnix-flaky-test --raw");
  });

  it("creates one criterion per text in order and lets the default check cover all of them", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    const task = await initTaskWorkflow(root, { title: "Many", criteria: ["First", "Second", "Third"] });

    expect(task.acceptanceCriteria.map(({ id, text }) => [id, text])).toEqual([
      ["ac-1", "First"],
      ["ac-2", "Second"],
      ["ac-3", "Third"],
    ]);
    expect(task.validationPlan).toHaveLength(1);
    expect(task.validationPlan[0]?.criterionIds).toEqual(["ac-1", "ac-2", "ac-3"]);
  });

  it("adds the declared checks as required checks and keeps the validation of a save", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);
    const focused = {
      id: "check-focus",
      command: "pnpm exec vitest run a.test.ts",
      criterionIds: ["ac-1"],
      inputs: ["test/**"],
      scope: "focused" as const,
      description: "Kiểm tra A",
    };

    const task = await initTaskWorkflow(root, { title: "With checks", criteria: ["A", "B"], checks: [focused] });

    expect(task.validationPlan.map((check) => check.id)).toEqual(["check-suite", "check-focus"]);
    expect(task.validationPlan[1]).toMatchObject({
      required: true,
      scope: "focused",
      description: "Kiểm tra A",
      criterionIds: ["ac-1"],
    });
    await clearActiveTask(`${root}/.harnix`, task.id);
    await expect(
      initTaskWorkflow(root, { title: "Unknown criterion", checks: [{ ...focused, criterionIds: ["ac-9"] }] }),
    ).rejects.toThrow(/ac-9/u);
    await expect(
      initTaskWorkflow(root, { title: "Duplicate id", checks: [{ ...focused, id: "check-suite" }] }),
    ).rejects.toThrow(/check-suite|duplicate/iu);
  });

  it("should reject an empty title", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    await expect(initTaskWorkflow(root, { title: "" })).rejects.toThrow(/--title/u);
    await expect(initTaskWorkflow(root, { title: "   " })).rejects.toThrow(/--title/u);
  });

  it("should inherit relevantPaths, relevantSpecs and epicId from followUp task", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);
    const { saveWorkflow } = await import("src/core/workflow/save.js");
    const { clearActiveTask } = await import("src/core/tasks/task-store.js");

    const parent = await initTaskWorkflow(root, {
      title: "Base Payment Service",
    });
    // Add paths and epicId to parent task
    await saveWorkflow(root, {
      task: {
        ...parent,
        relevantPaths: ["src/payments/**"],
        relevantSpecs: ["spec/payment.md"],
        epicId: "20261005-153000-concurrency-and-token-optimization",
      },
    });
    await clearActiveTask(`${root}/.harnix`, parent.id);

    const followUp = await initTaskWorkflow(root, {
      title: "Refund Service Extension",
      followUp: parent.id,
    });

    expect(followUp.relevantPaths).toEqual(["src/payments/**"]);
    expect(followUp.relevantSpecs).toEqual(["spec/payment.md"]);
    expect(followUp.epicId).toBe("20261005-153000-concurrency-and-token-optimization");
    expect(followUp.followUpOf).toBe(parent.id);
  });

  describe("epic and follow-up lineage", () => {
    const epic = (id: string) => buildEpic({ id });

    async function project() {
      const root = await temporaryRepository();
      await initializeUtcProject(root);
      await writeTestProject(root);
      return root;
    }

    it("attaches the new task to an existing epic and regenerates the epic page", async () => {
      const root = await project();
      await upsertEpic(root, epic("20261006-100000-lineage-epic"));

      const task = await initTaskWorkflow(root, { title: "Member Task", epic: "20261006-100000-lineage-epic" });

      expect(task.epicId).toBe("20261006-100000-lineage-epic");
      const page = await readFile(
        join(root, ".harnix", "epics", "2026-10", "20261006-100000-lineage-epic", "epic.md"),
        "utf8",
      );
      expect(page).toContain(task.id);
    });

    it("refuses an unknown or unsafe epic before creating anything", async () => {
      const root = await project();

      await expect(initTaskWorkflow(root, { title: "Member Task", epic: "20261006-100000-missing" })).rejects.toThrow(
        /epic .*not found/iu,
      );
      await expect(initTaskWorkflow(root, { title: "Member Task", epic: "../escape" })).rejects.toThrow(/epic id/iu);
      expect(await resolveActiveTask(`${root}/.harnix`)).toBeUndefined();
    });

    it("records followUpOf and inherits the parent epic only when it has one", async () => {
      const root = await project();
      const parent = await initTaskWorkflow(root, { title: "Parent Task" });
      await clearActiveTask(`${root}/.harnix`, parent.id);

      const child = await initTaskWorkflow(root, { title: "Child Task", followUp: parent.id });

      expect(child.followUpOf).toBe(parent.id);
      expect(child.epicId).toBeUndefined();
    });

    it("accepts --epic together with a follow-up of the same epic and refuses a different one", async () => {
      const root = await project();
      await upsertEpic(root, epic("20261006-100000-lineage-epic"));
      await upsertEpic(root, epic("20261006-100001-other-epic"));
      const parent = await initTaskWorkflow(root, { title: "Parent Task", epic: "20261006-100000-lineage-epic" });
      await clearActiveTask(`${root}/.harnix`, parent.id);

      const same = await initTaskWorkflow(root, {
        title: "Same Epic Child",
        followUp: parent.id,
        epic: "20261006-100000-lineage-epic",
      });
      await clearActiveTask(`${root}/.harnix`, same.id);

      expect(same).toMatchObject({ followUpOf: parent.id, epicId: "20261006-100000-lineage-epic" });
      await expect(
        initTaskWorkflow(root, { title: "Other Epic Child", followUp: parent.id, epic: "20261006-100001-other-epic" }),
      ).rejects.toThrow(/conflicts/iu);
    });
  });

  it("should reject followUp if specified task does not exist", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    await expect(
      initTaskWorkflow(root, {
        title: "Refund Service Extension",
        followUp: "20261005-000000-non-existent-task",
      }),
    ).rejects.toThrow(/follow-up task.*not found/iu);
  });

  it("takes the default command and inputs from the detected project test command", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    const task = await initTaskWorkflow(root, { title: "Defaults" });

    expect(task.validationPlan[0]?.command).toBe("npm run test");
    expect(task.validationPlan[0]?.inputs).toEqual(["**"]);
  });

  it("asks for --command instead of inventing one when no test command is detected", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    await expect(initTaskWorkflow(root, { title: "No tests" })).rejects.toThrow(/--command/u);
  });

  it("needs no --command when a declared check says what to run and no test command is detected", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    const declared = {
      id: "check-focus",
      command: "node --test a.test.js",
      criterionIds: ["ac-1"],
      inputs: ["src/**"],
      scope: "focused" as const,
      description: "Kiểm tra A",
    };

    const task = await initTaskWorkflow(root, { title: "Declared only", checks: [declared] });

    expect(task.validationPlan.map((check) => check.id)).toEqual(["check-focus"]);
  });

  it("rejects a mode that is neither lite nor full", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    await expect(initTaskWorkflow(root, { title: "Bad mode", mode: "ful" as never })).rejects.toThrow(/--mode/u);
  });

  it("never ends the slug with a hyphen after truncation", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    const task = await initTaskWorkflow(root, { title: `${"x".repeat(39)} tail` });

    expect(task.id).toMatch(/^\d{8}-\d{6}-x{39}$/u);
  });

  it("derives the id prefix from the clock in the configured zone", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    const task = await initTaskWorkflow(root, { title: "Clocked", injectedNow: "2026-10-06T01:02:03.000Z" });

    expect(task.id).toBe("20261006-010203-clocked");
  });
});

describe("initTaskWorkflow slug", () => {
  async function project(): Promise<string> {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);
    return root;
  }

  it("requires an English --slug when the title is not plain ASCII", async () => {
    const root = await project();

    await expect(initTaskWorkflow(root, { title: "Chuẩn hóa ID" })).rejects.toThrow(
      /--slug <english-kebab-case>[^]*chuan-hoa-id[^]*Gợi ý:[^]*--slug chuan-hoa-id/u,
    );
  });

  it("uses a valid --slug for the task id and keeps the Vietnamese title", async () => {
    const root = await project();

    const task = await initTaskWorkflow(root, { title: "Chuẩn hóa ID", slug: "normalize-id" });

    expect(task.id).toMatch(/^\d{8}-\d{6}-normalize-id$/u);
    expect(task.title).toBe("Chuẩn hóa ID");
  });

  it.each(["Bad Slug", "-x", "a--b", "x-", "a".repeat(61)])("rejects the malformed slug %s", async (slug) => {
    const root = await project();

    await expect(initTaskWorkflow(root, { title: "Plain title", slug })).rejects.toThrow(/--slug/u);
  });

  it("still derives the slug from an ASCII title", async () => {
    const root = await project();

    expect((await initTaskWorkflow(root, { title: "Plain Title" })).id).toMatch(/-plain-title$/u);
  });

  it("auto-generates prd.md and plan.md when initializing a full mode task", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);

    const task = await initTaskWorkflow(root, {
      title: "Full Ceremony Task",
      mode: "full",
      goal: "Implement full workflow artifacts",
      criteria: ["Artifacts are present and populated"],
    });

    const prdPath = join(root, ".harnix", "tasks", taskMonth(task.id), task.id, "prd.md");
    const planPath = join(root, ".harnix", "tasks", taskMonth(task.id), task.id, "plan.md");

    const prdContent = await readFile(prdPath, "utf8");
    const planContent = await readFile(planPath, "utf8");

    expect(prdContent).toContain("# PRD: Full Ceremony Task");
    expect(prdContent).toContain("## 1. Context & Problem Statement");
    expect(prdContent).toContain("## 3. Anchored Acceptance Criteria");
    expect(planContent).toContain("# Implementation Plan: Full Ceremony Task");
    expect(planContent).toContain("## Execution Slices");
    expect(planContent).toContain("## Verification Matrix");
  });
});

describe("initTaskWorkflow with a working directory", () => {
  async function monorepo(root: string): Promise<void> {
    await initializeUtcProject(root);
    await mkdir(join(root, "packages", "svc"), { recursive: true });
    await writeFile(join(root, "packages", "svc", "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
    await mkdir(join(root, "packages", "docs"), { recursive: true });
    await writeFile(join(root, "packages", "docs", "package.json"), JSON.stringify({ name: "docs" }));
  }

  it("takes the test command of that package and scopes the suite check to it", async () => {
    const root = await temporaryRepository();
    await monorepo(root);

    const task = await initTaskWorkflow(root, { title: "Sửa service", slug: "fix-svc", cwd: "packages/svc" });

    expect(task.validationPlan[0]).toMatchObject({
      id: "check-suite",
      scope: "full",
      cwd: "packages/svc",
      command: "npm run test",
      inputs: ["packages/svc/**"],
    });
  });

  it("asks for --command when the package has no test command and treats . as no cwd", async () => {
    const root = await temporaryRepository();
    await monorepo(root);

    await expect(initTaskWorkflow(root, { title: "Docs", slug: "docs", cwd: "packages/docs" })).rejects.toThrow(
      /--cwd packages\/docs found no test command for that package; pass --command/u,
    );
    await writeTestProject(root);
    const task = await initTaskWorkflow(root, { title: "Gốc", slug: "root", cwd: "." });
    expect(task.validationPlan[0]?.cwd).toBeUndefined();
  });
});

describe("--slug flag ownership", () => {
  it("belongs to --init only", () => {
    expect(() => assertFlagGroups("init", { slug: "x" })).not.toThrow();
    expect(() => assertFlagGroups("inspect", { slug: "x" })).toThrow(/--slug requires workflow --init/u);
  });
});

describe("initTaskWorkflow without activation", () => {
  it("creates a planning task and leaves the active pointer on the task already being worked on", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);
    const working = await initTaskWorkflow(root, { title: "Working", slug: "working" });

    const created = await initTaskWorkflow(root, {
      title: "Later",
      slug: "later",
      activate: false,
      injectedNow: "2026-10-26T09:00:00.000+07:00",
    });

    expect(created).toMatchObject({ status: "planning", checkpoint: "planning" });
    expect((await resolveActiveTask(`${root}/.harnix`))?.id).toBe(working.id);
    await expect(
      readFile(join(root, ".harnix", "tasks", taskMonth(created.id), created.id, "task.json"), "utf8"),
    ).resolves.toContain(created.id);
  });

  it("does not create an active pointer when none exists, and still joins an existing epic", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);
    await upsertEpic(root, buildEpic({ id: "20261026-090000-quiet-epic" }));

    const created = await initTaskWorkflow(root, {
      title: "Member",
      slug: "member",
      epic: "20261026-090000-quiet-epic",
      activate: false,
    });

    expect(created.epicId).toBe("20261026-090000-quiet-epic");
    expect(await resolveActiveTask(`${root}/.harnix`)).toBeUndefined();
  });
});

describe("--no-activate flag ownership", () => {
  it("belongs to --init only", () => {
    expect(() => assertFlagGroups("init", { activate: false })).not.toThrow();
    expect(() => assertFlagGroups("inspect", { activate: false })).toThrow(/--no-activate requires workflow --init/u);
  });
});
