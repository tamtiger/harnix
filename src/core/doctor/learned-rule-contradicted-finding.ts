import { finding, type DoctorFinding } from "src/core/doctor/findings.js";
import { contradictedRuleIds } from "src/core/journal/learning-pending.js";
import { readdir } from "src/utils/fs-access.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

/**
 * One `info` finding naming the promoted rules that a later task's note contradicted. Advice only (a deliberate
 * exception to "a new finding starts as a warning": it never changes `ok`, the warning count or the exit code); nothing
 * is retired here, the person decides with `harnix learning --retire <id>` or by keeping the rule.
 */
export async function inspectContradictedRules(root: string, findings: DoctorFinding[]): Promise<void> {
  const ids = new Set<string>();
  try {
    const developers = await readdir(await resolveSafeHarnixPath(root, "workspace"), { withFileTypes: true });
    for (const developer of developers) {
      if (!developer.isDirectory()) continue;
      const journal = await resolveSafeHarnixPath(root, `workspace/${developer.name}/journal`);
      for (const id of await contradictedRuleIds(journal)) ids.add(id);
    }
  } catch {
    return;
  }
  if (ids.size === 0) return;
  findings.push(
    finding(
      "learned-rule-contradicted",
      "info",
      ".harnix/spec/learned.md",
      `${ids.size} promoted rule(s) were contradicted by a later note: ${[...ids].sort().slice(0, 5).join(", ")}. Review them in .harnix/spec/learned.md and keep or retire each (\`harnix learning --retire <id>\`).`,
      false,
    ),
  );
}
