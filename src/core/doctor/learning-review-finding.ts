import { finding, type DoctorFinding } from "src/core/doctor/findings.js";
import { countReviewableLearning } from "src/core/journal/learning-pending.js";
import { readdir } from "src/utils/fs-access.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

/**
 * Candidates nobody has promoted or rejected lapse after 28 days, so one `info` finding reminds the person to review
 * them. Advice only: it never changes `ok`, the warning count or the exit code, and nothing is promoted here.
 */
export async function inspectLearningReview(root: string, findings: DoctorFinding[], now = Date.now()): Promise<void> {
  let total = 0;
  try {
    const developers = await readdir(await resolveSafeHarnixPath(root, "workspace"), { withFileTypes: true });
    for (const developer of developers) {
      if (!developer.isDirectory()) continue;
      total += await countReviewableLearning(
        await resolveSafeHarnixPath(root, `workspace/${developer.name}/journal`),
        now,
      );
    }
  } catch {
    return;
  }
  if (total === 0) return;
  findings.push(
    finding(
      "learning-review-pending",
      "info",
      ".harnix/spec/learned.md",
      `${total} learning candidate(s) wait for review and lapse after 28 days; list them with \`harnix learning --status candidate\`, then promote (\`--promote <id> --apply\`) or reject (\`--reject <id>\`).`,
      false,
    ),
  );
}
