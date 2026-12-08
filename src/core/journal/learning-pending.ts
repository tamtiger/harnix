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
