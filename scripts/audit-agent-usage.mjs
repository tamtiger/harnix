#!/usr/bin/env node
// Reads local agent transcripts and reports how agents used Harnix. Read-only, no network, no telemetry.
// Usage: node scripts/audit-agent-usage.mjs [--agent claude|antigravity|kiro|codex ...] [--limit N] [--home <dir>]
//        [--repeats] [--correlate] [--repo-only] [--since YYYY-MM-DD] [--compare <earlier-report.json>] [--format json|markdown]
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { AGENTS, UNSUPPORTED } from "./audit/agents.mjs";
import { renderMarkdown } from "./audit/report.mjs";
import { auditHome } from "./audit/run.mjs";

export { AGENTS, UNSUPPORTED, auditHome };

function values(argv, name) {
  const found = [];
  for (let at = 0; at < argv.length; at += 1)
    if (argv[at] === name && argv[at + 1] !== undefined) found.push(argv[at + 1]);
  return found;
}

const fail = (message) => {
  process.stderr.write(`audit-agent-usage: ${message}\n`);
  return 2;
};

function readOptions(argv) {
  const agents = values(argv, "--agent");
  const unknown = agents.filter((name) => !Object.hasOwn(AGENTS, name));
  if (unknown.length > 0)
    return { error: `unknown agent ${unknown.join(", ")}; choose from ${Object.keys(AGENTS).join(", ")}` };
  const format = values(argv, "--format")[0] ?? "json";
  if (format !== "json" && format !== "markdown") return { error: "--format must be json or markdown" };
  const sinceText = values(argv, "--since")[0];
  const since =
    sinceText === undefined ? 0 : /^\d{4}-\d{2}-\d{2}$/u.test(sinceText) ? Date.parse(sinceText) : Number.NaN;
  if (Number.isNaN(since)) return { error: "--since must be a date such as 2026-11-01" };
  let previous;
  const compare = values(argv, "--compare")[0];
  if (compare !== undefined) {
    try {
      previous = JSON.parse(readFileSync(resolve(compare), "utf8"));
    } catch {
      return { error: "cannot read the --compare file as a JSON report" };
    }
  }
  const limit = Number(values(argv, "--limit")[0] ?? "20");
  return {
    format,
    audit: {
      ...(agents.length > 0 ? { agents } : {}),
      limit: Number.isInteger(limit) && limit > 0 ? limit : 20,
      repoOnly: argv.includes("--repo-only"),
      repeats: argv.includes("--repeats"),
      correlate: argv.includes("--correlate"),
      since,
      previous,
    },
  };
}

export function main(argv = process.argv.slice(2), write = (text) => process.stdout.write(text)) {
  const options = readOptions(argv);
  if (options.error !== undefined) return fail(options.error);
  const explicitHome = values(argv, "--home")[0];
  const report = auditHome(
    resolve(explicitHome ?? homedir()),
    options.audit,
    explicitHome === undefined ? process.env : {},
  );
  write(options.format === "markdown" ? renderMarkdown(report) : `${JSON.stringify(report)}\n`);
  return 0;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
