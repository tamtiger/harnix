/**
 * The binary, weighted checks behind `doctor --score`. A check passes when no finding of its codes is present, so the
 * score is a pure function of the findings and the same findings always give the same score. A weight is the number of
 * points the check is worth; project checks are only counted when the project was inspected, platform checks only when
 * an integration is installed.
 */
export type ScoreCategoryId = "guidance" | "verification" | "learning" | "security" | "token-cost" | "platform";

export interface ScoreCheck {
  id: string;
  category: ScoreCategoryId;
  weight: number;
  /** What a person does to make the check pass; printed as a top action when it fails. */
  action: string;
  source: "project" | "global";
  matches: (code: string) => boolean;
}

export const SCORE_CATEGORIES: readonly ScoreCategoryId[] = [
  "guidance",
  "verification",
  "learning",
  "security",
  "token-cost",
  "platform",
];

const oneOf =
  (...codes: string[]) =>
  (code: string): boolean =>
    codes.includes(code);
const prefixed =
  (...prefixes: string[]) =>
  (code: string): boolean =>
    prefixes.some((prefix) => code.startsWith(prefix));

export const SCORE_CHECKS: readonly ScoreCheck[] = [
  {
    id: "project-config-valid",
    category: "guidance",
    weight: 5,
    source: "project",
    action: "Run `harnix doctor --fix` to migrate or repair .harnix/config.yaml.",
    matches: oneOf("config-invalid", "config-outdated", "config-packages-drift"),
  },
  {
    id: "owned-files-intact",
    category: "guidance",
    weight: 3,
    source: "project",
    action: "Run `harnix update` to restore the managed project files.",
    matches: oneOf("managed-missing", "managed-modified", "managed-obsolete", "managed-untracked", "manifest-invalid"),
  },
  {
    id: "no-legacy-surfaces",
    category: "guidance",
    weight: 2,
    source: "project",
    action: "Clean the legacy project surfaces with `harnix uninstall --legacy-project-surfaces`.",
    matches: oneOf(
      "legacy-project-surface",
      "legacy-project-surface-missing",
      "legacy-project-surface-modified",
      "legacy-project-surface-unsafe",
      "legacy-project-surface-untracked",
      "legacy-surface-inspection-failed",
    ),
  },
  {
    id: "exercise-runbook",
    category: "guidance",
    weight: 1,
    source: "project",
    action: "Write .harnix/spec/exercise.md (template: `harnix skill harnix-exercise --reference runbook`).",
    matches: oneOf("exercise-runbook-missing"),
  },
  {
    id: "tasks-valid",
    category: "verification",
    weight: 5,
    source: "project",
    action: "Repair or cancel the invalid or legacy task and epic records listed by `harnix doctor`.",
    matches: oneOf(
      "task-invalid-active",
      "task-invalid-historical",
      "archived-task-unreadable",
      "epic-unreadable",
      "task-epic-missing",
      "task-id-mismatch",
      "task-unreadable",
      "task-root-unreadable",
      "legacy-task-schema",
    ),
  },
  {
    id: "artifacts-complete",
    category: "verification",
    weight: 3,
    source: "project",
    action: "Run `harnix doctor --fix` to restore Full task artifacts and fix the active pointer.",
    matches: oneOf(
      "task-active-cancelled",
      "task-active-completed",
      "active-pointer-missing-task",
      "active-pointer-unreadable",
      "task-full-artifact-missing",
      "task-plan-criterion-missing",
      "task-check-cwd-missing",
      "task-evidence-artifact-unsafe",
    ),
  },
  {
    id: "work-journal-healthy",
    category: "verification",
    weight: 2,
    source: "project",
    action: "Inspect the journal files named by `harnix doctor`.",
    matches: oneOf(
      "journal-evidence-unlinked",
      "journal-malformed",
      "journal-root-unreadable",
      "journal-task-unlinked",
      "journal-unreadable",
    ),
  },
  {
    id: "repo-map-ready",
    category: "verification",
    weight: 2,
    source: "project",
    action: "Run `harnix doctor --fix` to rebuild the repository map.",
    matches: prefixed("repo-map-"),
  },
  {
    id: "learning-reviewed",
    category: "learning",
    weight: 2,
    source: "project",
    action: "Promote or reject the waiting candidates (`harnix learning --status candidate`).",
    matches: oneOf("learning-review-pending"),
  },
  {
    id: "rules-uncontradicted",
    category: "learning",
    weight: 2,
    source: "project",
    action: "Keep or retire the promoted rules a later note contradicted (`harnix learning --retire <id>`).",
    matches: oneOf("learned-rule-contradicted"),
  },
  {
    id: "learning-safe",
    category: "learning",
    weight: 3,
    source: "project",
    action: "Review the persistent learning notes flagged as suspicious.",
    matches: oneOf("persistent-learning-suspicious"),
  },
  {
    id: "no-secrets",
    category: "security",
    weight: 5,
    source: "project",
    action: "Remove the exposed secret and rotate it.",
    matches: oneOf("secret-exposure"),
  },
  {
    id: "permissions-narrow",
    category: "security",
    weight: 3,
    source: "project",
    action: "Narrow the broad permissions flagged by `harnix doctor`.",
    matches: oneOf("broad-permissions", "permission-check-failed"),
  },
  {
    id: "skills-clean",
    category: "security",
    weight: 3,
    source: "project",
    action: "Review the project skill or guide flagged for suspicious content.",
    matches: oneOf("skill-suspicious-content"),
  },
  {
    id: "paths-safe",
    category: "security",
    weight: 2,
    source: "project",
    action: "Fix the unsafe path reported by `harnix doctor`.",
    matches: oneOf("unsafe-path", "unsafe-managed-path"),
  },
  {
    id: "no-duplicate-hook",
    category: "token-cost",
    weight: 3,
    source: "project",
    action: "Remove the duplicate legacy hook so context is not injected twice.",
    matches: oneOf("legacy-project-duplicate-hook"),
  },
  {
    id: "runtime-files-ignored",
    category: "token-cost",
    weight: 2,
    source: "project",
    action: "Untrack the runtime files with the `git rm --cached` command `harnix doctor` prints.",
    matches: oneOf("active-pointer-tracked", "cache-tracked"),
  },
  {
    id: "no-duplicate-tasks",
    category: "token-cost",
    weight: 1,
    source: "project",
    action: "Merge or cancel the near-duplicate tasks.",
    matches: oneOf("task-near-duplicate"),
  },
  {
    id: "cli-current",
    category: "platform",
    weight: 2,
    source: "project",
    action: "Rebuild and reinstall the repository's harnix (only if the user allows).",
    matches: oneOf("cli-version-skew"),
  },
  {
    id: "platform-files-intact",
    category: "platform",
    weight: 4,
    source: "global",
    action: "Run `harnix doctor --fix --global` to reconcile the owned global integrations.",
    matches: oneOf(
      "global-managed-conflict",
      "global-managed-deleted",
      "global-managed-drift",
      "global-managed-linked-outside-root",
      "global-managed-missing",
      "global-managed-modified",
      "global-managed-obsolete",
      "global-managed-outdated",
      "global-manifest-invalid",
      "global-reconciliation-invalid",
      "global-root-invalid",
      "global-fragment-malformed",
      "global-partial-rollback",
    ),
  },
  {
    id: "integrations-active",
    category: "platform",
    weight: 3,
    source: "global",
    action: "Resolve the shadowing, trust or version finding of the integration.",
    matches: (code) =>
      oneOf("global-binary-unavailable", "global-unsupported-version", "global-integration-shadowed")(code) ||
      /-(?:trust-pending|trust-evidence|home-ambiguity|shadowed)$/u.test(code),
  },
  {
    id: "hook-form",
    category: "platform",
    weight: 1,
    source: "global",
    action: "Run `harnix doctor --fix --global` to write the current Claude Code hook form.",
    matches: oneOf("claude-hook-shell-form"),
  },
];
