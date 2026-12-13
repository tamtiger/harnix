// Skill and reference loading: what was loaded, whether a load was cut by a pipe, and whether a reference that a skill
// says MUST be loaded was loaded before the moment that triggers it. Only names the catalog knows are counted by name.
import { isProductFile } from "./compliance.mjs";

const SKILL_COMMAND = /harnix\s+skill\s+(harnix-[a-z-]+)([^|&;\n]*)/u;
const REFERENCE_FLAG = /--reference\s+([a-z-]+)/u;
/** The commands that cut a skill load when piped into; the hook (`PIPE_CUTTERS` in src/commands/pretool-hint.ts) lists the same. */
export const SKILL_CUTTERS = ["head", "tail", "sed", "select-object", "more"];
const CUT_AFTER_SKILL = new RegExp(`harnix\\s+skill\\s+[^|\\n]*\\|\\s*(?:${SKILL_CUTTERS.join("|")})\\b`, "iu");
const SKILL_END_MARKER = "-- end of skill --";
const READY_REVIEWED = (command) =>
  /--transition\s+ready\/ready\b/u.test(command) && /--reviewed\b/u.test(command) && !/--dry-run\b/u.test(command);

const SKILL_FILE = /(?:^|\/)skills\/(harnix-[a-z-]+)\/SKILL\.md$/u;

/** A skill loaded by `harnix skill <name> ...` or by reading its `SKILL.md`; undefined for any other event. */
function skillLoadOf(event) {
  if (event.kind === "command") {
    const loaded = SKILL_COMMAND.exec(event.command);
    return loaded === null ? undefined : { skill: loaded[1], rest: loaded[2] };
  }
  const file = event.kind === "read" ? SKILL_FILE.exec(event.path) : null;
  return file === null || file === undefined ? undefined : { skill: file[1], rest: "" };
}

/** One entry per reference a skill says MUST be loaded when `at` happens. */
const TRIGGERS = [
  {
    id: "ready-review",
    reference: "harnix-plan:ready-review",
    at: (event) => event.kind === "command" && READY_REVIEWED(event.command),
  },
  {
    id: "pre-ready-risk",
    reference: "harnix-plan:pre-ready-risk",
    at: (event) => event.kind === "command" && READY_REVIEWED(event.command),
  },
  {
    id: "brownfield",
    reference: "harnix-implement:brownfield",
    at: (event) => event.kind === "edit" && isProductFile(event.path),
  },
  {
    id: "evidence",
    reference: "harnix-verify:evidence",
    at: (event) => event.kind === "command" && /harnix\s+workflow\b[^|\n]*--evidence\b/u.test(event.command),
  },
];

/** The result of a pipe-cut skill load: cut only when it lacks the end-of-skill line. True when the event was one. */
function judgeCutResult(event, pendingCuts, counters) {
  if (event.kind !== "result" || event.callId === undefined || !pendingCuts.delete(event.callId)) return false;
  // An error result says nothing about the cut, so it is not judged.
  if (!event.failed && !event.text.includes(SKILL_END_MARKER)) counters.truncatedLoads += 1;
  return true;
}

/** A skill load piped into a cutter waits for its result; without a call id there is no result to judge. */
function noteCutPipe(event, pendingCuts, counters) {
  if (event.kind !== "command" || !CUT_AFTER_SKILL.test(event.command)) return;
  if (event.callId === undefined) counters.cutPipeLoads += 1;
  else pendingCuts.add(event.callId);
}

/** `catalog` is `scripts/audit/catalog.mjs`, passed in because a metric imports nothing from its parent directory. */
export function skills(events, { SKILLS }) {
  const counters = {
    skillLoads: {},
    referenceLoads: {},
    truncatedLoads: 0,
    cutPipeLoads: 0,
    editedBeforeAnySkill: 0,
    triggers: {},
  };
  // A pipe-cut load waits for its result: the load counts as cut only when the result lacks the end-of-skill line.
  const pendingCuts = new Set();
  const loadedAt = new Map();
  const firstTrigger = new Map();
  let firstSkill = -1;
  let firstEdit = -1;
  events.forEach((event, at) => {
    if (judgeCutResult(event, pendingCuts, counters)) return;
    if (event.kind === "edit" && firstEdit < 0 && isProductFile(event.path)) firstEdit = at;
    for (const trigger of TRIGGERS)
      if (!firstTrigger.has(trigger.id) && trigger.at(event)) firstTrigger.set(trigger.id, at);
    // The steering document the agent loaded by itself counts as context, though it names no skill.
    if (event.kind === "steering" && firstSkill < 0) firstSkill = at;
    const loaded = skillLoadOf(event);
    if (loaded === undefined || SKILLS[loaded.skill] === undefined) return;
    if (firstSkill < 0) firstSkill = at;
    const topic = REFERENCE_FLAG.exec(loaded.rest);
    if (topic === null) counters.skillLoads[loaded.skill] = (counters.skillLoads[loaded.skill] ?? 0) + 1;
    else if (SKILLS[loaded.skill].includes(topic[1])) {
      const name = `${loaded.skill}:${topic[1]}`;
      counters.referenceLoads[name] = (counters.referenceLoads[name] ?? 0) + 1;
      if (!loadedAt.has(name)) loadedAt.set(name, at);
    }
    noteCutPipe(event, pendingCuts, counters);
  });
  // A pipe whose result never arrived cannot be judged: it counts only as a seen pipe.
  counters.cutPipeLoads += pendingCuts.size;
  if (firstEdit >= 0 && (firstSkill < 0 || firstEdit < firstSkill)) counters.editedBeforeAnySkill = 1;
  for (const trigger of TRIGGERS) {
    if (!firstTrigger.has(trigger.id)) continue;
    const before = loadedAt.has(trigger.reference) && loadedAt.get(trigger.reference) < firstTrigger.get(trigger.id);
    counters.triggers[trigger.id] = { triggered: 1, loadedBefore: before ? 1 : 0 };
  }
  return counters;
}
