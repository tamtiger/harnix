import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { toolCommand } from "src/commands/tool.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const temporaryRepository = useTemporaryRepositories("harnix-tool-command-");

afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

async function capture(argv: string[]): Promise<{ code: number; lines: Record<string, unknown>[] }> {
  const lines: string[] = [];
  vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
    lines.push(String(chunk));
    return true;
  });
  vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", ...argv]);
  return { code, lines: lines.map((line) => JSON.parse(line) as Record<string, unknown>) };
}

describe("harnix tool", () => {
  it("lists the catalog as one JSON line in a directory that is not a Harnix project", async () => {
    process.chdir(await temporaryRepository());
    const { code, lines } = await capture(["tool"]);
    expect(code).toBe(0);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ ok: true, tools: expect.any(Array) });
  });

  it("answers an unknown tool with an error line and a hint", async () => {
    process.chdir(await temporaryRepository());
    const { code, lines } = await capture(["tool", "nope"]);
    expect(code).toBe(2);
    expect(lines[0]).toMatchObject({
      ok: false,
      error: { exitCode: 2, message: expect.stringContaining("Unknown tool nope"), hint: expect.any(String) },
    });
  });

  it("passes unknown options and -- through to the tool instead of failing in Commander", async () => {
    process.chdir(await temporaryRepository());
    const { lines } = await capture(["tool", "nope", "--x", "--", "y"]);
    expect(lines[0]).toMatchObject({ ok: false, error: { message: expect.stringContaining("Unknown tool nope") } });
  });
});

describe("harnix tool with the real process, port and pipe", () => {
  it("reads the staged files through git and looks at a port nobody listens on", async () => {
    const root = await temporaryRepository();
    execFileSync("git", ["init", "-q"], { cwd: root });
    expect((await toolCommand(root, ["precommit"])).output).toMatchObject({ ok: true, files: 0 });
    expect((await toolCommand(root, ["port-who", "1"])).output).toMatchObject({ ok: true });
  });
});
