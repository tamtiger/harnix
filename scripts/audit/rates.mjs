// Turns summed counters into rates. Every rate carries its numerator, its denominator and how far to trust it.

/** `high` from 30 observations, `medium` from 10, `low` below. */
export const confidenceOf = (denominator) => (denominator >= 30 ? "high" : denominator >= 10 ? "medium" : "low");

const WILSON_Z = 1.96;
/** An interval wider than this says the rate cannot be told from its neighbours at this sample size. */
const NOISE_WIDTH = 0.3;
const round3 = (value) => Math.round(value * 1000) / 1000;

/**
 * Wilson 95% score interval of n out of d; null for an empty sample or when n is larger than d (a per-session count such
 * as `replanSavesPerFinish`, not a proportion, so a proportion interval would be false). Pure and bounded to 0..1.
 */
export function wilsonInterval(n, d) {
  if (d <= 0 || n > d) return null;
  const p = n / d;
  const z2 = WILSON_Z * WILSON_Z;
  const centre = (p + z2 / (2 * d)) / (1 + z2 / d);
  const half = (WILSON_Z * Math.sqrt((p * (1 - p)) / d + z2 / (4 * d * d))) / (1 + z2 / d);
  return { low: round3(Math.max(0, centre - half)), high: round3(Math.min(1, centre + half)) };
}

function rate(n, d, forceLow = false) {
  const ci = wilsonInterval(n, d);
  return {
    n,
    d,
    rate: d === 0 ? null : round3(n / d),
    confidence: forceLow ? "low" : confidenceOf(d),
    ci,
    withinNoise: ci !== null && ci.high - ci.low > NOISE_WIDTH,
  };
}

const sum = (map = {}) => Object.values(map).reduce((total, value) => total + value, 0);
const at = (counters, key) => counters[key] ?? 0;

/** Compliance: what a session did around its first product edit and its finish. */
function processRates(c) {
  return {
    preflightBeforeEdit: rate(at(c, "editingWithPreflight"), at(c, "sessionsEditing")),
    taskForEdit: rate(at(c, "editingWithTask"), at(c, "sessionsEditing")),
    reviewBeforeFinish: rate(at(c, "finishedWithReview"), at(c, "sessionsFinished")),
    editedBeforeAnySkill: rate(at(c, "editedBeforeAnySkill"), at(c, "sessionsEditing")),
    replanSavesPerFinish: rate(at(c, "replanSaves"), at(c, "sessionsFinished")),
  };
}

/** Command-line use. A rate read from results is `low` when fewer than half the `harnix` calls had a readable result. */
function cliRates(c) {
  const calls = at(c, "harnixCalls");
  const readable = calls > 0 && at(c, "harnixResults") * 2 >= calls;
  return {
    briefWrites: rate(at(c, "briefWrites"), at(c, "workflowWrites")),
    inspectShare: rate(at(c, "inspectCalls"), calls),
    resultCoverage: rate(at(c, "harnixResults"), calls),
    failures: rate(at(c, "harnixFailures"), at(c, "harnixResults"), !readable),
  };
}

/** Navigation, skills and advisory; the read and advisory rates are heuristics and always `low`. */
function habitRates(c) {
  const loads = sum(c.skillLoads) + sum(c.referenceLoads);
  const shapes = c.searchShapes ?? {};
  const triggers = {};
  for (const [id, value] of Object.entries(c.triggers ?? {})) triggers[id] = rate(value.loadedBefore, value.triggered);
  return {
    repoMapShare: rate(at(c, "repoMapCalls"), at(c, "repoMapCalls") + at(c, "searchCalls")),
    // Searches `repo-map --refs` answers (one or several identifiers) among the searches whose shape is known.
    symbolSearchShare: rate(at(shapes, "symbol") + at(shapes, "multiSymbol"), sum(shapes)),
    wholeSourceReadShare: rate(at(c, "wholeSourceReads"), at(c, "sourceReads"), true),
    repeatedReads: rate(at(c, "repeatedReads"), at(c, "reads"), true),
    truncatedLoads: rate(at(c, "truncatedLoads"), loads),
    advisoryFollowed: rate(at(c, "advisoryFollowed"), at(c, "advisorySeen"), true),
    subagentPromptHasRepoMap: rate(at(c, "subagentPromptsWithRepoMap"), at(c, "subagentPrompts"), true),
    childRepoMapShare: rate(at(c, "childRepoMapCalls"), at(c, "childRepoMapCalls") + at(c, "childSearchCalls")),
    epicMembersPerCommand: rate(at(c, "initEpicMembers"), at(c, "initEpicCommands")),
    triggers,
  };
}

export const ratesOf = (counters) => ({ ...processRates(counters), ...cliRates(counters), ...habitRates(counters) });
