import { effectiveLearningStatus } from "src/core/journal/learning.js";
import { readLearningStates } from "src/core/journal/learning-store.js";

/** Learning notes that reached `candidate` and have not lapsed: the ones a person can promote or reject. */
export async function countReviewableLearning(journalRoot: string, now: number): Promise<number> {
  let count = 0;
  for (const { entry, candidate } of (await readLearningStates(journalRoot)).values()) {
    if (effectiveLearningStatus(candidate.status, entry.recordedAt, now) === "candidate") count += 1;
  }
  return count;
}

/** Ids of promoted rules that a later task's note contradicted (sorted, at most `limit`); nothing is changed by it. */
export async function contradictedRuleIds(journalRoot: string, limit = 5): Promise<string[]> {
  const ids: string[] = [];
  for (const { candidate } of (await readLearningStates(journalRoot)).values())
    if (candidate.status === "promoted" && (candidate.contradictions ?? 0) > 0) ids.push(candidate.id);
  return ids.sort((left, right) => (left < right ? -1 : left > right ? 1 : 0)).slice(0, limit);
}
