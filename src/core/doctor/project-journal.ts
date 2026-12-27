import { readdir } from "node:fs/promises";

import { finding, redact, type DoctorFinding } from "src/core/doctor/findings.js";
import { searchJournal, type JournalEntry } from "src/core/journal/journal.js";
import { analyzeLearningStatement, type LearningRiskKind } from "src/core/journal/learning-safety.js";
import type { TaskRecord } from "src/core/tasks/task.js";
import { isMissingPathError } from "src/utils/errno.js";
import { compareCodeUnits } from "src/utils/order.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

/** Reads every journal file: malformed lines, links to unknown tasks or evidence, suspicious learning. `tasks` is keyed by ID. */
export async function inspectJournalRecords(
  root: string,
  tasks: ReadonlyMap<string, TaskRecord>,
  findings: DoctorFinding[],
): Promise<void> {
  let developers;
  try {
    developers = await readdir(await resolveSafeHarnixPath(root, "workspace"), {
      encoding: "utf8",
      withFileTypes: true,
    });
  } catch (error: unknown) {
    if (!isMissingPathError(error))
      findings.push(finding("journal-root-unreadable", "warning", "workspace", redact(error, root), false));
    return;
  }
  for (const developer of developers) {
    if (!developer.isDirectory()) continue;
    const journalRoot = `workspace/${developer.name}/journal`;
    let files;
    try {
      files = await readdir(await resolveSafeHarnixPath(root, journalRoot), { encoding: "utf8", withFileTypes: true });
    } catch (error: unknown) {
      if (!isMissingPathError(error))
        findings.push(finding("journal-root-unreadable", "warning", journalRoot, redact(error, root), false));
      continue;
    }
    for (const file of files) {
      if (!file.isFile() || !file.name.endsWith(".jsonl")) continue;
      await inspectJournalFile(root, `${journalRoot}/${file.name}`, tasks, findings);
    }
  }
}

async function inspectJournalFile(
  root: string,
  logicalPath: string,
  tasks: ReadonlyMap<string, TaskRecord>,
  findings: DoctorFinding[],
): Promise<void> {
  try {
    const journal = await searchJournal(await resolveSafeHarnixPath(root, logicalPath));
    if (journal.malformed > 0)
      findings.push(
        finding(
          "journal-malformed",
          "warning",
          logicalPath,
          "A historical journal contains malformed records and was preserved without rewrite.",
          false,
        ),
      );
    inspectJournalLinks(journal.entries, tasks, logicalPath, findings);
    const learningRisks = new Set<LearningRiskKind>();
    for (const entry of journal.entries) {
      if (entry.kind !== "learning" || entry.learning === undefined) continue;
      for (const risk of analyzeLearningStatement(entry.learning.statement).findings) learningRisks.add(risk);
    }
    if (learningRisks.size > 0) {
      const categories = [...learningRisks].sort(compareCodeUnits);
      findings.push(
        finding(
          "persistent-learning-suspicious",
          "warning",
          logicalPath,
          `Suspicious persistent learning data categories: ${categories.join(", ")}; review as untrusted data.`,
          false,
        ),
      );
    }
  } catch (error: unknown) {
    findings.push(finding("journal-unreadable", "warning", logicalPath, redact(error, root), false));
  }
}

type JournalLinkCode = "journal-task-unlinked" | "journal-evidence-unlinked";

const LINK_MESSAGES: Record<JournalLinkCode, string> = {
  "journal-task-unlinked": "references an unknown task",
  "journal-evidence-unlinked": "references evidence absent from its task",
};

function journalLinkProblem(entry: JournalEntry, tasks: ReadonlyMap<string, TaskRecord>): JournalLinkCode | undefined {
  if (!entry.taskId) return undefined;
  const task = tasks.get(entry.taskId);
  if (!task) return "journal-task-unlinked";
  const evidenceIds = new Set(task.evidence.map((evidence) => evidence.id));
  return entry.evidenceIds.some((id) => !evidenceIds.has(id)) ? "journal-evidence-unlinked" : undefined;
}

/** One finding per journal file and code, naming how many records are affected, instead of one line per record. */
function inspectJournalLinks(
  entries: readonly JournalEntry[],
  tasks: ReadonlyMap<string, TaskRecord>,
  path: string,
  findings: DoctorFinding[],
): void {
  const counts = new Map<JournalLinkCode, number>();
  for (const entry of entries) {
    const problem = journalLinkProblem(entry, tasks);
    if (problem !== undefined) counts.set(problem, (counts.get(problem) ?? 0) + 1);
  }
  for (const [code, count] of counts)
    findings.push(
      finding(
        code,
        "warning",
        path,
        `A historical journal ${LINK_MESSAGES[code]} in ${count} record${count === 1 ? "" : "s"} and was preserved without rewrite.`,
        false,
      ),
    );
}
