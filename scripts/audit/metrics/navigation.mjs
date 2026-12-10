// Code navigation: `harnix repo-map` against recursive text searches, the shape of those searches, whole reads of source
// files, files read more than once and the Harnix hook reminders seen. Counts only.
// `shape` is `scripts/audit/search-shape.mjs`, passed in because a metric imports nothing from its parent directory.

const REPO_MAP = /\bharnix\s+repo-map\b/u;
const SOURCE_FILE = /\.(?:ts|tsx|js|jsx|mjs|cjs|cs|py|go|rs|java|kt|php|rb|vue|swift|dart)$/u;

export function navigation(events, shape) {
  const { SEARCH, SHAPES, shapeOfCommand } = shape;
  const counters = {
    repoMapCalls: 0,
    searchCalls: 0,
    searchShapes: Object.fromEntries(SHAPES.map((shape) => [shape, 0])),
    reads: 0,
    sourceReads: 0,
    wholeSourceReads: 0,
    repeatedReads: 0,
    hookReminders: {},
  };
  const seen = new Set();
  for (const event of events) {
    if (event.kind === "command") {
      if (REPO_MAP.test(event.command)) counters.repoMapCalls += 1;
      else if (SEARCH.test(event.command)) {
        counters.searchCalls += 1;
        counters.searchShapes[shapeOfCommand(event.command) ?? "text"] += 1;
      }
    } else if (event.kind === "search") {
      counters.searchCalls += 1;
    } else if (event.kind === "searchShape" && SHAPES.includes(event.shape)) {
      counters.searchShapes[event.shape] += 1;
    } else if (event.kind === "hook") {
      counters.hookReminders[event.event] = (counters.hookReminders[event.event] ?? 0) + 1;
    } else if (event.kind === "read") {
      counters.reads += 1;
      if (SOURCE_FILE.test(event.path)) {
        counters.sourceReads += 1;
        if (event.range === undefined) counters.wholeSourceReads += 1;
      }
      // The same lines of one file read again; another range of the file is paging, and a subagent has its own context.
      const key = `${event.child === true ? "child" : "main"}|${event.path}|${event.range ?? ""}`;
      if (seen.has(key)) counters.repeatedReads += 1;
      seen.add(key);
    }
  }
  return counters;
}
