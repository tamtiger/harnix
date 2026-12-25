import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { output, snapshotTree } from "test/support/integration-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";

const repository = useTemporaryRepositories("harnix-config-gate-");
const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

async function run(...argv: string[]) {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", ...argv]);
  const out = output(stdout.mock.calls);
  stdout.mockRestore();
  stderr.mockRestore();
  return { code, message: (JSON.parse(out) as { error?: { message: string } }).error?.message };
}

const COMMANDS = [
  ["workflow", "--preflight"],
  ["workflow", "--init", "--title", "Next task", "--command", "node --test"],
  ["workflow", "--transition", "ready/ready"],
];

describe("workflow with a config that cannot be trusted", () => {
  it.each([
    ["empty", () => Buffer.alloc(0)],
    ["truncated", (valid: Buffer) => valid.subarray(0, Math.floor(valid.length / 2))],
    ["not UTF-8", (valid: Buffer) => Buffer.concat([valid, Buffer.from([0x23, 0x20, 0xff, 0xfe, 0x0a])])],
    [
      "against the schema",
      (valid: Buffer) => Buffer.from(valid.toString().replace("schemaVersion: 2", "schemaVersion: 99")),
    ],
  ])("refuses every command with the reason status gives when it is %s", async (_name, damage) => {
    const root = await repository();
    await initializeUtcProject(root);
    const config = join(root, ".harnix", "config.yaml");
    await writeFile(config, damage(await readFile(config)));
    process.chdir(root);
    const before = await snapshotTree(root);
    const status = await run("status");
    expect(status.code).toBe(2);

    for (const argv of COMMANDS) expect(await run(...argv)).toEqual({ code: 2, message: status.message });

    expect(await snapshotTree(root)).toEqual(before);
    expect((await run("workflow", "--schema")).code).toBe(0);
  });
});
