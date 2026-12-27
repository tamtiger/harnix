import { findProjectRulesCommand } from "src/core/rules/schema.js";
import type { TaskRecord } from "src/core/tasks/task.js";

/**
 * Advisory (never a blocker) at ready/ready: the project keeps `.harnix/spec/rules.yaml` and no required check of the
 * task runs it, so a broken rule would go unseen. Silent without the file.
 */
export async function projectRulesAdvisories(root: string, task: TaskRecord): Promise<string[]> {
  const command = await findProjectRulesCommand(root);
  if (command === undefined) return [];
  if (task.validationPlan.some((check) => check.required && /\btool\s+rules\b/u.test(check.command ?? ""))) return [];
  return [
    `No required check runs \`${command}\`: this project keeps its own rules in .harnix/spec/rules.yaml; add it with --with-check "id=check-rules;command=${command};criteria=<ac-1>;input=<glob>;scope=full".`,
  ];
}
