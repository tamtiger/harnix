import type { Evidence, TaskRecord } from "src/core/tasks/task.js";
import { redactText } from "src/core/tools/redact.js";
import { foldText } from "src/core/workflow/technique-triggers.js";

export const MAX_ITEM_CHARACTERS = 400;

/** A risk that starts this way is work someone still has to do; everything else is only a worry. */
const OWED_PREFIX = /^\s*(?:còn nợ|owed)\s*:/iu;

/** Wording of old risks that may be unfinished work. Patterns run on folded text (lower case, no accents). */
const MAYBE_OWED: readonly RegExp[] = [
  /\bchua (?:duoc )?(?:kiem|chay|thu|do|xac minh|ro|co|sua|lam|hoan)/u,
  /\b(?:can chay|con thieu|de lai|hoan lai|chay lai)\b/u,
  /\bchi (?:duoc )?(?:kiem|test)/u,
  /\bnot (?:yet )?(?:run|tested|verified)\b|\bdeferred\b/u,
];
/** A tripwire says when to worry later; it is not something left undone. */
const TRIPWIRE = /\b(?:tripwire|dau hieu|stop condition)\b/u;

const REDUCED_MODE = /^\s*mode:\s*(partial|code-only)\b/iu;

export type RiskKind = "owed" | "maybeOwed" | "other";

export function classifyRisk(text: string): RiskKind {
  if (OWED_PREFIX.test(text.normalize("NFC"))) return "owed";
  const folded = foldText(text);
  return !TRIPWIRE.test(folded) && MAYBE_OWED.some((pattern) => pattern.test(folded)) ? "maybeOwed" : "other";
}

export interface LeftoverItem {
  /** `<task-id>/<risk-id or check-id>`: what `--done` and `--reopen` take. */
  ref: string;
  /** Untrusted project text: secrets and machine paths masked, cut to a fixed length. */
  text: string;
  /** When the task that recorded it was completed. */
  date: string;
}

export interface UnprovenItem extends LeftoverItem {
  reason: "skipped" | "partial" | "code-only";
}

export interface OpenTaskItem {
  id: string;
  title: string;
  status: TaskRecord["status"];
  updatedAt: string;
}

export interface TaskLeftovers {
  open?: OpenTaskItem;
  owed: LeftoverItem[];
  maybeOwed: LeftoverItem[];
  unproven: UnprovenItem[];
  otherRisks: number;
}

export function presentText(text: string): string {
  const characters = Array.from(redactText(text).text.replace(/\s+/gu, " ").trim());
  return characters.length <= MAX_ITEM_CHARACTERS
    ? characters.join("")
    : `${characters.slice(0, MAX_ITEM_CHARACTERS - 1).join("")}…`;
}

export const completedAt = (task: TaskRecord): string => task.completedAt ?? task.updatedAt;

/** Required checks whose latest evidence is weaker than a real pass. Notes the workflow writes itself name no check. */
function unprovenChecks(task: TaskRecord): UnprovenItem[] {
  return task.validationPlan.flatMap((check) => {
    const latest = (task.evidence as readonly Evidence[]).filter((evidence) => evidence.checkId === check.id).at(-1);
    if (!check.required || latest === undefined) return [];
    const mode = REDUCED_MODE.exec(latest.summary)?.[1]?.toLowerCase() as "partial" | "code-only" | undefined;
    const reason = latest.result === "skipped" ? "skipped" : mode;
    if (reason === undefined) return [];
    const text = presentText(`${check.description}: ${latest.summary}`);
    return [{ ref: `${task.id}/${check.id}`, text, date: completedAt(task), reason }];
  });
}

/** What one task leaves behind. A cancelled task leaves nothing: its risks went with it. */
export function taskLeftovers(task: TaskRecord): TaskLeftovers {
  const result: TaskLeftovers = { owed: [], maybeOwed: [], unproven: [], otherRisks: 0 };
  if (task.status === "cancelled") return result;
  if (task.status !== "completed") {
    result.open = { id: task.id, title: presentText(task.title), status: task.status, updatedAt: task.updatedAt };
    return result;
  }
  for (const risk of task.schemaVersion === 1 ? [] : (task.residualRisks ?? [])) {
    const kind = classifyRisk(risk.text);
    if (kind === "other") result.otherRisks += 1;
    else result[kind].push({ ref: `${task.id}/${risk.id}`, text: presentText(risk.text), date: completedAt(task) });
  }
  result.unproven = unprovenChecks(task);
  return result;
}
