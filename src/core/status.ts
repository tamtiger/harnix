import type { ContextDrift } from "./context/context.js";
import type { TaskMode, TaskRecord, TaskStatus, WorkflowCheckpoint } from "./tasks/task.js";
import type { GitContext } from "src/utils/git.js";
import { inspectRequiredChecks, type RequiredCheckState } from "./verification/check-report.js";

export type { RequiredCheckState } from "./verification/check-report.js";

export type StatusNextActionCode =
  | "resolve-blocker"
  | "replan-context"
  | "complete-planning"
  | "begin-implementation"
  | "continue-implementation"
  | "run-verification"
  | "finish-task"
  | "finalize-task"
  | "no-active-task";

export interface StatusNextAction {
  code: StatusNextActionCode;
  message: string;
}

export interface StatusAttention {
  code: "context-stale" | "required-check-failed" | "required-check-stale" | "suite-check-invalid";
  count: number;
  /** Why, for the codes that need more than a count (the suite gate problem). */
  detail?: string;
}

export interface StatusProgress {
  acceptance: { met: number; waived: number; pending: number; total: number };
  requiredChecks: { passed: number; failed: number; stale: number; pending: number; total: number };
}

export interface StatusActiveTask {
  id: string;
  mode: TaskMode;
  status: TaskStatus;
  checkpoint: WorkflowCheckpoint;
  progress: StatusProgress;
  context: {
    state: ContextDrift["state"];
    changeCount: number;
    selectionChangeCount: number;
  };
}

export interface StatusEpicContext {
  id: string;
  title: string;
  nextTask: {
    id: string;
    status: string;
    title?: string;
  } | null;
  resumeCommand: string;
  taskIndex?: number | undefined;
  totalTasks?: number | undefined;
  completedTasks?: number | undefined;
}

export interface HarnixStatusResultV1 {
  generator: "harnix";
  schemaVersion: 1;
  activeTask: StatusActiveTask | null;
  nextAction: StatusNextAction;
  attention: StatusAttention[];
  epicContext?: StatusEpicContext;
  git?: GitContext;
}

const nextActionMessages: Record<StatusNextActionCode, string> = {
  "resolve-blocker": "Resolve the active task blocker.",
  "replan-context": "Replan and reselect stale task context.",
  "complete-planning": "Complete planning and pass the ready gate.",
  "begin-implementation": "Begin the approved implementation.",
  "continue-implementation": "Continue the active implementation.",
  "run-verification":
    "Run or repair the required verification checks. One command runs them and finishes if all pass: harnix workflow --run-checks --criterion <ids> --met --transition verifying/finishing --finish --brief (it stops at the first failing check).",
  "finish-task":
    "Finish and archive the verified task: harnix workflow --criterion <ids> --met --transition verifying/finishing --finish --brief.",
  "finalize-task": "Retry terminal task finalization.",
  "no-active-task": "No active task; classify the next request.",
};

export function createNoActiveStatus(epicContext?: StatusEpicContext): HarnixStatusResultV1 {
  const base = result(null, "no-active-task", []);
  return epicContext === undefined ? base : { ...base, epicContext };
}

export function createActiveStatus(
  task: TaskRecord,
  contextDrift: ContextDrift,
  requiredCheckStates: readonly RequiredCheckState[],
  epicContext?: StatusEpicContext,
): HarnixStatusResultV1 {
  const acceptance = countAcceptance(task);
  const requiredChecks = countChecks(requiredCheckStates);
  const activeTask: StatusActiveTask = {
    id: task.id,
    mode: task.mode,
    status: task.status,
    checkpoint: task.checkpoint,
    progress: { acceptance, requiredChecks },
    context: {
      state: contextDrift.state,
      changeCount: contextDrift.changes.length,
      selectionChangeCount: contextDrift.selectionChanges.length,
    },
  };
  const attention: StatusAttention[] = [];
  const contextChangeCount = contextDrift.changes.length + contextDrift.selectionChanges.length;
  if (contextDrift.state === "stale") attention.push({ code: "context-stale", count: contextChangeCount });
  if (requiredChecks.failed > 0) attention.push({ code: "required-check-failed", count: requiredChecks.failed });
  if (requiredChecks.stale > 0) attention.push({ code: "required-check-stale", count: requiredChecks.stale });
  const base = result(activeTask, nextAction(task, contextDrift, requiredChecks), attention);
  return epicContext === undefined ? base : { ...base, epicContext };
}

export async function inspectRequiredCheckEvidence(
  projectRoot: string,
  harnixRoot: string,
  task: TaskRecord,
  now = Date.now(),
): Promise<RequiredCheckState[]> {
  return (await inspectRequiredChecks(projectRoot, harnixRoot, task, now)).map((inspection) => inspection.state);
}

function result(
  activeTask: StatusActiveTask | null,
  code: StatusNextActionCode,
  attention: StatusAttention[],
): HarnixStatusResultV1 {
  return {
    generator: "harnix",
    schemaVersion: 1,
    activeTask,
    nextAction: { code, message: nextActionMessages[code] },
    attention,
  };
}

function countAcceptance(task: TaskRecord): StatusProgress["acceptance"] {
  const progress = { met: 0, waived: 0, pending: 0, total: task.acceptanceCriteria.length };
  for (const criterion of task.acceptanceCriteria) progress[criterion.status] += 1;
  return progress;
}

function countChecks(states: readonly RequiredCheckState[]): StatusProgress["requiredChecks"] {
  const progress = { passed: 0, failed: 0, stale: 0, pending: 0, total: states.length };
  for (const state of states) progress[state] += 1;
  return progress;
}

function nextAction(
  task: TaskRecord,
  contextDrift: ContextDrift,
  checks: StatusProgress["requiredChecks"],
): StatusNextActionCode {
  if (task.status === "blocked") return "resolve-blocker";
  if (contextDrift.state === "stale") return "replan-context";
  if (task.status === "planning" || task.checkpoint === "replan") return "complete-planning";
  if (task.status === "ready") return "begin-implementation";
  if (task.status === "in_progress") return "continue-implementation";
  if (task.status === "verifying") {
    if (checks.failed + checks.stale + checks.pending > 0) return "run-verification";
    return "finish-task";
  }
  return "finalize-task";
}

export interface StatusSummaryResultV1 {
  readonly generator: "harnix";
  readonly schemaVersion: 1;
  readonly summary: string;
  readonly activeTask: {
    readonly id: string;
    readonly stage: string;
    readonly criteria: string;
    readonly checks: string;
  } | null;
  readonly nextAction: StatusNextActionCode;
  readonly epicContext?: StatusEpicContext;
}

export function summarizeStatus(status: HarnixStatusResultV1): StatusSummaryResultV1 {
  if (!status.activeTask) {
    return {
      generator: "harnix",
      schemaVersion: 1,
      summary: "No active task.",
      activeTask: null,
      nextAction: status.nextAction.code,
      ...(status.epicContext ? { epicContext: status.epicContext } : {}),
    };
  }
  const task = status.activeTask;
  const stage = `${task.status}/${task.checkpoint}`;
  const criteria = `${task.progress.acceptance.met}/${task.progress.acceptance.total} met`;
  const checks = `${task.progress.requiredChecks.passed}/${task.progress.requiredChecks.total} passed`;
  const epicPart =
    status.epicContext?.taskIndex !== undefined && status.epicContext?.totalTasks !== undefined
      ? ` (Epic ${status.epicContext.id} [${status.epicContext.taskIndex}/${status.epicContext.totalTasks}])`
      : "";
  const summary = `Task ${task.id}${epicPart}: ${stage}. Criteria: ${criteria}. Checks: ${checks}. Next: ${status.nextAction.code}`;

  return {
    generator: "harnix",
    schemaVersion: 1,
    summary,
    activeTask: {
      id: task.id,
      stage,
      criteria,
      checks,
    },
    nextAction: status.nextAction.code,
    ...(status.epicContext ? { epicContext: status.epicContext } : {}),
  };
}
