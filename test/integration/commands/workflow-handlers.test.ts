import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import type { CheckRunner } from "src/core/workflow/run-check.js";
import { output } from "test/support/integration-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { saveTask, setActiveTask } from "src/core/tasks/task.js";
import { buildTaskV3 } from "test/support/builders.js";
import { finishingTask, implementingTaskV3, initializeUtcProject } from "test/support/workflow-fixtures.js";
import { taskMonth } from "test/support/task-paths.js";

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const fixture = useTemporaryRepositories("harnix-workflow-run-checks-");
afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

async function run(argv: string[], options: Parameters<typeof runCli>[1] = {}) {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", "workflow", ...argv], options);
  const result = { code, out: output(stdout.mock.calls), err: output(stderr.mock.calls) };
  stdout.mockRestore();
  stderr.mockRestore();
  return result;
}
describe.sequential("workflow --run-checks", () => {
  it("runs the pending checks through the injected runner and keeps the failing tail with --brief", async () => {
    const root = await fixture();
    await implementingTaskV3(root);
    process.chdir(root);
    const checkRunner: CheckRunner = async () => ({ exitCode: 1, output: "boom" });

    const full = await run(["--run-checks"], { checkRunner });
    const brief = await run(["--run-checks", "--brief"], { checkRunner });

    expect(JSON.parse(full.out)).toEqual({
      ran: [
        {
          id: "check",
          result: "fail",
          exitCode: 1,
          outputTail: "boom",
          durationMs: expect.any(Number),
          logPath: ".harnix/tmp/check-logs/check.log",
        },
      ],
      remaining: [],
    });
    const withoutDuration = (text: string): unknown => {
      const parsed = JSON.parse(text) as { ran: Record<string, unknown>[] };
      return { ...parsed, ran: parsed.ran.map((item) => ({ ...item, durationMs: 0 })) };
    };
    expect(withoutDuration(brief.out)).toEqual(withoutDuration(full.out));
  });

  it("accepts no operands and no --cwd", async () => {
    const root = await fixture();
    await implementingTaskV3(root);
    process.chdir(root);

    expect((await run(["--run-checks", "pnpm", "test"])).err).toMatch(/does not accept operands/u);
    expect((await run(["--run-checks", "--cwd", "."])).err).toMatch(/--cwd requires/u);
  });
});

describe.sequential("workflow --init with repeated --text and --with-check", () => {
  async function initializedProject(): Promise<string> {
    const root = await fixture();
    await initializeUtcProject(root);
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
    process.chdir(root);
    return root;
  }

  it("creates one criterion per --text and the declared checks without any JSON", async () => {
    await initializedProject();

    const result = await run([
      "--init",
      "--title",
      "Many",
      "--text",
      "First",
      "--text",
      "Second",
      "--with-check",
      "id=check-a;command=pnpm exec vitest run a.test.ts;criteria=ac-1;input=test/**",
      "--with-check",
      "id=check-b;command=pnpm exec vitest run b.test.ts;criteria=ac-2;input=test/**;scope=full",
      "--full",
    ]);

    expect(result.code).toBe(0);
    const task = JSON.parse(result.out) as {
      acceptanceCriteria: { id: string; text: string }[];
      validationPlan: { id: string; scope: string; criterionIds: string[] }[];
    };
    expect(task.acceptanceCriteria.map(({ id, text }) => [id, text])).toEqual([
      ["ac-1", "First"],
      ["ac-2", "Second"],
    ]);
    expect(task.validationPlan.map(({ id, scope }) => [id, scope])).toEqual([
      ["check-suite", "full"],
      ["check-a", "focused"],
      ["check-b", "full"],
    ]);
    expect(task.validationPlan[0]?.criterionIds).toEqual(["ac-1", "ac-2"]);
  });

  it("initializes a task with --file payload avoiding stdin encoding issues", async () => {
    const root = await initializedProject();
    const payloadPath = ".harnix/init.json";
    await writeFile(
      join(root, payloadPath),
      JSON.stringify({
        title: "Khởi tạo tác vụ có dấu tiếng Việt qua file UTF-8",
        slug: "task-init-utf8-file",
        mode: "lite",
        goal: "Mục tiêu thử nghiệm UTF-8 payload handoff",
        criteria: ["Tiêu chí 1 tiếng Việt có dấu", "Tiêu chí 2 kiểm định UTF-8"],
      }),
      "utf8",
    );

    const result = await run(["--init", "--file", payloadPath, "--full"]);
    expect(result.code).toBe(0);
    const task = JSON.parse(result.out) as {
      id: string;
      title: string;
      goal: string;
      acceptanceCriteria: { id: string; text: string }[];
    };
    expect(task.title).toBe("Khởi tạo tác vụ có dấu tiếng Việt qua file UTF-8");
    expect(task.goal).toBe("Mục tiêu thử nghiệm UTF-8 payload handoff");
    expect(task.acceptanceCriteria.map((c) => c.text)).toEqual([
      "Tiêu chí 1 tiếng Việt có dấu",
      "Tiêu chí 2 kiểm định UTF-8",
    ]);
  });

  it("defaults to brief output on --init and supports --brief explicitly", async () => {
    await initializedProject();

    const briefDefault = await run(["--init", "--title", "Default Brief"]);
    expect(briefDefault.code).toBe(0);
    const parsedDefault = JSON.parse(briefDefault.out) as Record<string, unknown>;
    expect(Object.keys(parsedDefault).sort()).toEqual(["checkpoint", "id", "status", "taskDir", "updatedAt"]);
    expect(parsedDefault.status).toBe("planning");

    await runCli(["node", "harnix", "pause"]);

    const briefExplicit = await run(["--init", "--title", "Explicit Brief", "--brief"]);
    expect(briefExplicit.code).toBe(0);
    const parsedExplicit = JSON.parse(briefExplicit.out) as Record<string, unknown>;
    expect(Object.keys(parsedExplicit).sort()).toEqual(["checkpoint", "id", "status", "taskDir", "updatedAt"]);
  });

  it("names the flag to fix and creates nothing when a check spec is wrong", async () => {
    await initializedProject();

    const result = await run(["--init", "--title", "Bad", "--with-check", "id=check-a;command=node -e 0;input=src/**"]);

    expect(result.code).toBe(2);
    expect(result.err).toMatch(/--with-check.*missing key criteria/su);
  });

  it("keeps --with-check and a repeated --text for --init only", async () => {
    await initializedProject();

    const withCheck = await run(["--inspect", "--with-check", "id=a;command=x;criteria=ac-1;input=a"]);
    const repeated = await run(["--add-decision", "d", "--text", "one", "--text", "two", "--rationale", "r"]);

    expect(withCheck.err).toMatch(/--with-check requires workflow --init/u);
    expect(repeated.err).toMatch(/--text may repeat only with workflow --init/u);
  });
});

describe.sequential("workflow --finish secret advisory", () => {
  async function finishableWithSecret(): Promise<void> {
    const root = await fixture();
    await initializeUtcProject(root);
    const task = await finishingTask(root, "2026-08-13T00:00:00.000Z");
    await mkdir(join(root, "config"), { recursive: true });
    await writeFile(join(root, "config", "ci.json"), `{ "Password": "${"Hunter2"}xyz" }`);
    const harnixRoot = join(root, ".harnix");
    await saveTask(harnixRoot, { ...task, relevantPaths: ["config/ci.json"] });
    await setActiveTask(harnixRoot, task.id);
    process.chdir(root);
  }

  it("prints secretAdvisory with --brief, without any value, and still finishes", async () => {
    await finishableWithSecret();

    const result = await run(["--finish", "--brief"]);

    expect(result.code).toBe(0);
    expect(JSON.parse(result.out)).toMatchObject({
      status: "completed",
      secretAdvisory: { files: 1, findings: [{ path: "config/ci.json", rule: "credential-assignment" }] },
    });
    expect(result.out).not.toContain("Hunter2");
  });

  it("keeps the full --finish output as the bare task with --full", async () => {
    await finishableWithSecret();

    const result = await run(["--finish", "--full"]);

    expect(JSON.parse(result.out)).not.toHaveProperty("secretAdvisory");
    expect(JSON.parse(result.out)).toMatchObject({ status: "completed" });
  });
});

describe.sequential("workflow --inspect --task", () => {
  it("reads another unfinished task without moving the active pointer, and refuses a terminal or missing one", async () => {
    const root = await fixture();
    const active = await implementingTaskV3(root);
    const other = buildTaskV3({ id: "20260814-120000-other", title: "Other", goal: "Another task" });
    await saveTask(join(root, ".harnix"), other);
    process.chdir(root);

    const inspected = await run(["--inspect", "--task", other.id]);
    const unchanged = await run(["--inspect"]);

    expect(inspected.code).toBe(0);
    expect(JSON.parse(inspected.out)).toMatchObject({ activeTask: { id: other.id, status: "planning" } });
    expect(JSON.parse(unchanged.out)).toMatchObject({ activeTask: { id: active.id } });
    expect((await run(["--inspect", "--task", "20260815-120000-missing"])).err).toMatch(/not found/u);
    await saveTask(join(root, ".harnix"), {
      ...other,
      id: "20260816-120000-done",
      status: "completed",
      checkpoint: "finishing",
      completedAt: other.updatedAt,
      acceptanceCriteria: [{ id: "ac-one", text: "t", status: "waived", evidenceIds: [], waiverReason: "fixture" }],
    });
    expect((await run(["--inspect", "--task", "20260816-120000-done"])).err).toMatch(/terminal/u);
  });
});

describe.sequential("workflow --cancel --task", () => {
  it("cancels another unfinished task, keeps the active pointer and refuses a finished task with a hint", async () => {
    const root = await fixture();
    const active = await implementingTaskV3(root);
    const other = buildTaskV3({ id: "20260814-120000-extra", title: "Extra", goal: "Task thừa" });
    await saveTask(join(root, ".harnix"), other);
    process.chdir(root);

    const cancelled = await run(["--cancel", "--task", other.id, "--reason", "Trùng với task đang làm."]);
    const again = await run(["--cancel", "--task", other.id, "--reason", "Trùng với task đang làm."]);
    const unchanged = await run(["--inspect"]);

    expect(cancelled.code).toBe(0);
    expect(JSON.parse(cancelled.out)).toMatchObject({ id: other.id, status: "cancelled" });
    expect(again.err).toMatch(/terminal task cannot be edited/u);
    expect(JSON.parse(again.out)).toMatchObject({
      ok: false,
      error: { hint: expect.stringContaining("harnix tasks") },
    });
    expect(JSON.parse(unchanged.out)).toMatchObject({ activeTask: { id: active.id, status: "in_progress" } });
  });
});

describe.sequential("workflow --reason hint", () => {
  it("names the running flag and a runnable --reason example when the reason is missing after planning", async () => {
    const root = await fixture();
    await implementingTaskV3(root);
    process.chdir(root);

    const result = await run(["--set-criterion", "a", "--text", "Tiêu chí mới"]);

    expect(result.err).toMatch(/--reason/u);
    expect(JSON.parse(result.out)).toMatchObject({
      ok: false,
      error: { hint: expect.stringContaining('harnix workflow --set-criterion ... --reason "<10-1000 ký tự>"') },
    });
  });
});

describe.sequential("workflow --set-criterion", () => {
  it("rewrites a criterion from flags with accented text and keeps the flag rules", async () => {
    const root = await fixture();
    await initializeUtcProject(root);
    const task = buildTaskV3({ id: "20260814-120000-edit", title: "Edit", goal: "Sửa tiêu chí" });
    await saveTask(join(root, ".harnix"), task);
    await setActiveTask(join(root, ".harnix"), task.id);
    process.chdir(root);

    const result = await run(["--set-criterion", "ac-one", "--text", "Tiêu chí đã sửa", "--brief"]);

    expect(result.code).toBe(0);
    expect(JSON.parse(result.out)).toMatchObject({ id: task.id, status: "planning" });
    const inspected = JSON.parse((await run(["--inspect"])).out) as {
      activeTask: { acceptanceCriteria: { text: string }[] };
    };
    expect(inspected.activeTask.acceptanceCriteria[0]?.text).toBe("Tiêu chí đã sửa");
    expect((await run(["--set-criterion", "ac-one"])).err).toMatch(/--set-criterion requires --text/u);
    expect((await run(["--inspect", "--text", "x"])).err).toMatch(/--text requires workflow/u);
  });
});

describe.sequential("workflow --transition --dry-run --task", () => {
  it("checks another planning task read-only and refuses --task for a real state change", async () => {
    const root = await fixture();
    const active = await implementingTaskV3(root);
    const other = buildTaskV3({ id: "20260814-120000-other", title: "Other", goal: "Another task" });
    await saveTask(join(root, ".harnix"), other);
    process.chdir(root);

    const otherFile = join(root, ".harnix", "tasks", taskMonth(other.id), other.id, "task.json");
    const before = await readFile(otherFile, "utf8");
    const dry = await run(["--transition", "ready/ready", "--dry-run", "--task", other.id]);
    const real = await run(["--transition", "ready/ready", "--task", other.id]);
    const unchanged = await run(["--inspect"]);

    expect(dry.code).toBe(0);
    expect(JSON.parse(dry.out)).toMatchObject({
      dryRun: true,
      task: { id: other.id, status: "planning" },
      target: { status: "ready" },
    });
    expect(JSON.parse(dry.out)).toHaveProperty("valid");
    expect(await readFile(otherFile, "utf8")).toBe(before);
    expect(real.code).not.toBe(0);
    expect(real.err).toMatch(/only together with --dry-run/u);
    expect(JSON.parse(unchanged.out)).toMatchObject({ activeTask: { id: active.id } });
  });
});

describe.sequential("workflow note flags without an id", () => {
  it.each([
    ["--add-decision", ["--rationale", "why"]],
    ["--add-risk", []],
    ["--add-criterion", []],
    ["--set-criterion", []],
  ])("says %s takes an id instead of reporting stray operands", async (flag, extra) => {
    const root = await fixture();
    await implementingTaskV3(root);
    process.chdir(root);

    const swallowed = await run([flag, "--text", "lesson", ...extra, "--brief"]);
    const prose = await run([flag, "a lesson in words", "--text", "t", ...extra, "--brief"]);

    expect(swallowed.code).not.toBe(0);
    expect(swallowed.err).toContain(`${flag} takes an id (for example dec-1)`);
    expect(prose.err).toContain(`${flag} takes an id`);
  });

  it("still accepts a valid id", async () => {
    const root = await fixture();
    await implementingTaskV3(root);
    process.chdir(root);

    expect((await run(["--add-risk", "r1", "--text", "t", "--brief"])).code).toBe(0);
  });
});
