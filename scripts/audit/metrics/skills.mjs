// Skill and reference loading: what was loaded, whether a load was cut by a pipe, and whether a reference that a skill
// says MUST be loaded was loaded before the moment that triggers it. Only names the catalog knows are counted by name.
import { isProductFile } from "./compliance.mjs";

const SKILL_COMMAND = /harnix\s+skill\s+(harnix-[a-z-]+)([^|&;\n]*)/u;
const REFERENCE_FLAG = /--reference\s+([a-z-]+)/u;
const CUT_AFTER_SKILL = /harnix\s+skill\s+[^|\n]*\|\s*(?:head|tail|Select-Object|more)\b/u;
const READY_REVIEWED = (command) =>
  /--transition\s+ready\/ready\b/u.test(command) && /--reviewed\b/u.test(command) && !/--dry-run\b/u.test(command);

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

/** `catalog` is `scripts/audit/catalog.mjs`, passed in because a metric imports nothing from its parent directory. */
export function skills(events, { SKILLS }) {
  const counters = { skillLoads: {}, referenceLoads: {}, truncatedLoads: 0, editedBeforeAnySkill: 0, triggers: {} };
  const loadedAt = new Map();
  const firstTrigger = new Map();
  let firstSkill = -1;
  let firstEdit = -1;
  events.forEach((event, at) => {
    if (event.kind === "edit" && firstEdit < 0 && isProductFile(event.path)) firstEdit = at;
    for (const trigger of TRIGGERS)
      if (!firstTrigger.has(trigger.id) && trigger.at(event)) firstTrigger.set(trigger.id, at);
    if (event.kind !== "command") return;
    const loaded = SKILL_COMMAND.exec(event.command);
    if (loaded === null || SKILLS[loaded[1]] === undefined) return;
    if (firstSkill < 0) firstSkill = at;
    const topic = REFERENCE_FLAG.exec(loaded[2]);
    if (topic === null) counters.skillLoads[loaded[1]] = (counters.skillLoads[loaded[1]] ?? 0) + 1;
    else if (SKILLS[loaded[1]].includes(topic[1])) {
      const name = `${loaded[1]}:${topic[1]}`;
      counters.referenceLoads[name] = (counters.referenceLoads[name] ?? 0) + 1;
      if (!loadedAt.has(name)) loadedAt.set(name, at);
    }
    if (CUT_AFTER_SKILL.test(event.command)) counters.truncatedLoads += 1;
  });
  if (firstEdit >= 0 && (firstSkill < 0 || firstEdit < firstSkill)) counters.editedBeforeAnySkill = 1;
  for (const trigger of TRIGGERS) {
    if (!firstTrigger.has(trigger.id)) continue;
    const before = loadedAt.has(trigger.reference) && loadedAt.get(trigger.reference) < firstTrigger.get(trigger.id);
    counters.triggers[trigger.id] = { triggered: 1, loadedBefore: before ? 1 : 0 };
  }
  return counters;
}
