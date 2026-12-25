import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { clearBrokenActivePointer } from "src/core/doctor/active-pointer-fix.js";
import { acquireHarnixFileLock } from "src/utils/file-lock.js";
import { saveTask, setActiveTask } from "src/core/tasks/task.js";
import { buildCompletedTaskV3, buildTaskV3 } from "test/support/builders.js";
import { output, snapshotTree } from "test/support/integration-fixtures.js";
import { taskMonth } from "test/support/task-paths.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";

const repository = useTemporaryRepositories("harnix-active-pointer-");
const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const ID = "20260101-000000-broken";
const GOOD = "20260101-000100-good";
const CORRUPT = '{ "title": "PRIVATE_CANARY", not json';

afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

const pointer = (root: string) => join(root, ".harnix", "tasks", ".active");
const record = (root: string, id = ID) => join(root, ".harnix", "tasks", taskMonth(id), id, "task.json");

async function project(content?: string): Promise<string> {
  const root = await repository();
  await initializeUtcProject(root);
  await saveTask(join(root, ".harnix"), buildTaskV3({ id: GOOD }));
  if (content !== undefined) await writeFile(pointer(root), content);
  return root;
}

async function corruptRecord(root: string): Promise<void> {
  await mkdir(join(record(root), ".."), { recursive: true });
  await writeFile(record(root), CORRUPT);
}

async function run(...argv: string[]) {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", ...argv]);
  const result = { code, out: output(stdout.mock.calls) };
  stdout.mockRestore();
  stderr.mockRestore();
  return result;
}

const INIT = ["workflow", "--init", "--title", "Next task", "--command", "node --test"];

const BROKEN = [
  { name: "text that is not a task ID", content: "../PRIVATE_CANARY\n" },
  { name: "a task that does not exist", content: "20260101-000000-missing\n" },
  { name: "a corrupt task record", content: `${ID}\n` },
];

describe("a broken active pointer", () => {
  it.each(BROKEN)("is repaired by doctor --fix when it holds $name", async ({ content }) => {
    const root = await project(content);
    await corruptRecord(root);
    process.chdir(root);

    const doctor = await run("doctor", "--fix");

    expect((JSON.parse(doctor.out) as { summary: { fixed: number } }).summary.fixed).toBeGreaterThan(0);
    expect(await readFile(pointer(root), "utf8")).toBe("");
    expect(await readFile(record(root), "utf8")).toBe(CORRUPT);
    expect(doctor.out).toContain("task-invalid-historical");
    expect((await run("status")).code).toBe(0);
    expect((await run(...INIT)).code).toBe(0);
  });

  it.each(BROKEN)("makes every command name the repair and write nothing when it holds $name", async ({ content }) => {
    const root = await project(content);
    await corruptRecord(root);
    process.chdir(root);
    const before = await snapshotTree(root);

    for (const argv of [["status"], ["pause"], ["resume", GOOD], ["workflow", "--preflight"], INIT]) {
      const { code, out } = await run(...argv);
      expect({ argv, code }).toEqual({ argv, code: 2 });
      expect(out).toContain("harnix doctor --fix");
      expect(out).not.toContain("PRIVATE_CANARY");
      expect(out).not.toContain(JSON.stringify(root).slice(1, -1));
    }
    await run("doctor");
    expect(await snapshotTree(root)).toEqual(before);
  });
});

describe("clearBrokenActivePointer", () => {
  it("keeps a pointer to a valid or finished task and does nothing without a pointer", async () => {
    const root = await project();
    expect(await clearBrokenActivePointer(root)).toBe(0);
    await setActiveTask(join(root, ".harnix"), GOOD);
    expect(await clearBrokenActivePointer(root)).toBe(0);
    const done = "20260101-000200-done";
    await saveTask(join(root, ".harnix"), buildCompletedTaskV3({ id: done }));
    await setActiveTask(join(root, ".harnix"), done);
    expect(await clearBrokenActivePointer(root)).toBe(0);
    expect((await readFile(pointer(root), "utf8")).trim()).toBe(done);
  });

  it("keeps the pointer when the record cannot be read, since the pointer may be good", async () => {
    const root = await project(`${ID}\n`);
    await mkdir(record(root), { recursive: true });

    await expect(clearBrokenActivePointer(root)).rejects.toThrow();
    expect(await readFile(pointer(root), "utf8")).toBe(`${ID}\n`);
  });

  it("clears a pointer to an archived task", async () => {
    const root = await project(`${ID}\n`);
    const archived = join(root, ".harnix", "tasks", "_archive", "2026-01", ID);
    await mkdir(archived, { recursive: true });
    await writeFile(join(archived, "task.json"), JSON.stringify(buildCompletedTaskV3({ id: ID })));

    expect(await clearBrokenActivePointer(root)).toBe(1);
  });

  it("keeps a good pointer that another writer stored while it waited for the lock", async () => {
    const root = await project("not-a-task\n");
    const lock = await acquireHarnixFileLock(join(root, ".harnix", "tmp", "workflow.lock"));
    const fixing = clearBrokenActivePointer(root);
    await new Promise((resolve) => setTimeout(resolve, 100));
    await setActiveTask(join(root, ".harnix"), GOOD);
    await lock.release();

    expect(await fixing).toBe(0);
    expect((await readFile(pointer(root), "utf8")).trim()).toBe(GOOD);
    await rm(join(root, ".harnix", "tmp"), { recursive: true, force: true });
  });
});
