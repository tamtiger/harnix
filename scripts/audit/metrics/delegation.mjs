// Delegation and epic sizing: whether subagent prompts name repo-map, whether child sessions use it, how much the main
// model reads itself, whether the delegation reference was loaded, and how many members one --init-epic created.
// Counts only; a subagent prompt never leaves the adapter.
const REPO_MAP = /\bharnix\s+repo-map\b/u;
const SEARCH = /(?:^|[\s;|&(])(?:grep\s+(?:-[A-Za-z]*[rR][A-Za-z]*|--recursive)|rg|Select-String|git\s+grep)(?:\s|$)/u;
const DELEGATION_REF = /harnix\s+skill\s+harnix-[a-z-]+\b[^|&;\n]*--reference\s+delegation(?![\w-])/u;
const INIT_EPIC = /harnix\s+workflow\b[^|\n]*--init-epic\b/u;
const MEMBER = /--member\b/gu;

export function delegation(events) {
  const counters = {
    subagentPrompts: 0,
    subagentPromptsWithRepoMap: 0,
    childRepoMapCalls: 0,
    childSearchCalls: 0,
    mainBulkReads: 0,
    delegationRefLoaded: 0,
    initEpicCommands: 0,
    initEpicMembers: 0,
  };
  for (const event of events) {
    if (event.kind === "subagent") {
      counters.subagentPrompts += 1;
      if (event.promptHasRepoMap === true) counters.subagentPromptsWithRepoMap += 1;
      continue;
    }
    if (event.kind === "read") {
      if (event.child !== true) counters.mainBulkReads += 1;
      continue;
    }
    const repoMap = event.kind === "command" && REPO_MAP.test(event.command);
    const search = event.kind === "search" || (event.kind === "command" && SEARCH.test(event.command));
    if (event.child === true && repoMap) counters.childRepoMapCalls += 1;
    else if (event.child === true && search) counters.childSearchCalls += 1;
    if (event.kind !== "command") continue;
    if (DELEGATION_REF.test(event.command)) counters.delegationRefLoaded += 1;
    if (INIT_EPIC.test(event.command)) {
      counters.initEpicCommands += 1;
      counters.initEpicMembers += (event.command.match(MEMBER) ?? []).length;
    }
  }
  return counters;
}
