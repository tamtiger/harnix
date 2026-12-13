import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { claudeResult, claudeTool, jsonl, makeHome } from "test/support/audit-fixtures.js";
import { audit } from "test/support/audit-modules.js";
import { TOOLS } from "src/core/tools/registry.js";

interface Use {
  commands: Record<string, number>;
  flags: Record<string, number>;
  tools: Record<string, number>;
  unused: { commands: string[]; flags: string[]; tools: string[] };
}
interface Report {
  agents: Record<string, { use?: Use; counters: Record<string, unknown> }>;
}

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function harnixRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "harnix-audit-use-"));
  directories.push(repo);
  mkdirSync(join(repo, ".harnix"), { recursive: true });
  writeFileSync(join(repo, ".harnix", "config.yaml"), "version: 1\n");
  return repo;
}

function run(commands: string[], format = "json"): { text: string; report: Report } {
  const repo = harnixRepo();
  const lines = commands.flatMap((command, at) => [
    claudeTool("Bash", { command }, `t${at}`, repo),
    claudeResult(`t${at}`, '{"ok":true}', false),
  ]);
  const home = makeHome({ ".claude/projects/p/s0.jsonl": jsonl(...lines) });
  directories.push(home);
  let text = "";
  audit.main(["--home", home, "--agent", "claude", "--format", format], (chunk) => (text += chunk));
  const empty: Report = { agents: {} };
  return { text, report: format === "json" ? (JSON.parse(text) as Report) : empty };
}

describe("the use block", () => {
  it("counts each public command, workflow flag and packaged tool the session called", () => {
    const { report } = run([
      "harnix workflow --preflight",
      "harnix workflow --init-epic --title x --member a|b --brief",
      "harnix workflow --set-paths --relevant-path a --brief",
      "harnix tool guard --command 'rm -rf x'",
      "harnix tool guard --command 'ls'",
      "harnix tool redact notes.txt",
      "harnix status --summary",
    ]);
    const use = report.agents.claude?.use as Use;

    expect(use.commands).toMatchObject({ workflow: 3, tool: 3, status: 1, doctor: 0 });
    expect(use.flags).toMatchObject({
      "--preflight": 1,
      "--init-epic": 1,
      "--set-paths": 1,
      "--init": 0,
      "--finish": 0,
    });
    expect(use.tools).toMatchObject({ guard: 2, redact: 1, browser: 0 });
  });

  it("matches a flag by its whole name, so --init is not counted for --init-epic", () => {
    const { report } = run(["harnix workflow --init-epic --title x --member a|b --brief"]);

    expect(report.agents.claude?.use?.flags["--init"]).toBe(0);
  });

  it("lists every catalog entry with a zero count as unused", () => {
    const { report } = run(["harnix tool guard --command ls"]);
    const use = report.agents.claude?.use as Use;

    expect(Object.keys(use.tools).sort()).toEqual(TOOLS.map((tool) => tool.name).sort());
    expect(use.unused.tools).not.toContain("guard");
    expect(use.unused.tools).toContain("browser");
    expect(use.unused.commands).toContain("doctor");
    expect(use.unused.flags).toContain("--finish");
  });

  it("keeps a name outside the catalog out of the report: it is not a key and it is not echoed", () => {
    const { text, report } = run([
      "harnix tool my-private-tool --path very/private",
      "harnix workflow --secret-flag-name 1",
      "harnix private-command",
    ]);
    const use = report.agents.claude?.use as Use;

    expect(text).not.toContain("my-private-tool");
    expect(text).not.toContain("secret-flag-name");
    expect(text).not.toContain("private-command");
    expect(text).not.toContain("very/private");
    expect(use.commands.tool).toBe(1);
    expect(Object.keys(use.tools)).not.toContain("my-private-tool");
  });

  it("holds only numbers and catalog names", () => {
    const { report } = run(["harnix tool guard --command ls", "harnix workflow --preflight"]);
    const use = report.agents.claude?.use as Use;

    for (const group of [use.commands, use.flags, use.tools])
      for (const value of Object.values(group)) expect(Number.isInteger(value)).toBe(true);
  });

  it("is not repeated inside counters", () => {
    const { report } = run(["harnix tool guard --command ls"]);

    expect(report.agents.claude?.counters).not.toHaveProperty("use");
  });

  it("shows the unused names in the Markdown report", () => {
    const { text } = run(["harnix tool guard --command ls"], "markdown");

    expect(text).toMatch(/unused/iu);
    expect(text).toContain("browser");
  });
});
