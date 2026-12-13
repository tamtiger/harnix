import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { claudeResult, claudeTool, jsonl, makeHome } from "test/support/audit-fixtures.js";
import { audit } from "test/support/audit-modules.js";

interface Group {
  sessions: number;
  failures: number;
  replanSaves: number;
  finishes: number;
  repeatedReads: number;
}
interface Report {
  agents: Record<string, { correlate?: Record<string, { loaded: Group; notLoaded: Group; warnings: string[] }> }>;
}

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function harnixRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "harnix-audit-correlate-"));
  directories.push(repo);
  mkdirSync(join(repo, ".harnix"), { recursive: true });
  writeFileSync(join(repo, ".harnix", "config.yaml"), "version: 1\n");
  return repo;
}

const session = (cwd: string, commands: { command: string; failed?: boolean }[]) =>
  jsonl(
    ...commands.flatMap(({ command, failed }, at) => [
      claudeTool("Bash", { command }, `t${at}`, cwd),
      claudeResult(`t${at}`, failed === true ? "error: boom" : '{"ok":true}', failed === true),
    ]),
  );

function run(sessions: { command: string; failed?: boolean }[][], extra: string[]): { text: string; report: Report } {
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

const review = "harnix skill harnix-plan --reference ready-review --raw";

describe("--correlate", () => {
  it("splits sessions by whether a MUST reference was loaded and sums outcome counters per group", () => {
    const { report } = run(
      [
        [{ command: review }, { command: "harnix workflow --preflight" }],
        [{ command: "harnix workflow --preflight" }, { command: "harnix workflow --set-check x", failed: true }],
        [{ command: "harnix workflow --preflight" }],
      ],
      ["--correlate"],
    );
    const group = report.agents.claude?.correlate?.["harnix-plan:ready-review"];

    expect(group?.loaded.sessions).toBe(1);
    expect(group?.notLoaded.sessions).toBe(2);
    expect(group?.loaded.failures).toBe(0);
    expect(group?.notLoaded.failures).toBe(1);
  });

  it("lists every MUST reference with two groups of plain numbers", () => {
    const { report } = run([[{ command: "harnix workflow --preflight" }]], ["--correlate"]);
    const correlate = report.agents.claude?.correlate ?? {};

    expect(Object.keys(correlate).sort()).toEqual([
      "harnix-implement:brownfield",
      "harnix-plan:delegation",
      "harnix-plan:pre-ready-risk",
      "harnix-plan:ready-review",
      "harnix-verify:evidence",
    ]);
    for (const entry of Object.values(correlate))
      for (const value of [...Object.values(entry.loaded), ...Object.values(entry.notLoaded)])
        expect(typeof value).toBe("number");
  });

  it("keeps commands and text out of the report", () => {
    const { text } = run(
      [[{ command: "harnix workflow --set-check secret-check-name", failed: true }]],
      ["--correlate"],
    );

    expect(text).not.toContain("secret-check-name");
    expect(text).not.toContain("boom");
  });

  it("warns when a group has fewer than 5 sessions", () => {
    const { report } = run([[{ command: review }], [{ command: "harnix workflow --preflight" }]], ["--correlate"]);
    const entry = report.agents.claude?.correlate?.["harnix-plan:ready-review"];

    expect(entry?.warnings).toEqual(
      expect.arrayContaining(["loaded-group-under-5-sessions", "not-loaded-group-under-5-sessions"]),
    );
  });

  it("warns when two references have the very same loaded group, and names the other one", () => {
    const both = [{ command: review }, { command: "harnix skill harnix-implement --reference brownfield --raw" }];
    const { report } = run(
      Array.from({ length: 5 }, () => both),
      ["--correlate"],
    );
    const correlate = report.agents.claude?.correlate ?? {};

    expect(correlate["harnix-plan:ready-review"]?.warnings).toContain(
      "loaded-identical-to:harnix-implement:brownfield",
    );
    expect(correlate["harnix-implement:brownfield"]?.warnings).toContain(
      "loaded-identical-to:harnix-plan:ready-review",
    );
    expect(correlate["harnix-plan:ready-review"]?.warnings).not.toContain("loaded-group-under-5-sessions");
  });

  it("gives every reference a warnings array, empty groups included", () => {
    const { report } = run([[{ command: "harnix workflow --preflight" }]], ["--correlate"]);

    for (const entry of Object.values(report.agents.claude?.correlate ?? {}))
      expect(Array.isArray(entry.warnings)).toBe(true);
  });

  it("adds no correlate field without the flag", () => {
    const { report } = run([[{ command: review }]], []);

    expect(report.agents.claude).not.toHaveProperty("correlate");
  });
});
