// Splits the sessions of one agent by whether a reference that a skill says MUST be loaded was loaded, and sums a few
// outcome counters per group. Counts only: no path, command or text of a session leaves this module.
export const CORRELATED_REFERENCES = [
  "harnix-plan:ready-review",
  "harnix-plan:pre-ready-risk",
  "harnix-plan:delegation",
  "harnix-implement:brownfield",
  "harnix-verify:evidence",
];

const emptyGroup = () => ({ sessions: 0, failures: 0, replanSaves: 0, finishes: 0, repeatedReads: 0 });

export function newCorrelation() {
  return Object.fromEntries(
    CORRELATED_REFERENCES.map((name) => [name, { loaded: emptyGroup(), notLoaded: emptyGroup() }]),
  );
}

const MIN_GROUP_SESSIONS = 5;
const sameGroup = (left, right) => Object.keys(left).every((key) => left[key] === right[key]);

/**
 * Adds a `warnings` array to every reference. It is a closed list of labels, never text of a session: a group with fewer
 * than 5 sessions is too small to read, and a loaded group that equals the loaded group of another reference (same five
 * counters, so very likely the same sessions) does not say which of the two references matters. The split is a
 * correlation: the sessions that load a reference are often the longer, harder ones.
 */
export function withWarnings(correlation) {
  const names = Object.keys(correlation);
  for (const name of names) {
    const { loaded, notLoaded } = correlation[name];
    const warnings = [];
    if (loaded.sessions < MIN_GROUP_SESSIONS) warnings.push("loaded-group-under-5-sessions");
    if (notLoaded.sessions < MIN_GROUP_SESSIONS) warnings.push("not-loaded-group-under-5-sessions");
    for (const other of names)
      if (other !== name && loaded.sessions > 0 && sameGroup(loaded, correlation[other].loaded))
        warnings.push(`loaded-identical-to:${other}`);
    correlation[name].warnings = warnings;
  }
  return correlation;
}

const count = (value) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

/** Adds the counters of one Harnix session (`measureSession`) to `correlation`. */
export function addSession(correlation, counters) {
  for (const name of CORRELATED_REFERENCES) {
    const group = count(counters.referenceLoads?.[name]) > 0 ? "loaded" : "notLoaded";
    const total = correlation[name][group];
    total.sessions += 1;
    total.failures += count(counters.harnixFailures);
    total.replanSaves += count(counters.replanSaves);
    total.finishes += count(counters.sessionsFinished);
    total.repeatedReads += count(counters.repeatedReads);
  }
  return correlation;
}
