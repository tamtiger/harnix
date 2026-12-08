import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { claudeResult, claudeTool, jsonl, makeHome } from "test/support/audit-fixtures.js";
import { audit } from "test/support/audit-modules.js";

interface Repeat {
  shape: string;
  sessions: number;
}
interface Report {
  agents: Record<string, { repeats?: Repeat[] }>;
}

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function harnixRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "harnix-audit-repeats-"));
  directories.push(repo);
  mkdirSync(join(repo, ".harnix"), { recursive: true });
  writeFileSync(join(repo, ".harnix", "config.yaml"), "version: 1\n");
  return repo;
}

const session = (cwd: string, commands: string[]) =>
  jsonl(
    ...commands.flatMap((command, at) => [
      claudeTool("Bash", { command }, `t${at}`, cwd),
      claudeResult(`t${at}`, '{"ok":true}', false),
    ]),
  );

function run(sessions: string[][], extra: string[]): { text: string; report: Report } {
  const repo = harnixRepo();
  const home = makeHome(
    Object.fromEntries(
      sessions.map((commands, index) => [`.claude/projects/p/s${index}.jsonl`, session(repo, commands)]),
    ),
  );
  directories.push(home);
  let text = "";
  audit.main(["--home", home, "--agent", "claude", ...extra], (chunk) => (text += chunk));
  return { text, report: JSON.parse(text) as Report };
}

const focused = (index: number) =>
  `pnpm vitest run test/private-${index}.test.ts --my-private-flag-value=secret${index}`;

describe("--repeats", () => {
  it("lists a command shape that three sessions share, without flags, paths or values", () => {
    const { text, report } = run([[focused(1)], [focused(2)], [focused(3)], ["pnpm lint"]], ["--repeats"]);

    expect(report.agents.claude?.repeats).toEqual([{ shape: "pnpm vitest run <arg>", sessions: 3 }]);
    expect(text).not.toContain("my-private-flag-value");
    expect(text).not.toContain("private-1");
    expect(text).not.toContain("secret1");
  });

  it("counts a session once and leaves out a shape seen in fewer than three sessions", () => {
    const { report } = run([[focused(1), focused(2), focused(3)], [focused(4)]], ["--repeats"]);

    expect(report.agents.claude?.repeats).toEqual([]);
  });

  it("does not keep a token-like word as part of a shape", () => {
    const login = (index: number) => `mycli login ghp1234abcd${index}`;
    const { text, report } = run([[login(1)], [login(2)], [login(3)]], ["--repeats"]);

    expect(report.agents.claude?.repeats).toEqual([{ shape: "mycli login <arg>", sessions: 3 }]);
    expect(text).not.toContain("ghp1234");
  });

  it("adds no repeats field without the flag", () => {
    const { report } = run([[focused(1)], [focused(2)], [focused(3)]], []);

    expect(report.agents.claude).not.toHaveProperty("repeats");
  });

  it("shapes each segment of a chained command and drops redirections", () => {
    const chained = (index: number) =>
      `cd src && pnpm lint 2>&1 | tail -3; pnpm vitest run a${index}.test.ts > out.txt`;
    const { report } = run([[chained(1)], [chained(2)], [chained(3)]], ["--repeats"]);

    expect(report.agents.claude?.repeats).toEqual([
      { shape: "pnpm lint", sessions: 3 },
      { shape: "pnpm vitest run <arg>", sessions: 3 },
    ]);
  });

  it("ignores harnix, navigation and read-only commands", () => {
    const noisy = ["harnix status", "cd src", "ls -la", "cat a.txt", "echo hi", "git diff | head"];
    const { report } = run([noisy, noisy, noisy], ["--repeats"]);

    expect(report.agents.claude?.repeats).toEqual([]);
  });
});
