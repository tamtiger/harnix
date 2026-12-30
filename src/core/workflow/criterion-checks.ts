import type { TaskRecordV3, ValidationCheckV3 } from "src/core/tasks/task.js";

import { declaredCheck, type InitCheckSpec } from "./init-spec.js";

/** The two ways to cover a new criterion. A new check goes in the same command: neither part is valid without the other. */
export const ADD_CRITERION_HINT =
  'Gợi ý: harnix workflow --add-criterion <id> --text "<tiêu chí>" --check <check-id> (xem các check có sẵn bằng harnix status --checks), hoặc khai luôn check mới: --with-check "id=<id>;command=<cmd>;input=<glob>".';

export const uncoveredCriterionMessage = (id: string, checkIds: readonly string[] = []): string => {
  const listed = checkIds.length === 0 ? "" : ` Check đang có: ${checkIds.join(", ")}.`;
  return `workflow --add-criterion requires --check <check-id> or --with-check so the criterion is covered.\n${ADD_CRITERION_HINT.replace("<id>", () => id)}${listed}`;
};

/** The checks declared together with criterion `id`; nothing is saved when one of them cannot be added. */
export function declareCriterionChecks(
  task: Pick<TaskRecordV3, "validationPlan">,
  id: string,
  specs: readonly InitCheckSpec[],
): ValidationCheckV3[] {
  const taken = new Set(task.validationPlan.map((check) => check.id));
  return specs.map((spec) => {
    if (taken.has(spec.id))
      throw new Error(
        `Workflow check ${spec.id} already exists; cover the criterion with --check ${spec.id}, or give the new check another id.`,
      );
    taken.add(spec.id);
    if (!spec.criterionIds.includes(id))
      throw new Error(`--with-check ${spec.id}: criteria must cover ${id}, the criterion being added.`);
    return declaredCheck(spec, undefined);
  });
}
