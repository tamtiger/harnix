import type { TaskRecord } from "src/core/tasks/task.js";

/** Comparatives that say "better" without saying by how much or measured how; short on purpose. */
const VAGUE_WORDS =
  /\b(?:better|cleaner|faster|nicer|simpler|improved?|optimi[sz]ed?)\b|tốt hơn|sạch hơn|nhanh hơn|gọn hơn|dễ hơn|đẹp hơn|hợp lý hơn/iu;

/** A command in backticks, a number or a path: something a check or a reader can hold the criterion to. */
const ANCHOR = /`[^`]+`|\d|[\w.-]+\/[\w./-]+/u;

/**
 * Advisory (never a blocker) at ready/ready: a criterion that leans on a vague comparative and names no command,
 * number or path cannot be checked, so it is listed with a pointer to the threshold rule of the ready self-review.
 * Waived criteria are skipped. It changes no result, exit code or record.
 */
export function vagueCriteriaAdvisories(task: TaskRecord): string[] {
  const vague = task.acceptanceCriteria
    .filter(({ status, text }) => status !== "waived" && VAGUE_WORDS.test(text) && !ANCHOR.test(text))
    .map(({ id }) => id);
  if (vague.length === 0) return [];
  return [
    `Criterion ${vague.join(", ")} use vague wording with no command, number or path: state what is measured and its threshold (Criteria in 'harnix skill harnix-plan --reference ready-review').`,
  ];
}
