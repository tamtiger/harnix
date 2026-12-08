import { appendJournalIdempotent, type JournalEntry } from "src/core/journal/journal.js";
import {
  createLearningCandidate,
  effectiveLearningStatus,
  observationCandidateId,
  type LearningCandidate,
  type LearningStatus,
} from "src/core/journal/learning.js";
import {
  autoBugfixObservation,
  extractObservations,
  isBugfixTask,
  MAX_OBSERVATIONS_PER_TASK,
} from "src/core/journal/learning-notes.js";
import {
  findContradicted,
  findFoldedMatch,
  findSimilarMatch,
  foldObservation,
} from "src/core/journal/learning-similarity.js";
import { readLearningStates, type LearningState } from "src/core/journal/learning-store.js";
import type { TaskRecord } from "src/core/tasks/task.js";
import { compareCodeUnits } from "src/utils/order.js";

const MAX_EVIDENCE_PER_TASK = 4;

export {
  autoBugfixObservation,
  extractObservations,
  isBugfixTask,
  MAX_OBSERVATION_CHARACTERS,
  MAX_OBSERVATIONS_PER_TASK,
  reviewNotes,
} from "src/core/journal/learning-notes.js";

/**
 * Called after a task completes. A new observation becomes a `draft` (one source task); the same observation from a
 * later task joins that candidate and it becomes a `candidate` once it meets the existing eligibility threshold.
 * Never writes to `.harnix/spec`: promotion stays a manual, reviewed step.
 */
export async function captureLearningAtFinish(
  journalRoot: string,
  journalPath: string,
  developer: string,
  task: TaskRecord,
  now: string,
): Promise<number> {
  const observations = extractObservations(task);
  if (isBugfixTask(task)) {
    const autoObservation = autoBugfixObservation(task);
    const key = foldObservation(autoObservation);
    if (!observations.some((obs) => foldObservation(obs) === key) && observations.length < MAX_OBSERVATIONS_PER_TASK) {
      observations.push(autoObservation);
    }
  }
  if (observations.length === 0) return 0;
  const states = await readLearningStates(journalRoot);
  const evidenceIds = task.evidence
    .filter((evidence) => evidence.result === "pass" && evidence.checkId !== undefined)
    .map((evidence) => evidence.id)
    .sort(compareCodeUnits)
    .slice(0, MAX_EVIDENCE_PER_TASK);
  let created = 0;
  for (const statement of observations) {
    const contradicted = findContradicted(states, statement);
    if (contradicted !== undefined) {
      const noted = await recordContradiction(journalRoot, journalPath, developer, task.id, contradicted, now);
      if (noted !== undefined) states.set(contradicted.candidate.id, noted);
    }
    const target = captureTarget(states, statement, task.id, Date.parse(now));
    if (target === undefined) continue;
    const { id, previous } = target;
    const sourceTaskIds = [...(previous?.sourceTaskIds ?? []), task.id];
    const mergedEvidence = [...(previous?.evidenceIds ?? []), ...evidenceIds];
    const next = grade(
      { id, statement: previous?.statement ?? statement, sourceTaskIds, evidenceIds: mergedEvidence },
      previous?.contradictions,
      now,
    );
    const entry: JournalEntry = {
      generator: "harnix",
      schemaVersion: 1,
      id: `${task.id}-${id}-learning`,
      recordedAt: now,
      developer,
      taskId: task.id,
      kind: "learning",
      summary: `Learning ${next.status}: ${id}`,
      evidenceIds: next.evidenceIds,
      learning: next,
    };
    const result = await appendJournalIdempotent(journalRoot, journalPath, entry);
    if (result.created) created += 1;
    states.set(id, { entry, candidate: next });
  }
  return created;
}

/**
 * Which candidate an observation extends, or undefined when it must not be captured (already decided, retired, or this
 * task is already a source). A variant that differs only by accents joins the stored candidate; ids of stored entries
 * are never recomputed.
 */
function captureTarget(
  states: ReadonlyMap<string, LearningState>,
  statement: string,
  taskId: string,
  now: number,
): { id: string; previous: LearningCandidate | undefined } | undefined {
  const state = findFoldedMatch(states, statement) ?? findSimilarMatch(states, statement);
  const id = state?.candidate.id ?? observationCandidateId(statement);
  if (state === undefined) return { id, previous: undefined };
  const status = effectiveLearningStatus(state.candidate.status, state.entry.recordedAt, now);
  if (status === "approved" || status === "promoted" || status === "rejected") return undefined;
  // A stored `archived` was set by `retire`; a lapse only shows as archived through effectiveLearningStatus.
  if (state.candidate.status === "archived") return undefined;
  const previous = status === "archived" ? undefined : state.candidate;
  return previous?.sourceTaskIds.includes(taskId) === true ? undefined : { id, previous };
}

/**
 * Counts one task whose note says the opposite of a stored one: a new journal entry for that candidate with
 * `contradictions` raised and `lastObservedAt` set, status unchanged. Nothing is retired or rejected here; the doctor
 * only mentions it. Returns the new state, or undefined when this task already recorded it.
 */
async function recordContradiction(
  journalRoot: string,
  journalPath: string,
  developer: string,
  taskId: string,
  state: LearningState,
  now: string,
): Promise<LearningState | undefined> {
  // The newest entry of this candidate is already this task's count: a retry must not add a second one.
  if (state.entry.taskId === taskId && state.entry.id.endsWith("-contradiction")) return undefined;
  const next: LearningCandidate = {
    ...state.candidate,
    contradictions: (state.candidate.contradictions ?? 0) + 1,
    lastObservedAt: now,
  };
  const entry: JournalEntry = {
    generator: "harnix",
    schemaVersion: 1,
    id: `${taskId}-${next.id}-contradiction`,
    recordedAt: now,
    developer,
    taskId,
    kind: "learning",
    summary: `Learning contradicted: ${next.id}`,
    evidenceIds: next.evidenceIds,
    learning: next,
  };
  const result = await appendJournalIdempotent(journalRoot, journalPath, entry);
  return result.created ? { entry, candidate: next } : undefined;
}

function grade(
  input: { id: string; statement: string; sourceTaskIds: string[]; evidenceIds: string[] },
  contradictions: number | undefined,
  now: string,
) {
  const candidate = createLearningCandidate({ ...input, status: "candidate" });
  const eligible =
    candidate.sourceTaskIds.length >= 2 && candidate.evidenceIds.length >= 2 && candidate.confidence >= 0.8;
  const status: LearningStatus = eligible ? "candidate" : "draft";
  return {
    ...candidate,
    status,
    corroborations: candidate.sourceTaskIds.length,
    ...(contradictions === undefined ? {} : { contradictions }),
    lastObservedAt: now,
  };
}
