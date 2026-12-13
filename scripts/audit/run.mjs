import { existsSync, readFileSync, statSync } from "node:fs";

import { AGENTS, UNSUPPORTED, UNVERIFIED } from "./agents.mjs";
import * as catalog from "./catalog.mjs";
import { isHarnixRepo, measureSession, mergeCounters } from "./metrics.mjs";
import { addSession, newCorrelation, withWarnings } from "./metrics/correlate.mjs";
import { sessionShapes, tallyShapes, topRepeats } from "./metrics/repeats.mjs";
import { confidenceOf, ratesOf } from "./rates.mjs";
import { compareRates } from "./report.mjs";
import { buildUse } from "./use.mjs";

export const SCHEMA_VERSION = 1;
const MAX_FILES_PER_AGENT = 2000;
const MAX_BYTES_PER_FILE = 64 * 1024 * 1024;

function newestSessions(agent, root, since) {
  return agent
    .find(root)
    .slice(0, MAX_FILES_PER_AGENT)
    .flatMap((path) => {
      try {
        const stat = statSync(path);
        // A SQLite store is read lazily and can exceed the text cap; the mtime still bounds it.
        const tooBig = agent.binary !== true && stat.size > MAX_BYTES_PER_FILE;
        return tooBig || stat.mtimeMs < since ? [] : [{ path, modified: stat.mtimeMs }];
      } catch {
        return [];
      }
    })
    .sort((left, right) => right.modified - left.modified);
}

/**
 * Every metric is summed over Harnix sessions only (a session in a repository without `.harnix/config.yaml` is skipped
 * and counted). `limit` counts examined sessions, or only Harnix sessions with `repoOnly`.
 */
function emptyReport() {
  return {
    sessions: 0,
    harnixSessions: 0,
    sampleSize: 0,
    confidence: "low",
    skippedNotHarnix: 0,
    unparsedLines: 0,
    skillLoads: {},
    referenceLoads: {},
    truncatedLoads: 0,
    sessionsEditingWithoutPreflight: 0,
    sessionsWithoutAnySkill: 0,
    counters: {},
    rates: {},
    use: buildUse({}, catalog),
  };
}

function auditAgent(agent, root, options) {
  const report = emptyReport();
  const repeatTally = new Map();
  const correlation = newCorrelation();
  if (agent.unavailable?.() !== undefined) return report;
  if (existsSync(root)) {
    const total = {};
    for (const file of newestSessions(agent, root, options.since)) {
      if ((options.repoOnly ? report.harnixSessions : report.sessions) >= options.limit) break;
      const parsed =
        agent.parseFile !== undefined
          ? agent.parseFile(file.path, options.since)
          : agent.parse(readFileSync(file.path, "utf8"));
      if (!isHarnixRepo(parsed.workdirs, parsed.events)) {
        report.skippedNotHarnix += 1;
        if (!options.repoOnly) report.sessions += 1;
        continue;
      }
      const counters = measureSession(parsed.events);
      if (options.repeats) tallyShapes(repeatTally, sessionShapes(parsed.events));
      addSession(correlation, counters);
      report.sessions += 1;
      report.harnixSessions += 1;
      report.unparsedLines += parsed.unparsedLines;
      if (Object.keys(counters.skillLoads).length + Object.keys(counters.referenceLoads).length === 0)
        report.sessionsWithoutAnySkill += 1;
      report.sessionsEditingWithoutPreflight += counters.sessionsEditing - counters.editingWithPreflight;
      mergeCounters(total, counters);
    }
    const { skillLoads = {}, referenceLoads = {}, truncatedLoads = 0, use, ...rest } = total;
    Object.assign(report, { skillLoads, referenceLoads, truncatedLoads, counters: rest });
    report.use = buildUse(use, catalog);
    report.rates = ratesOf(total);
  }
  if (options.repeats) report.repeats = topRepeats(repeatTally);
  if (options.correlate) report.correlate = withWarnings(correlation);
  report.sampleSize = report.harnixSessions;
  report.confidence = confidenceOf(report.sampleSize);
  return report;
}

/**
 * Audits the newest sessions of each agent below `home`. Paths never reach the report. `options`: `agents`, `limit`,
 * `repoOnly`, `since` (a time in ms) and `previous` (an earlier report to compare with).
 */
export function auditHome(home, options = {}, env = {}) {
  const names = options.agents ?? Object.keys(AGENTS);
  const settings = {
    limit: options.limit ?? 20,
    repoOnly: options.repoOnly === true,
    since: options.since ?? 0,
    repeats: options.repeats === true,
    correlate: options.correlate === true,
  };
  const agents = {};
  const unsupported = [...UNSUPPORTED];
  for (const name of names) {
    const agent = AGENTS[name];
    const reason = agent.unavailable?.();
    if (reason !== undefined) unsupported.push({ agent: name, reason });
    agents[name] = auditAgent(agent, agent.root(home, env), settings);
    const earlier = options.previous?.agents?.[name]?.rates;
    if (earlier !== undefined) agents[name].compare = compareRates(agents[name].rates, earlier);
  }
  const unverified = UNVERIFIED.filter((name) => names.includes(name));
  return {
    schemaVersion: SCHEMA_VERSION,
    agents,
    unsupported,
    ...(unverified.length > 0 ? { unverified } : {}),
  };
}
