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
      // The same lines of one file read again; another range of the file is paging, and a subagent has its own context.
      const key = `${event.child === true ? "child" : "main"}|${event.path}|${event.range ?? ""}`;
      if (seen.has(key)) counters.repeatedReads += 1;
      seen.add(key);
    }
  }
  return counters;
}
