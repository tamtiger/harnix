import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { initializeProject } from "src/commands/init.js";
import { output } from "test/support/integration-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const fixture = useTemporaryRepositories("harnix-workflow-friction-");
afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

async function run(...argv: string[]) {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", "workflow", ...argv]);
  const result = { code, out: output(stdout.mock.calls), err: output(stderr.mock.calls) };
  stdout.mockRestore();
  stderr.mockRestore();
  return result;
}

async function project(): Promise<string> {
  const root = await fixture();
  await initializeProject({ developer: "tam", root, yes: true });
  await mkdir(join(root, "src"), { recursive: true });
  await mkdir(join(root, "test"), { recursive: true });
  await writeFile(join(root, "src", "a.js"), "export const a = 1;\n");
  await writeFile(join(root, "test", "a.test.js"), "export {};\n");
  await writeFile(join(root, "package.json"), '{"name":"p","scripts":{"test":"node -v"}}\n');
  process.chdir(root);
  return root;
}

const init = (...extra: string[]) => run("--init", "--title", "t", "--text", "behaves", ...extra);

describe("--init warns about a suite check the ready gate will refuse", () => {
  it("says so for narrow inputs and stays quiet for inputs that cover source and tests", async () => {
    await project();
    const narrow = await init("--input", "src/**");
    expect(narrow.code).toBe(0);
    expect(narrow.err).toMatch(/notice: ready will refuse this task: .*source and tests/u);
    const wide = await init("--input", "src/**", "--input", "test/**");
    expect(wide.err).not.toMatch(/ready will refuse/u);
  });
});

describe("--criterion --waive", () => {
  it("waives with the reason and needs one", async () => {
    await project();
    await init("--text", "second");
    const missing = await run("--criterion", "ac-2", "--waive");
    expect(missing.code).toBe(2);
    expect(missing.err).toMatch(/--waive requires --reason/u);
    await run("--transition", "ready/ready");
    const waived = await run("--criterion", "ac-2", "--waive", "--reason", "the user dropped this criterion");
    expect(waived.code).toBe(0);
    const task = await run("--inspect");
    expect(task.out).toContain('"status":"waived"');
    expect(task.out).toContain('"waiverReason":"the user dropped this criterion"');
  });

  it("is refused together with --met, and --reason alone stays refused for --criterion", async () => {
    await project();
    await init();
    const both = await run("--criterion", "ac-1", "--met", "--waive", "--reason", "a long enough reason");
    expect(both.err).toMatch(/--met or --waive/u);
    const reason = await run("--criterion", "ac-1", "--met", "--reason", "a long enough reason");
    expect(reason.err).toMatch(/--reason/u);
    const unknown = await run("--criterion", "ac-9", "--waive", "--reason", "a long enough reason");
    expect(unknown.code).toBe(2);
    expect(unknown.err).toMatch(/ac-9/u);
  });
});

describe("--tick without a plan.md", () => {
  it("succeeds with a notice on a Lite task", async () => {
    await project();
    await init();
    const ticked = await run("--tick", "all");
    expect(ticked.code).toBe(0);
    expect(ticked.err).toMatch(/notice: a Lite task has no plan\.md, so there is nothing to tick/u);
  });
});

describe("the ready risk questions", () => {
  it("are asked on the first ready and not again after a replan", async () => {
    const root = await project();
    await init("--mode", "full", "--with-check", "id=chk;command=node -v;criteria=ac-1;input=src/**");
    const tasks = JSON.parse((await run("--inspect")).out) as { activeTask: { id: string } };
    const month = `${tasks.activeTask.id.slice(0, 4)}-${tasks.activeTask.id.slice(4, 6)}`;
    const directory = join(root, ".harnix", "tasks", month, tasks.activeTask.id);
    await writeFile(join(directory, "prd.md"), "# PRD\n\nac-1 behaves.\n");
    await writeFile(join(directory, "plan.md"), "# Plan\n\n- [ ] [check-suite] ac-1 behaves\n");
    const first = await run("--transition", "ready/ready", "--reviewed");
    expect(first.err).toMatch(/Premortem/u);
    await run("--add-criterion", "ac-2", "--text", "more", "--check", "chk", "--reason", "one more behavior");
    await writeFile(join(directory, "plan.md"), "# Plan\n\n- [ ] [check-suite] ac-1 and ac-2 behave\n");
    const again = await run("--transition", "ready/ready", "--reviewed");
    expect(again.code).toBe(0);
    expect(again.err).not.toMatch(/Premortem/u);
  });
});

describe("the suite gate hint", () => {
  it("is a command whose inputs are accepted as written", async () => {
    await project();
    await init("--input", "src/**");
    const refused = await run("--transition", "ready/ready");
    const line = refused.err.split("\n").find((text) => text.startsWith("Gợi ý:")) ?? "";
    const inputs = [...line.matchAll(/--input "([^"]+)"/gu)].map((match) => match[1]!);
    expect(inputs).toEqual(["src/**", "test/**"]);
  });
});

describe("--waive next to other actions", () => {
  it.each([
    ["--met", "--waive", "--transition", "verifying/finishing", "--finish"],
    ["--waive", "--evidence-ids", "ev-1"],
    ["--met", "--waive", "--evidence", "--check", "check-suite", "--result", "pass", "--summary", "ran it"],
  ])("is refused: %s %s %s", async (...extra) => {
    await project();
    await init();
    const refused = await run("--criterion", "ac-1", "--reason", "the user dropped this one", ...extra);
    expect(refused.code).toBe(2);
    expect((await run("--inspect")).out).not.toContain('"status":"waived"');
  });
});

describe("--init with a suite check that runs only part of the tests", () => {
  it("warns about ready, not finish", async () => {
    await project();
    const narrow = await init("--command", "node test/a.test.js", "--input", "src/**", "--input", "test/**");
    expect(narrow.code).toBe(0);
    expect(narrow.err).toMatch(/notice: ready will refuse this task: Workflow ready: .*project test command/u);
    const uncovered = await init("--input", "src/**");
    expect(uncovered.err).not.toMatch(/finish will refuse/u);
  });
});
