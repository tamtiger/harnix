import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { contradictedRuleIds, countReviewableLearning } from "src/core/journal/learning-pending.js";
import { at } from "test/support/builders.js";
import { buildLearningEntry, writeJournalFile } from "test/support/learning-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-learning-pending-");
const now = Date.parse(at(60));

describe("countReviewableLearning", () => {
  it("counts only candidates that have not lapsed", async () => {
    const root = await temporaryRepository();
    await writeJournalFile(root, "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-candidate-a", status: "candidate" }),
      buildLearningEntry({ id: "obs-candidate-b", status: "candidate" }),
      buildLearningEntry({ id: "obs-draft", status: "draft" }),
      buildLearningEntry({ id: "obs-promoted", status: "promoted" }),
      buildLearningEntry({ id: "obs-rejected", status: "rejected" }),
    ]);

    expect(await countReviewableLearning(root, now)).toBe(2);
  });

  it("does not count a candidate older than the 28 day lapse", async () => {
    const root = await temporaryRepository();
    await writeJournalFile(root, "2026-09-29.jsonl", [buildLearningEntry({ id: "obs-old", status: "candidate" })]);

    expect(await countReviewableLearning(root, now + 29 * 86_400_000)).toBe(0);
  });

  it("returns 0 when the journal directory is missing", async () => {
    const root = await temporaryRepository();

    expect(await countReviewableLearning(join(root, "no-journal"), now)).toBe(0);
  });
});

describe("contradictedRuleIds", () => {
  it("names the promoted rules a later note contradicted, sorted and bounded", async () => {
    const root = await temporaryRepository();
    const entries = ["obs-c", "obs-a", "obs-b", "obs-calm"].map((id) => {
      const entry = buildLearningEntry({ id, status: "promoted" });
      return id === "obs-calm" ? entry : { ...entry, learning: { ...entry.learning!, contradictions: 1 } };
    });
    await writeJournalFile(root, "2026-09-29.jsonl", entries);

    expect(await contradictedRuleIds(root)).toEqual(["obs-a", "obs-b", "obs-c"]);
    expect(await contradictedRuleIds(root, 1)).toEqual(["obs-a"]);
  });
});
