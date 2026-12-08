import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { DOCTOR_FINDING_CODES } from "src/core/doctor/finding-codes.js";
import type { DoctorFinding } from "src/core/doctor/findings.js";
import { inspectLearningReview } from "src/core/doctor/learning-review-finding.js";
import { at } from "test/support/builders.js";
import { buildLearningEntry, writeJournalFile } from "test/support/learning-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-learning-review-finding-");
const now = Date.parse(at(60));

async function run(root: string): Promise<DoctorFinding[]> {
  const findings: DoctorFinding[] = [];
  await inspectLearningReview(root, findings, now);
  return findings;
}

describe("inspectLearningReview", () => {
  it("advises at info level, without fixing, when a journal holds candidates waiting for review", async () => {
    const root = await temporaryRepository();
    await writeJournalFile(join(root, ".harnix", "workspace", "tam", "journal"), "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-a", status: "candidate" }),
      buildLearningEntry({ id: "obs-b", status: "candidate" }),
    ]);

    const findings = await run(root);

    expect(findings).toEqual([
      expect.objectContaining({ code: "learning-review-pending", severity: "info", fixable: false }),
    ]);
    expect(findings[0]?.message).toContain("2");
    expect(findings[0]?.message).toContain("harnix learning --status candidate");
    expect(DOCTOR_FINDING_CODES).toContain("learning-review-pending");
  });

  it("stays silent with only drafts or without a workspace", async () => {
    const root = await temporaryRepository();
    expect(await run(root)).toEqual([]);
    await writeJournalFile(join(root, ".harnix", "workspace", "tam", "journal"), "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-a", status: "draft" }),
    ]);

    expect(await run(root)).toEqual([]);
  });
});
