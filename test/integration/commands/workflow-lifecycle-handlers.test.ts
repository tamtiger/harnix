import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { runCli } from "src/cli-program.js";
import { output } from "test/support/integration-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const fixture = useTemporaryRepositories("harnix-init-artifacts-");
afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

async function run(argv: string[]) {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", "workflow", ...argv], {});
  const result = { code, out: output(stdout.mock.calls), err: output(stderr.mock.calls) };
  stdout.mockRestore();
  stderr.mockRestore();
  return result;
}

async function project(): Promise<string> {
  const root = await fixture();
  await initializeUtcProject(root);
  await mkdir(join(root, "notes"), { recursive: true });
  await writeFile(join(root, "notes", "prd.md"), "# PRD của tôi\n\nNội dung riêng.\n", "utf8");
  await writeFile(join(root, "notes", "plan.md"), "- [ ] [chk-1] Slice riêng\n", "utf8");
  process.chdir(root);
  return root;
}

describe("workflow --init artifacts and task directory", () => {
  it("prints the repository-relative task directory", async () => {
    await project();
    const result = await run(["--init", "--title", "Dir", "--command", "pnpm test", "--brief"]);

    expect(result.code, result.err).toBe(0);
    const parsed = JSON.parse(result.out) as { id: string; taskDir: string };
    expect(parsed.taskDir).toBe(`.harnix/tasks/${parsed.id.slice(0, 4)}-${parsed.id.slice(4, 6)}/${parsed.id}`);
  });

  it("writes --prd-file and --plan-file instead of the templates for a Full task", async () => {
    const root = await project();
    const result = await run([
      "--init",
      "--title",
      "Full",
      "--mode",
      "full",
      "--command",
      "pnpm test",
      "--prd-file",
      "notes/prd.md",
      "--plan-file",
      "notes/plan.md",
      "--brief",
    ]);

    expect(result.code, result.err).toBe(0);
    const { taskDir } = JSON.parse(result.out) as { taskDir: string };
    expect(await readFile(join(root, taskDir, "prd.md"), "utf8")).toBe("# PRD của tôi\n\nNội dung riêng.\n");
    expect(await readFile(join(root, taskDir, "plan.md"), "utf8")).toBe("- [ ] [chk-1] Slice riêng\n");
  });

  it("refuses the files for a Lite task and a path that leaves the project", async () => {
    await project();
    const lite = await run(["--init", "--title", "Lite", "--command", "pnpm test", "--prd-file", "notes/prd.md"]);
    expect(lite.code).not.toBe(0);
    expect(lite.err).toMatch(/--mode full/u);

    const outside = await run([
      "--init",
      "--title",
      "Out",
      "--mode",
      "full",
      "--command",
      "pnpm test",
      "--plan-file",
      "../escape.md",
    ]);
    expect(outside.code).not.toBe(0);
  });
});

async function epicProject(): Promise<string> {
  const root = await project();
  await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
  await mkdir(join(root, "test"), { recursive: true });
  await writeFile(join(root, "test", "sample.test.ts"), "");
  return root;
}
const MEMBERS = [
  "--member",
  "Thêm cổng kiểm|add-gate",
  "--member",
  "Đồng bộ tài liệu|sync-docs",
  "--member",
  "Phát hành|release",
];

describe.sequential("workflow --init-epic --mode and --set-mode", () => {
  it("prints the Full hint on stderr and in the advisories of the result, also for a dry run", async () => {
    await epicProject();

    const result = await run(["--init-epic", "--title", "Epic thử", "--slug", "trial-epic", ...MEMBERS]);

    expect(result.code).toBe(0);
    expect(result.err).toMatch(/notice: every member is Lite: pass --mode full/u);
    const printed = JSON.parse(result.out) as { advisories: string[] };
    expect(printed.advisories.join("\n")).toContain("every member is Lite: pass --mode full");

    const preview = await run(["--init-epic", "--dry-run", "--title", "Epic hai", "--slug", "second-epic", ...MEMBERS]);
    const { advisories } = JSON.parse(preview.out) as { advisories: string[] };
    expect(advisories.join("\n")).toContain("every member is Lite: pass --mode full");
    expect(advisories.join("\n")).toMatch(/\d{8}-\d{6}-trial-epic/u);
    for (const line of advisories) expect(preview.err).toContain(`notice: ${line}`);
  });

  it("creates Full members with --mode full and gives no mode hint", async () => {
    await epicProject();

    const result = await run([
      "--init-epic",
      "--mode",
      "full",
      "--title",
      "Epic thử",
      "--slug",
      "full-epic",
      "--full",
      ...MEMBERS,
    ]);

    expect(result.code).toBe(0);
    expect(result.err).not.toContain("every member is Lite");
    expect((JSON.parse(result.out) as { task: { mode: string } }).task.mode).toBe("full");
  });

  it("raises a planning member to Full with --set-mode and --task", async () => {
    await epicProject();
    const created = await run(["--init-epic", "--title", "Epic thử", "--slug", "trial-epic", ...MEMBERS]);
    const ids = (JSON.parse(created.out) as { members: { id: string }[] }).members.map(({ id }) => id);

    const raised = await run(["--set-mode", "full", "--task", ids[1] as string, "--full"]);

    expect(raised.code).toBe(0);
    expect((JSON.parse(raised.out) as { id: string; mode: string }).mode).toBe("full");
    const lowered = await run(["--set-mode", "lite", "--task", ids[1] as string]);
    expect(lowered.code).not.toBe(0);
    expect(lowered.err).toContain("cannot be lowered");
  });

  it("rejects --mode with another action and --set-mode with an unknown task id", async () => {
    await epicProject();

    const misplaced = await run(["--inspect", "--mode", "full"]);
    expect(misplaced.code).not.toBe(0);
    const unknown = await run(["--set-mode", "full", "--task", "20260101-000000-nope"]);
    expect(unknown.code).not.toBe(0);
  });
});
