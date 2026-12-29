import { ADD_CRITERION_HINT } from "src/core/workflow/criterion-checks.js";
import { FLAG_OWNERS, listed, ownerHint, ownerSuggestion } from "src/commands/workflow-flag-owners.js";
import { conflictHint } from "src/commands/workflow-error-hints.js";
import { EXACTLY_ONE_ACTION_MESSAGE, WORKFLOW_ACTIONS } from "src/core/workflow/actions.js";
import { BRIEF_ACTIONS, actionFlagName, briefFlagNames } from "src/core/workflow/brief.js";

export interface WorkflowFlags {
  inspect?: boolean;
  preflight?: boolean;
  init?: boolean;
  initEpic?: boolean;
  scaffoldDocs?: boolean;
  force?: boolean;
  member?: string[];
  batch?: boolean;
  save?: boolean;
  snapshot?: boolean;
  finish?: boolean;
  cancel?: boolean;
  learn?: boolean;
  evidence?: boolean;
  schema?: boolean;
  migrate?: boolean;
  runChecks?: boolean;
  setPaths?: boolean;
  met?: boolean;
  brief?: boolean;
  full?: boolean;
  dryRun?: boolean;
  required?: boolean;
  transition?: string;
  criterion?: string;
  waive?: boolean;
  runCheck?: string;
  setCheck?: string;
  setBaseline?: string;
  classification?: string;
  authorizedBy?: string;
  replaceCheck?: string | string[];
  resetBreaker?: string;
  epicOrder?: string | string[];
  addCriterion?: string;
  setCriterion?: string;
  addDecision?: string;
  addRisk?: string;
  removeDecision?: string;
  removeCheck?: string;
  removeCriterion?: string;
  removeRisk?: string;
  mitigation?: string;
  setTitle?: string;
  setMode?: string;
  setGoal?: string;
  tick?: string;
  file?: string;
  title?: string;
  task?: string;
  slug?: string;
  prdFile?: string;
  planFile?: string;
  mode?: string;
  goal?: string;
  check?: string;
  result?: string;
  exitCode?: string;
  summary?: string;
  digest?: string;
  evidenceIds?: string;
  description?: string;
  command?: string;
  scope?: string;
  criteria?: string;
  reason?: string;
  note?: string;
  text?: string | string[];
  withCheck?: string[];
  rationale?: string;
  severity?: string;
  artifact?: string[];
  input?: string[];
  relevantPath?: string[];
  relevantSpec?: string[];
  cwd?: string;
  followUp?: string;
  reviewed?: boolean;
  checklist?: boolean;
  epic?: string;
  activate?: boolean;
  withLint?: boolean;
  expectedTask?: string;
}

const SWITCH_ACTIONS = WORKFLOW_ACTIONS.filter((spec) => spec.kind === "switch").map((spec) => spec.name);
const VALUE_ACTIONS = WORKFLOW_ACTIONS.filter((spec) => spec.kind === "value").map((spec) => spec.name);

/** The steps a finish batch may hold, in the order they run. */
const BATCH_ORDER = ["runChecks", "criterion", "transition", "finish"] as const;
const BATCHABLE_ACTIONS = new Set<string>(BATCH_ORDER);

/** `--run-checks` starts a finish batch: it never stands in for the ready gate, the start of work or the finish checkpoint. */
function assertChecksBatch(flags: WorkflowFlags, selected: readonly string[]): void {
  if (selected.includes("transition") && flags.transition !== "verifying/finishing")
    throw new Error(
      "workflow --run-checks combines only with --transition verifying/finishing: the batch moves an implementing task to verifying itself, and ready or the start of implementation are never part of it.",
    );
  if (selected.includes("finish") && !selected.includes("transition"))
    throw new Error(
      "workflow --run-checks with --finish also needs --transition verifying/finishing (finish works only at the finishing checkpoint).",
    );
}

export function selectActions(flags: WorkflowFlags): string[] {
  const values = flags as Record<string, unknown>;
  const selected: string[] = SWITCH_ACTIONS.filter((name) => values[name] === true);
  for (const name of VALUE_ACTIONS) if (values[name] !== undefined) selected.push(name);

  if (selected.length === 0) {
    throw new Error(EXACTLY_ONE_ACTION_MESSAGE);
  }

  if (selected.length === 1) {
    return selected;
  }

  if (selected.includes("evidence")) {
    if (selected.length === 2 && selected.includes("criterion") && flags.met === true && flags.waive !== true)
      return ["evidence"];
    throw new Error(
      "workflow --evidence combines only with --criterion <ids> --met (one command records the pass and marks the criteria).",
    );
  }

  const nonBatchable = selected.filter((action) => !BATCHABLE_ACTIONS.has(action));
  if (nonBatchable.length > 0) {
    throw new Error(`${EXACTLY_ONE_ACTION_MESSAGE}\n${conflictHint(selected)}`);
  }

  if (selected.includes("criterion") && (flags.met !== true || flags.waive === true)) {
    throw new Error(
      flags.waive === true ? "workflow --criterion --waive runs on its own." : "workflow --criterion requires --met.",
    );
  }

  if (selected.includes("runChecks")) assertChecksBatch(flags, selected);

  if (selected.includes("transition") && selected.includes("finish")) {
    if (flags.transition !== "verifying/finishing") {
      throw new Error(
        "workflow action batching does not allow combining --transition with --finish unless transitioning to verifying/finishing.",
      );
    }
  }

  if (flags.dryRun === true) {
    throw new Error("workflow action batching does not support --dry-run.");
  }

  return BATCH_ORDER.filter((action) => selected.includes(action));
}

export function selectAction(flags: WorkflowFlags): string {
  const actions = selectActions(flags);
  return actions[0]!;
}

export function isEvidenceFlagsMode(action: string, flags: WorkflowFlags): boolean {
  if (action !== "evidence") return false;
  return (
    [flags.check, flags.result, flags.exitCode, flags.summary, flags.digest].some((value) => value !== undefined) ||
    listed(flags.artifact)
  );
}

const ID_FLAGS = [
  ["--add-criterion", "addCriterion", "--text <text>"],
  ["--set-criterion", "setCriterion", "--text <text>"],
  ["--add-decision", "addDecision", "--text <text> --rationale <why>"],
  ["--add-risk", "addRisk", "--text <text>"],
  ["--set-check", "setCheck", "--command <cmd> --criteria <ids> --input <globs>"],
  ["--set-baseline", "setBaseline", "--result <r> --classification <k> --authorized-by <who> --scope <s>"],
  ["--reset-breaker", "resetBreaker", "--reason <why>"],
  ["--remove-check", "removeCheck", "--reason <why>"],
  ["--remove-decision", "removeDecision", ""],
  ["--remove-criterion", "removeCriterion", ""],
  ["--remove-risk", "removeRisk", ""],
] as const;

/** `--add-decision --text …` makes commander take `--text` as the id; say what the id slot expects instead. */
function assertIdFlagValues(flags: WorkflowFlags): void {
  for (const [name, key, rest] of ID_FLAGS) {
    const value = flags[key];
    if (typeof value === "string" && (value.startsWith("-") || /\s/u.test(value)))
      throw new Error(
        `${name} takes an id (for example dec-1) before the other flags: ${name} <id>${rest === "" ? "" : ` ${rest}`}.\nGợi ý: cờ giá trị nhận token kế tiếp làm giá trị, nên đặt id ngay sau ${name}.`,
      );
  }
}

const SET_PATHS_HINT =
  "--set-paths nhận từng đường dẫn qua cờ lặp được: harnix workflow --set-paths --relevant-path <path> [--relevant-path <path>...] [--relevant-spec <path>].";
const OPERAND_HINT =
  "Chỉ --run-check nhận đối số (đặt sau dấu --); cờ giá trị nhận token kế tiếp làm giá trị, nên bỏ đối số thừa hoặc đặt id ngay sau cờ.";

/** The operand rejection; `--set-paths` names its own repeatable path flags because that is where operands are guessed. */
function operandMessage(action: string, operands: string[]): string {
  return `workflow does not accept operands: ${operands.join(" ")}\nGợi ý: ${action === "setPaths" ? SET_PATHS_HINT : OPERAND_HINT}`;
}

export function assertCommandShape(action: string, flags: WorkflowFlags, operands: string[]): void {
  assertIdFlagValues(flags);
  if (action !== "runCheck" && operands.length > 0) throw new Error(operandMessage(action, operands));
  if (flags.brief === true && flags.full === true)
    throw new Error("--brief and --full are mutually exclusive.\nGợi ý: Chọn một trong --brief hoặc --full.");
  if (flags.brief === true && !BRIEF_ACTIONS.has(action))
    throw new Error(
      `--brief is not supported for workflow ${actionFlagName(action)}; it works with ${briefFlagNames().join(", ")}.\nGợi ý: bỏ --brief khỏi lệnh này; các cờ hỗ trợ --brief được liệt kê ở trên.`,
    );
  if (flags.full === true && !BRIEF_ACTIONS.has(action))
    throw new Error(
      `--full is not supported for workflow ${actionFlagName(action)}; it works with ${briefFlagNames().join(", ")}.\nGợi ý: bỏ --full khỏi lệnh này; các cờ hỗ trợ --full được liệt kê ở trên.`,
    );
  if (action === "snapshot" && flags.check === undefined) throw new Error("workflow --snapshot requires --check <id>.");
  if ((action === "snapshot" || action === "evidence") && flags.check?.includes(","))
    throw new Error(`workflow ${actionFlagName(action)} takes one check id in --check, not a list: ${flags.check}.`);
  if (flags.check !== undefined && !["snapshot", "evidence", "addCriterion"].includes(action))
    throw new Error("--check requires workflow --snapshot, --evidence or --add-criterion.");
}

/** `--criterion` marks `--met` from evidence, or `--waive` with the reason that is stored on the criterion. */
function assertCriterionMark(flags: WorkflowFlags): void {
  if (flags.met === true && flags.waive === true)
    throw new Error("workflow --criterion takes --met or --waive, not both.");
  if (flags.waive !== true) {
    if (flags.met !== true) throw new Error("workflow --criterion requires --met.");
    if (flags.reason !== undefined) throw new Error("--reason goes with --criterion --waive only, not --met.");
    return;
  }
  if (flags.evidenceIds !== undefined) throw new Error("--evidence-ids goes with --criterion --met only, not --waive.");
  const length = flags.reason?.trim().length ?? 0;
  if (length < 10 || length > 1000)
    throw new Error("workflow --criterion --waive requires --reason (10-1000 characters).");
}

function assertActionRequirements(action: string, flags: WorkflowFlags): void {
  if (action === "criterion") assertCriterionMark(flags);
  if (action === "addCriterion") assertAddCriterion(flags);
  if (action === "replaceCheck" && flags.reason === undefined)
    throw new Error("workflow --replace-check requires --reason.");
  if (action === "setPaths" && flags.file === undefined && !listed(flags.relevantPath) && !listed(flags.relevantSpec))
    throw new Error(
      "workflow --set-paths requires --relevant-path and/or --relevant-spec, or --file with a { paths, specs } payload.",
    );
  assertOnePayloadForm(action, flags);
  if (isEvidenceFlagsMode(action, flags) && (!flags.check || !flags.result || flags.summary === undefined))
    throw new Error("workflow --evidence with flags requires --check, --result and --summary.");
}

function assertAddCriterion(flags: WorkflowFlags): void {
  const uncovered = flags.check === undefined && !listed(flags.withCheck);
  if (flags.text === undefined)
    throw new Error(
      `workflow --add-criterion requires --text${uncovered ? " and --check <check-id>" : ""}.\n${ADD_CRITERION_HINT}`,
    );
}

/** `--evidence` and `--cancel` take their payload from flags or from `--file`; a mix would drop one side silently. */
function assertOnePayloadForm(action: string, flags: WorkflowFlags): void {
  if (isEvidenceFlagsMode(action, flags) && flags.file !== undefined)
    throw new Error("workflow --evidence takes either --file <payload.json> or --check/--result/--summary, not both.");
  if (action !== "cancel") return;
  if (flags.reason !== undefined && flags.file !== undefined)
    throw new Error("workflow --cancel takes either --reason <text> or --file <payload.json>, not both.");
  if (flags.reason === undefined && flags.authorizedBy !== undefined)
    throw new Error(
      "workflow --cancel uses --authorized-by only together with --reason <text>; a --file payload carries its own authorizedBy.",
    );
}

export function assertFlagGroups(
  action: string,
  flags: WorkflowFlags,
  activeActions: readonly string[] = [action],
): void {
  if (action === "learn" && (flags.text !== undefined || flags.rationale !== undefined))
    throw new Error(
      "--learn reads a JSON { candidate: { id, statement, sourceTaskIds, evidenceIds } } from stdin and takes no --text or --rationale; " +
        "for a lesson without a stdin body use --add-decision or --add-risk on the active task (finish captures them).",
    );
  for (const owner of FLAG_OWNERS)
    if (owner.isSet(flags) && !owner.actions.some((a) => activeActions.includes(a)))
      throw new Error(`${owner.name} requires ${ownerHint(owner)}.\nGợi ý: ${ownerSuggestion(owner)}`);
  if (action === "transition" && flags.task !== undefined && flags.dryRun !== true)
    throw new Error(
      "--task works with workflow --transition only together with --dry-run (a state change acts on the active task).\n" +
        'Gợi ý: thêm --dry-run để kiểm tra task khác, hoặc bỏ --task: để đổi trạng thái một task khác, chạy "harnix resume <id> --force" rồi --transition trên task đang active.',
    );
  assertTextFlags(action, flags);
  assertActionRequirements(action, flags);
  assertNoteFlags(action, flags);
}

function assertTextFlags(action: string, flags: WorkflowFlags): void {
  if (action !== "init" && Array.isArray(flags.text))
    throw new Error("--text may repeat only with workflow --init; pass it once.");
  if (action === "setCriterion" && flags.text === undefined)
    throw new Error("workflow --set-criterion requires --text.");
}

function assertNoteFlags(action: string, flags: WorkflowFlags): void {
  if (action === "epicOrder" && [flags.epicOrder].flat().length === 0)
    throw new Error("workflow --epic-order requires <epic-id> followed by the task ids in run order.");
  if (
    action === "setBaseline" &&
    [flags.result, flags.classification, flags.authorizedBy, flags.scope].includes(undefined)
  )
    throw new Error(
      'workflow --set-baseline requires --result, --classification, --authorized-by and --scope.\nGợi ý: harnix workflow --set-baseline <check-id> --result pass|fail --classification pre-existing|introduced|environment|unknown --authorized-by user --scope "<phạm vi được duyệt>".',
    );
  if (action === "addDecision" && (flags.text === undefined || flags.rationale === undefined))
    throw new Error(
      'workflow --add-decision requires --text and --rationale.\nGợi ý: harnix workflow --add-decision <id> --text "<quyết định>" --rationale "<vì sao>".',
    );
  if (action === "addRisk" && flags.text === undefined) throw new Error("workflow --add-risk requires --text.");
  if (flags.severity !== undefined && !["low", "medium", "high"].includes(flags.severity))
    throw new Error("--severity must be low, medium or high.");
}
