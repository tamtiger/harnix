import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { DOCTOR_FINDING_CODES } from "src/core/doctor/finding-codes.js";
import type { DoctorFinding } from "src/core/doctor/findings.js";
import { inspectContradictedRules } from "src/core/doctor/learned-rule-contradicted-finding.js";
import { buildLearningEntry, writeJournalFile } from "test/support/learning-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-contradicted-finding-");

async function run(root: string): Promise<DoctorFinding[]> {
  const findings: DoctorFinding[] = [];
  await inspectContradictedRules(root, findings);
  return findings;
}

describe("inspectContradictedRules", () => {
  it("names a promoted rule that a later note contradicted, at info level and without fixing", async () => {
    const root = await temporaryRepository();
    await writeJournalFile(join(root, ".harnix", "workspace", "tam", "journal"), "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-a", status: "promoted", contradictions: 1 }),
      buildLearningEntry({ id: "obs-b", status: "promoted" }),
    ]);

    const findings = await run(root);

    expect(findings).toEqual([
      expect.objectContaining({ code: "learned-rule-contradicted", severity: "info", fixable: false }),
    ]);
    expect(findings[0]?.message).toContain("obs-a");
    expect(findings[0]?.message).not.toContain("obs-b");
    expect(DOCTOR_FINDING_CODES).toContain("learned-rule-contradicted");
  });

  it("stays silent without a contradiction, for an unpromoted note or without a workspace", async () => {
    const root = await temporaryRepository();
    expect(await run(root)).toEqual([]);
    await writeJournalFile(join(root, ".harnix", "workspace", "tam", "journal"), "2026-09-29.jsonl", [
      buildLearningEntry({ id: "obs-a", status: "promoted" }),
      buildLearningEntry({ id: "obs-b", status: "candidate", contradictions: 2 }),
    ]);

    expect(await run(root)).toEqual([]);
  });
});
