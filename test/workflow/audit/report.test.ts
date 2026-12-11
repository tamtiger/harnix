import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { claudeResult, claudeTool, jsonl, makeHome } from "test/support/audit-fixtures.js";
import { audit } from "test/support/audit-modules.js";

interface Rate {
  n: number;
  d: number;
  rate: number | null;
  confidence: string;
}
interface AgentReport {
  sessions: number;
  harnixSessions: number;
  sampleSize: number;
  skippedNotHarnix: number;
  rates: Record<string, Rate | Record<string, Rate>>;
  compare?: Record<string, { before: number | null; after: number | null; delta: number | null }>;
}
interface Report {
  agents: Record<string, AgentReport>;
}

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function harnixRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "harnix-audit-repo-"));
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

function homeWith(sessions: Record<string, string>): string {
  const home = makeHome(
    Object.fromEntries(Object.entries(sessions).map(([name, text]) => [`.claude/projects/p/${name}.jsonl`, text])),
  );
  directories.push(home);
  return home;
}

const run = (argv: string[]): { code: number; out: string } => {
  let out = "";
  const code = audit.main(argv, (text) => (out += text));
  return { code, out };
};
const report = (argv: string[]): Report => JSON.parse(run(argv).out) as Report;

describe("sample selection", () => {
  it("keeps every metric on Harnix sessions only and says how many sessions it skipped", () => {
    const repo = harnixRepo();
    const home = homeWith({
      one: session(repo, ["harnix workflow --preflight --brief"]),
      two: session("/nowhere/plain", ["ls"]),
    });

    const claude = report(["--home", home, "--agent", "claude"]).agents.claude!;

    expect(claude).toMatchObject({ sessions: 2, harnixSessions: 1, sampleSize: 1 });
  });

  it("--repo-only takes the newest sessions that are Harnix sessions", () => {
    const repo = harnixRepo();
    const home = homeWith({
      a: session(repo, ["harnix status --summary"]),
      b: session("/nowhere/plain", ["ls"]),
      c: session(repo, ["harnix status --summary"]),
    });
    for (const [name, day] of [
      ["a", "01"],
      ["b", "02"],
      ["c", "03"],
    ] as const) {
      const stamp = new Date(`2026-05-${day}`);
      utimesSync(join(home, `.claude/projects/p/${name}.jsonl`), stamp, stamp);
    }

    const claude = report(["--home", home, "--agent", "claude", "--repo-only", "--limit", "2"]).agents.claude!;

    expect(claude).toMatchObject({ sessions: 2, harnixSessions: 2, skippedNotHarnix: 1 });
  });

  it("--since leaves out sessions last written before the date", () => {
    const repo = harnixRepo();
    const home = homeWith({ old: session(repo, ["harnix status"]), fresh: session(repo, ["harnix status"]) });
    utimesSync(join(home, ".claude/projects/p/old.jsonl"), new Date("2026-01-01"), new Date("2026-01-01"));

    const claude = report(["--home", home, "--agent", "claude", "--since", "2026-06-01"]).agents.claude!;

    expect(claude.sessions).toBe(1);
    expect(run(["--home", home, "--since", "not-a-date"]).code).toBe(2);
  });
});

describe("rates carry their denominator", () => {
  it("gives n, d, rate and confidence, and a null rate when the denominator is zero", () => {
    const repo = harnixRepo();
    const home = homeWith({
      one: session(repo, ["harnix workflow --set-check c --brief", "harnix workflow --tick chk-1"]),
    });

    const rates = report(["--home", home, "--agent", "claude"]).agents.claude!.rates;

    expect(rates.briefWrites).toMatchObject({ n: 1, d: 2, rate: 0.5, confidence: "low" });
    expect(rates.preflightBeforeEdit).toMatchObject({ n: 0, d: 0, rate: null, confidence: "low" });
    expect(rates.failures).toMatchObject({ n: 0, d: 2 });
  });

  it("rates confidence by the denominator and marks a result-based rate low when no result could be read", () => {
    const repo = harnixRepo();
    const calls = Array.from({ length: 12 }, (_, at) =>
      claudeTool("Bash", { command: "harnix workflow --set-check c --brief" }, `u${at}`, repo),
    );
    const files = Object.fromEntries(calls.map((call, at) => [`s${at}`, jsonl(call)]));
    const rates = report(["--home", homeWith(files), "--agent", "claude"]).agents.claude!.rates;

    expect(rates.briefWrites).toMatchObject({ n: 12, d: 12, rate: 1, confidence: "medium" });
    expect((rates.failures as Rate).confidence).toBe("low");
  });
});

describe("compare and markdown", () => {
  it("--compare reads an earlier report and adds the change of every rate, without writing a file", () => {
    const repo = harnixRepo();
    const home = homeWith({
      one: session(repo, ["harnix workflow --set-check c --brief", "harnix workflow --tick chk-1"]),
    });
    const before = report(["--home", home, "--agent", "claude"]);
    before.agents.claude!.rates.briefWrites = { n: 0, d: 2, rate: 0, confidence: "low" };
    const earlier = join(home, "earlier.json");
    writeFileSync(earlier, JSON.stringify(before));

    const now = report(["--home", home, "--agent", "claude", "--compare", earlier]).agents.claude!;

    expect(now.compare!.briefWrites).toEqual({ before: 0, after: 0.5, delta: 0.5 });
    expect(run(["--home", home, "--compare", join(home, "missing.json")]).code).toBe(2);
  });

  it("--format markdown prints a table with a row per rate and the sample behind it", () => {
    const repo = harnixRepo();
    const home = homeWith({ one: session(repo, ["harnix workflow --set-check c --brief"]) });

    const { code, out } = run(["--home", home, "--agent", "claude", "--format", "markdown"]);

    expect(code).toBe(0);
    expect(out).toContain("## claude");
    expect(out).toContain("| briefWrites | 1/1 | 1 | low |");
    expect(out).not.toContain(home);
    expect(run(["--home", home, "--format", "yaml"]).code).toBe(2);
  });
});
