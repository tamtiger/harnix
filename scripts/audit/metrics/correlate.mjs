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
