// Joins the metrics of `scripts/audit/metrics/` into the counters of one session.
import * as catalog from "./catalog.mjs";
import { advisory } from "./metrics/advisory.mjs";
import { classifyError, cli } from "./metrics/cli.mjs";
import { compliance } from "./metrics/compliance.mjs";
import { delegation } from "./metrics/delegation.mjs";
import { navigation } from "./metrics/navigation.mjs";
import * as searchShape from "./search-shape.mjs";
import { isHarnixRepo } from "./metrics/repo.mjs";
import { skills } from "./metrics/skills.mjs";
import { tokens } from "./metrics/tokens.mjs";

export { classifyError, isHarnixRepo };

const MEASURES = [
  compliance,
  (events) => cli(events, catalog),
  (events) => navigation(events, searchShape),
  (events) => skills(events, catalog),
  tokens,
  advisory,
  delegation,
];

/** Adds `source` into `target`: numbers add, maps recurse. */
export function mergeCounters(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (typeof value === "number") target[key] = (target[key] ?? 0) + value;
    else mergeCounters((target[key] ??= {}), value);
  }
  return target;
}

/** All the counters of one session. Counts only, so a total over many sessions is `mergeCounters`. */
export function measureSession(events) {
  const counters = {};
  for (const measure of MEASURES) mergeCounters(counters, measure(events));
  return counters;
}
