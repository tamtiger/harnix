// How a session used the `harnix` command line: write style, failures by kind, stale instructions. Counts only.
// The catalog (`scripts/audit/catalog.mjs`) is passed in because a metric imports nothing from its parent directory.

const HARNIX_CALL = /\bharnix\s+[a-z]/u;
const WORKFLOW_CALL = /\bharnix\s+workflow\b/u;
const NOT_A_WRITE = /--(?:preflight|schema|snapshot|inspect|explain)\b/u;
const SKILL_CALL = /harnix\s+skill\s+(harnix-[a-z-]+)([^|&;\n]*)/u;
const REFERENCE_FLAG = /--reference\s+([a-z-]+)/u;

/** The closed list of failure kinds: a message is mapped to one of these and is never kept. */
const ERROR_KINDS = [
  ["lock-timeout", /timed out waiting for harnix lock/iu],
  ["plan-checklist", /plan\.md checklist|no unchecked/iu],
  ["check-command", /command differs|unsafe for cmd\.exe/iu],
  ["criterion-coverage", /criterion coverage|criteria without|no required .{0,20}check|no fresh passing evidence/iu],
  ["check-inputs", /verification input|inputs for check|input pattern/iu],
  ["ready-gate", /workflow ready|cannot enter|suite check command|placeholder/iu],
  ["contract-revision", /contractRevision|cannot remove, reorder|retire|replan/iu],
  [
    "init-arguments",
    /--slug|--with-check has \d+ problems|no project test command|does not accept operands|bounded json|--init requires|--prd-file and --plan-file require|conflicts with epic/iu,
  ],
  [
    "flag-combination",
    /cannot be combined|is not supported for|only together|combines only with|requires --|requires repo-map|requires exactly one of|requires at most one of|unknown option|không thuộc|works with|is required|takes an id|requires an executable/iu,
  ],
  [
    "task-state",
    /illegal task transition|task requires|tasks require|no focused required check|valid identifier|requires an initialized|path is unsafe/iu,
  ],
  ["not-found", /not found|not declared|no such|unknown (?:task|epic|check|id|reference)/iu],
  ["validation", /validation/iu],
  ["workflow-other", /\bworkflow [a-z]/iu],
  ["timeout", /timed out/iu],
  ["shell", /^exit code \d|fatal error|invoke-expression|is not recognized|command not found|parse ?error/imu],
];

export function classifyError(text) {
  for (const [kind, pattern] of ERROR_KINDS) if (pattern.test(text)) return kind;
  return "other";
}

const CLI_REFUSAL = /"ok"\s*:\s*false/u;

/**
 * The kind counted for a failed result. A result the shell reported as failed but whose text holds no `"ok":false` is
 * the output of a chained tool (pytest, a build, the JSON of a successful save), not a refusal by harnix, so it gets its
 * own kind instead of inflating `other`; a refusal that no pattern names is `cli-other`.
 */
export function failureKind(text) {
  const kind = classifyError(text);
  if (kind !== "other") return kind;
  return CLI_REFUSAL.test(text) ? "cli-other" : text.trim() === "" ? "other" : "chained-tool";
}

/** harnix refuses with `ok:false` then `error`; `ok:false` then anything else is a tool reporting what it found. */
const REFUSAL_ENVELOPE = /"ok"\s*:\s*false\s*,\s*"error"/u;

const failed = (result) => REFUSAL_ENVELOPE.test(result.text) || (result.failed && !CLI_REFUSAL.test(result.text));

function staleOf(command, { SKILLS, REMOVED_COMMANDS }) {
  const counts = { staleCommands: 0, unknownSkills: 0, unknownReferences: 0 };
  const words = command.split(/\s+/u);
  if (words.some((word, at) => words[at - 1] === "harnix" && REMOVED_COMMANDS.includes(word)))
    counts.staleCommands += 1;
  else if (words.some((word) => REMOVED_COMMANDS.includes(word) && word.startsWith("--"))) counts.staleCommands += 1;
  const skill = SKILL_CALL.exec(command);
  if (skill === null) return counts;
  const topics = SKILLS[skill[1]];
  if (topics === undefined) counts.unknownSkills += 1;
  else {
    const reference = REFERENCE_FLAG.exec(skill[2]);
    if (reference !== null && !topics.includes(reference[1])) counts.unknownReferences += 1;
  }
  return counts;
}

const COMMAND_WORD = /\bharnix\s+([a-z][a-z-]*)/gu;
const TOOL_NAME = /\bharnix\s+tool\s+([a-z][a-z0-9-]*)/gu;

/** A flag counts by its whole name: `--init` is not found inside `--init-epic`. */
const flagPattern = (flag) => new RegExp(`(?<![\\w-])${flag}(?![\\w-])`, "u");

/** Adds one call to the use counts; a name outside the catalog is never kept, not even as a key. */
function countUse(use, command, lists) {
  for (const match of command.matchAll(COMMAND_WORD))
    if (lists.commands.has(match[1])) use.commands[match[1]] = (use.commands[match[1]] ?? 0) + 1;
  for (const match of command.matchAll(TOOL_NAME))
    if (lists.tools.has(match[1])) use.tools[match[1]] = (use.tools[match[1]] ?? 0) + 1;
  if (WORKFLOW_CALL.test(command))
    for (const [flag, pattern] of lists.flags) if (pattern.test(command)) use.flags[flag] = (use.flags[flag] ?? 0) + 1;
}

export function cli(events, catalog) {
  const lists = {
    commands: new Set(catalog.COMMANDS ?? []),
    tools: new Set(catalog.TOOLS ?? []),
    flags: (catalog.WORKFLOW_FLAGS ?? []).map((flag) => [flag, flagPattern(flag)]),
  };
  const counters = {
    use: { commands: {}, flags: {}, tools: {} },
    harnixCalls: 0,
    harnixResults: 0,
    harnixFailures: 0,
    errorKinds: {},
    workflowWrites: 0,
    briefWrites: 0,
    inspectCalls: 0,
    staleCommands: 0,
    unknownSkills: 0,
    unknownReferences: 0,
  };
  const calls = new Map();
  for (const event of events) {
    if (event.kind === "command" && HARNIX_CALL.test(event.command)) {
      counters.harnixCalls += 1;
      countUse(counters.use, event.command, lists);
      if (event.callId !== undefined) calls.set(event.callId, event.command);
      const stale = staleOf(event.command, catalog);
      for (const key of Object.keys(stale)) counters[key] += stale[key];
      if (WORKFLOW_CALL.test(event.command)) {
        if (/--(?:inspect|full)\b/u.test(event.command)) counters.inspectCalls += 1;
        if (!NOT_A_WRITE.test(event.command)) {
          counters.workflowWrites += 1;
          if (/--brief\b/u.test(event.command)) counters.briefWrites += 1;
        }
      }
    } else if (event.kind === "result" && event.callId !== undefined && calls.has(event.callId)) {
      counters.harnixResults += 1;
      calls.delete(event.callId);
      if (failed(event)) {
        counters.harnixFailures += 1;
        const kind = failureKind(event.text);
        counters.errorKinds[kind] = (counters.errorKinds[kind] ?? 0) + 1;
      }
    }
  }
  return counters;
}
