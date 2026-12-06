// Code navigation: `harnix repo-map` against recursive text searches, and files read more than once. Counts only.
const REPO_MAP = /\bharnix\s+repo-map\b/u;
const SEARCH = /(?:^|[\s;|&(])(?:grep\s+(?:-[A-Za-z]*[rR][A-Za-z]*|--recursive)|rg|Select-String|git\s+grep)(?:\s|$)/u;

export function navigation(events) {
  const counters = { repoMapCalls: 0, searchCalls: 0, reads: 0, repeatedReads: 0 };
  const seen = new Set();
  for (const event of events) {
    if (event.kind === "command") {
      if (REPO_MAP.test(event.command)) counters.repoMapCalls += 1;
      else if (SEARCH.test(event.command)) counters.searchCalls += 1;
    } else if (event.kind === "search") {
      counters.searchCalls += 1;
    } else if (event.kind === "read") {
      counters.reads += 1;
      if (seen.has(event.path)) counters.repeatedReads += 1;
      seen.add(event.path);
    }
  }
  return counters;
}
