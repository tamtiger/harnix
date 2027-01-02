// The catalog of what an agent can use in Harnix, how it shows in a transcript and how well the audit can measure it.
// A test (test/workflow/audit/catalog-drift.test.ts) compares the lists below with the repository, so adding a flag, a
// skill, a reference or a command and forgetting this file fails the gates.

/** D: seen from the command line alone. R: needs the tool result. M: partly measurable (heuristic). K: not measurable. */
export const LEVELS = ["D", "R", "M", "K"];

export const COMMANDS = [
  "archive",
  "context",
  "context-report",
  "doctor",
  "epic",
  "init",
  "learning",
  "leftovers",
  "mem",
  "pause",
  "repo-map",
  "resume",
  "setup",
  "skill",
  "status",
  "tasks",
  "tool",
  "uninstall",
  "update",
  "upgrade",
  "verify-plan",
  "workflow",
];

export const WORKFLOW_FLAGS = [
  "--inspect",
  "--preflight",
  "--init",
  "--init-epic",
  "--scaffold-docs",
  "--batch",
  "--save",
  "--transition",
  "--evidence",
  "--criterion",
  "--migrate",
  "--run-check",
  "--run-checks",
  "--set-check",
  "--replace-check",
  "--reset-breaker",
  "--add-criterion",
  "--add-decision",
  "--add-risk",
  "--remove-decision",
  "--remove-criterion",
  "--remove-risk",
  "--remove-check",
  "--set-paths",
  "--set-title",
  "--set-goal",
  "--set-mode",
  "--set-criterion",
  "--set-baseline",
  "--epic-order",
  "--schema",
  "--snapshot",
  "--finish",
  "--cancel",
  "--tick",
  "--learn",
];

/** The packaged tools of `harnix tool <name>`; a test compares this list with the registry. */
export const TOOLS = [
  "precommit",
  "guard",
  "env-check",
  "text-check",
  "redact",
  "run-summary",
  "with-server",
  "port-who",
  "browser",
  "e2e-all",
  "peek",
  "office-text",
  "session-report",
  "knowledge",
  "find-polluter",
  "prove-test",
  "review-page",
  "compare-page",
  "rules",
  "skill-scan",
];

/** Skill name to its `--reference` topics. */
export const SKILLS = {
  "harnix-arch-review": ["domain-briefs", "domain-briefs-operations", "wbs-consolidation"],
  "harnix-bugfix-preserve": ["invariant-debugging"],
  "harnix-debug": ["feedback-loop", "rival-hypotheses", "root-cause-gate"],
  "harnix-exercise": ["api", "cli", "detection", "evidence", "runbook", "safety", "web"],
  "harnix-flaky-test": ["concurrency-isolation"],
  "harnix-implement": ["brownfield", "commit-hygiene", "discoveries", "dotnet-microservices", "feedback"],
  "harnix-migration-safety": ["zero-downtime-evolution"],
  "harnix-plan": [
    "decision-discipline",
    "delegation",
    "epic",
    "epic-git",
    "grilling",
    "migration",
    "multi-repo",
    "plan-critique",
    "pre-ready-risk",
    "ready-review",
    "replan",
  ],
  "harnix-research": ["broad-survey", "scouting-isolation", "source-verification"],
  "harnix-review": ["anti-slop", "blast-radius", "disclosure", "finding-triage", "multi-lens"],
  "harnix-security-lens": ["injection-traversal-guardrails"],
  "harnix-sequential-thinking": ["multi-step-tree-search"],
  "harnix-verification-gap": ["verification-blindspots", "scenario-dimensions", "test-audit"],
  "harnix-verify": [
    "agent-transport",
    "cookbook-commands",
    "cookbook-notes",
    "evidence",
    "finish-cancel",
    "gates",
    "performance",
    "rationalizations",
    "so-what",
    "task-state",
    "technical-recap",
    "tools",
    "workflow-routing",
  ],
};

/** Commands and flags the CLI no longer has; an agent still using one carries stale instructions. */
export const REMOVED_COMMANDS = ["roadmap", "--audit-ready", "--roadmap-members"];

const feature = (kind, name, trace, level) => ({ id: `${kind}:${name}`, kind, trace, level });

/** Behaviors and surfaces that are not a command: what they leave in a transcript and how well they can be told. */
const BEHAVIORS = [
  feature("hook", "context", "injected context is not a tool call", "K"),
  feature("hook", "repo-map-hint", "Claude `hook_success` attachment starting with Harnix (event name only)", "M"),
  feature(
    "behavior",
    "search-shape",
    "pattern of Grep, Glob or a shell search, reduced to symbol, multiSymbol, path or text",
    "M",
  ),
  feature("behavior", "whole-source-read", "Read of a source file without offset or limit", "M"),
  feature("advisory", "transition", "notice: lines in the result of a workflow transition", "R"),
  feature("advisory", "run-check-failure", "notice: line in the result of a failed --run-check", "R"),
  feature("learning", "learned-md", "rules loaded through the hook context leave no trace", "K"),
  feature("spec", "exercise-runbook", "a Read of .harnix/spec/exercise.md", "M"),
  feature("flow", "preflight-before-edit", "order of the preflight command and the first product edit", "M"),
  feature("flow", "stops-at-await", "needs the user turns, which a tool-call view does not show", "K"),
  feature("flow", "review-before-finish", "a harnix-review load before --finish", "M"),
  feature("flow", "task-for-code-change", "a workflow write in a session that edits product files", "M"),
];

export const FEATURES = [
  ...COMMANDS.map((name) => feature("command", name, "command line", "D")),
  ...WORKFLOW_FLAGS.map((name) => feature("workflow-flag", name, "command line flag", "D")),
  ...TOOLS.map((name) => feature("tool", name, "harnix tool command", "D")),
  ...Object.keys(SKILLS).map((name) => feature("skill", name, "harnix skill command or the Skill tool", "D")),
  ...Object.entries(SKILLS).flatMap(([skill, topics]) =>
    topics.map((topic) => feature("reference", `${skill}:${topic}`, "harnix skill --reference command", "D")),
  ),
  ...BEHAVIORS,
];

/** Compares the catalog with what the repository has: `expected` maps a kind to its ids without the kind prefix. */
export function diffCatalog(features, expected) {
  const have = new Set(features.map((entry) => entry.id));
  const want = new Set(Object.entries(expected).flatMap(([kind, names]) => names.map((name) => `${kind}:${name}`)));
  const kinds = new Set(Object.keys(expected));
  return {
    missing: [...want].filter((id) => !have.has(id)),
    unknown: [...have].filter((id) => kinds.has(id.slice(0, id.indexOf(":"))) && !want.has(id)),
  };
}
