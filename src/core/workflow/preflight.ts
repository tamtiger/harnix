import type { ContextDrift } from "src/core/context/context.js";
import { readProjectTimezone } from "src/core/config/config.js";
import { resolveActiveTask, type Evidence, type TaskRecord } from "src/core/tasks/task.js";
import { inspectRequiredChecks, type RequiredCheckState } from "src/core/verification/check-report.js";
import { formatInstant, idPrefix } from "src/utils/clock.js";
import { compareCodeUnits } from "src/utils/order.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { readManifest } from "src/core/managed/project-files.js";
import { detectVersionSkew, skewMessage, type VersionSkew } from "src/core/versions/skew.js";
import { findEpicContext } from "./epic-context.js";
import { checkFactsStale, FACTS_HINT } from "./facts-hint.js";
import { baselineHint } from "./baseline-hint.js";
import { DELEGATION_HINT } from "./delegation-hint.js";
import { needsSequentialThinking, TECHNIQUE_HINT } from "./technique-hint.js";
import { checksAtRetryLimit, RETRY_HINT } from "./retry-limit.js";
import { stageOwnerFor } from "./routing.js";
import type { LearningSummaryItem } from "src/core/journal/learning-summary.js";
import { knowledgeSummary, type KnowledgeSummary } from "src/core/knowledge/store.js";
import { readGitContext, type GitContext } from "src/utils/git.js";
import { taskContextDrift } from "./context.js";
import { projectLearningReviewHint, projectLearningSummary } from "./support.js";

export interface WorkflowPreflightResultV1 {
  generator: "harnix";
  schemaVersion: 1;
  activeTask: Pick<TaskRecord, "id" | "mode" | "status" | "checkpoint"> | null;
  contextDrift: ContextDrift["state"];
  requiredChecks: Record<RequiredCheckState, string[]>;
  retryLimitReached: string[];
  nextStage: "await" | "debug" | "implement" | "plan" | "stop" | "verify";
  /** Contextually suggested technique skills based on symptoms and active task attributes. */
  suggestedTechniques?: string[];
  /** One fixed line on how to load a suggested skill; present exactly when `suggestedTechniques` is. */
  techniqueHint?: string;
  /** One fixed line asking the main model to delegate bulk collection to the cheapest-model subagent. */
  delegationHint: string;
  /** Present and true when project-facts.md was extracted at an older git commit than HEAD. */
  projectFactsStale?: boolean;
  /** Guidance command when projectFactsStale is true. */
  factsHint?: string;
  /** Present only when `nextStage` is `await`: one line saying to stop and wait for the user's approval. */
  awaitHint?: string;
  /** Present only when the retry limit is why `nextStage` is `stop`: what "go on" allows and what it does not. */
  retryHint?: string;
  /** Present when --expected-task was passed; true if active task changed or is missing. */
  taskSwitched?: boolean;
  /** Authoritative time source for agents: current instant and ID prefix in the configured zone. */
  clock: { timezone: string; now: string; idPrefix: string };
  /** Redacted, bounded notes from earlier tasks (at most 5); the source for platforms without hooks. */
  learning: LearningSummaryItem[];
  /** One line, at plan only, when learning candidates wait for a person to promote or reject them. */
  learningReviewHint?: string;
  /** Read-only git context (branch, clean status, short commit hash) when in a Git repository. */
  git?: GitContext;
  /** Present only when the running CLI is older than the version recorded in the project manifest. */
  versionSkew?: string;
  /** One line asking for an authorized baseline when the suite was already red in the last two finished tasks. */
  baselineHint?: string;
  /** Names and counts of the module knowledge under .harnix/cache/knowledge; absent when there is none. */
  knowledge?: KnowledgeSummary;
  /** Present when no task is active but an epic with unfinished tasks exists. */
  epicContext?: {
    id: string;
    title: string;
    nextTask: {
      id: string;
      status: string;
      title?: string;
    } | null;
    resumeCommand: string;
  };
}

type RequiredChecks = WorkflowPreflightResultV1["requiredChecks"];

function emptyRequiredChecks(): RequiredChecks {
  return { passed: [], failed: [], stale: [], pending: [] };
}

function sortRequiredChecks(requiredChecks: RequiredChecks): void {
  for (const values of Object.values(requiredChecks)) values.sort(compareCodeUnits);
}

/** Learning notes help planning only, so every other stage skips them and the extra tokens. */
export async function preflightWorkflow(
  root: string,
  now = Date.now(),
  cliVersion?: string,
  expectedTask?: string,
): Promise<WorkflowPreflightResultV1> {
  const routed = await routePreflight(root, now);
  const result =
    routed.nextStage === "plan" ? { ...routed, learning: await projectLearningSummary(root, now) } : routed;
  const reviewHint = routed.nextStage === "plan" ? await projectLearningReviewHint(root, now) : undefined;
  const skew = cliVersion === undefined ? undefined : await recordedSkew(root, cliVersion);
  const hint = await recordedBaselineHint(root);
  const git = await readGitContext(root);
  const factsStale = await checkFactsStale(root, git?.commit);
  const knowledge = await knowledgeSummary(root);
  let taskSwitched: boolean | undefined;
  let nextStage = result.nextStage;
  if (expectedTask !== undefined) {
    taskSwitched = result.activeTask === null || result.activeTask.id !== expectedTask;
    if (taskSwitched) nextStage = "stop";
  }
  return {
    ...result,
    nextStage,
    ...(taskSwitched === undefined ? {} : { taskSwitched }),
    ...(skew === undefined ? {} : { versionSkew: skewMessage(skew) }),
    ...(hint === undefined ? {} : { baselineHint: hint }),
    ...(reviewHint === undefined ? {} : { learningReviewHint: reviewHint }),
    ...(git === undefined ? {} : { git }),
    ...(knowledge === undefined ? {} : { knowledge }),
    ...(factsStale === undefined ? {} : { projectFactsStale: factsStale }),
    ...(factsStale === true ? { factsHint: FACTS_HINT } : {}),
    ...stopHint(nextStage, taskSwitched !== true && result.retryLimitReached.length > 0),
  };
}

/** Said exactly when `nextStage` is `await`: the task is ready and waits for the user, not for the agent. */
const AWAIT_HINT =
  "Dừng: task đã ready, chờ người dùng duyệt kế hoạch. Chỉ chạy harnix workflow --transition in_progress/implementing sau khi yêu cầu mới nhất của người dùng cho phép triển khai.";

/** The one line that explains a mandatory stop: waiting for approval, or a check at the retry limit. */
function stopHint(nextStage: string, atRetryLimit: boolean): { awaitHint?: string; retryHint?: string } {
  if (nextStage === "await") return { awaitHint: AWAIT_HINT };
  return nextStage === "stop" && atRetryLimit ? { retryHint: RETRY_HINT } : {};
}

/** Read-only and best effort: any problem just means no hint. */
async function recordedBaselineHint(root: string): Promise<string | undefined> {
  try {
    const task = await resolveActiveTask(await resolveSafeHarnixPath(root));
    return task === undefined ? undefined : await baselineHint(root, task);
  } catch {
    return undefined;
  }
}

/** The manifest is read only to compare versions; an unreadable one just means no warning. */
async function recordedSkew(root: string, cliVersion: string): Promise<VersionSkew | undefined> {
  try {
    return detectVersionSkew(
      await readManifest(await resolveSafeHarnixPath(root, ".template-hashes.json")),
      cliVersion,
    );
  } catch {
    return undefined;
  }
}

async function routePreflight(root: string, now: number): Promise<WorkflowPreflightResultV1> {
  const harnixRoot = await resolveSafeHarnixPath(root);
  const task = await resolveActiveTask(harnixRoot);
  const timezone = await readProjectTimezone(harnixRoot);
  const base = {
    clock: { timezone, now: formatInstant(now, timezone), idPrefix: idPrefix(now, timezone) },
    learning: [] as LearningSummaryItem[],
    generator: "harnix" as const,
    schemaVersion: 1 as const,
    contextDrift: "not-recorded" as const,
    requiredChecks: emptyRequiredChecks(),
    retryLimitReached: [] as string[],
    delegationHint: DELEGATION_HINT,
  };
  if (task === undefined) {
    const epicContext = await findEpicContext(root, harnixRoot);
    return {
      ...base,
      activeTask: null,
      nextStage: "plan",
      ...(epicContext === undefined ? {} : { epicContext }),
    };
  }
  const activeTask = { id: task.id, mode: task.mode, status: task.status, checkpoint: task.checkpoint };
  if (task.status === "completed" || task.status === "cancelled" || task.status === "blocked")
    return { ...base, activeTask, nextStage: stageOf(task) };
  const contextDrift = (await taskContextDrift(root, harnixRoot, task)).state;
  const retryLimitReached = await checksAtRetryLimit(root, task, now);
  if (contextDrift === "stale" || retryLimitReached.length > 0) {
    return {
      ...base,
      activeTask,
      contextDrift,
      requiredChecks: requiredChecksFromEvidence(task, now),
      retryLimitReached,
      nextStage: contextDrift === "stale" ? "plan" : "stop",
    };
  }
  const inspections =
    task.status === "verifying"
      ? await inspectRequiredChecks(root, harnixRoot, task, now)
      : task.validationPlan
          .filter((check) => check.required)
          .map((check) => ({ id: check.id, state: "pending" as const }));
  const requiredChecks = emptyRequiredChecks();
  for (const inspection of inspections) requiredChecks[inspection.state].push(inspection.id);
  sortRequiredChecks(requiredChecks);
  const suggestedTechniques = suggestTechniques(task, requiredChecks, retryLimitReached);
  return {
    ...base,
    activeTask,
    contextDrift,
    requiredChecks,
    retryLimitReached,
    nextStage: stageOf(task),
    ...(suggestedTechniques === undefined ? {} : { suggestedTechniques, techniqueHint: TECHNIQUE_HINT }),
  };
}

/** Wording that names behavior a caller or user can observe by running the thing (API, CLI, browser UI). */
const RUNTIME_BEHAVIOR = /\b(?:api|endpoint|cli|browser|e2e)\b|giao diện|trình duyệt|dòng lệnh|màn hình/u;

function suggestTechniques(
  task: TaskRecord | undefined,
  requiredChecks: RequiredChecks,
  retryLimitReached: string[],
): string[] | undefined {
  if (task === undefined) return undefined;
  const set = new Set<string>();
  const text = `${task.title} ${task.goal}`.toLowerCase();
  if (retryLimitReached.length > 0 || requiredChecks.failed.length > 0) {
    set.add("harnix-debug");
    set.add("harnix-bugfix-preserve");
  }
  if (/flaky|intermittent|chập chờn|timing|race condition/u.test(text)) set.add("harnix-flaky-test");
  if (/migration|schema|v3|contract break|chuyển đổi/u.test(text)) set.add("harnix-migration-safety");
  if (/security|traversal|injection|secret|bảo mật|auth/u.test(text)) set.add("harnix-security-lens");
  if (needsSequentialThinking(task)) set.add("harnix-sequential-thinking");
  if (
    task.status === "planning" ||
    task.checkpoint === "planning" ||
    task.checkpoint === "replan" ||
    /gap|blindspot|coverage/u.test(text)
  )
    set.add("harnix-verification-gap");
  if (/enterprise|wbs|bff|arch/u.test(text)) set.add("harnix-arch-review");
  const behaviorText = `${text} ${task.acceptanceCriteria.map((criterion) => criterion.text).join(" ")}`.toLowerCase();
  if (RUNTIME_BEHAVIOR.test(behaviorText)) set.add("harnix-exercise");
  return set.size === 0 ? undefined : [...set].sort(compareCodeUnits);
}

function requiredChecksFromEvidence(task: TaskRecord, now: number): RequiredChecks {
  const requiredChecks = emptyRequiredChecks();
  for (const check of task.validationPlan.filter((candidate) => candidate.required)) {
    let latest: Evidence | undefined;
    for (const evidence of task.evidence) {
      if (evidence.checkId !== check.id) continue;
      if (latest === undefined || Date.parse(evidence.recordedAt) >= Date.parse(latest.recordedAt)) latest = evidence;
    }
    if (latest === undefined || latest.result === "skipped") requiredChecks.pending.push(check.id);
    else if (latest.result === "fail") requiredChecks.failed.push(check.id);
    else if (isStalePass(task, latest, now)) requiredChecks.stale.push(check.id);
    else {
      // A pass cannot be called current without reading its snapshot inputs.
      requiredChecks.pending.push(check.id);
    }
  }
  sortRequiredChecks(requiredChecks);
  return requiredChecks;
}

function isStalePass(task: TaskRecord, latest: Evidence, now: number): boolean {
  const timestamp = Date.parse(latest.recordedAt);
  return (
    !Number.isFinite(timestamp) || timestamp > now || (task.schemaVersion === 1 && now - timestamp > 60 * 60 * 1_000)
  );
}

/** The skill that owns the persisted state; `ready` waits until the latest request authorizes implementation. */
function stageOf(task: TaskRecord): WorkflowPreflightResultV1["nextStage"] {
  if (task.status === "ready" && task.checkpoint === "ready") return "await";
  const owner = stageOwnerFor(task);
  return owner === undefined ? "stop" : (owner.slice("harnix-".length) as "plan" | "implement" | "verify" | "debug");
}
