import { epicIdPattern } from "src/core/epics/epic.js";
import {
  acceptanceCriterionKeys,
  blockerKeys,
  checkScopes,
  criterionStatuses,
  decisionKeys,
  evidenceResults,
  evidenceV2Keys,
  residualRiskKeys,
  taskIdPattern,
  taskModes,
  taskRecordFieldManifest,
  taskStatuses,
  validationCheckV2Keys,
  workflowCheckpoints,
} from "src/core/tasks/task.js";
import { briefFlagNames } from "./brief.js";
import { reasonConstraints } from "./reason-rules.js";

export interface WorkflowEnvelopeSchemaV1 {
  generator: "harnix";
  schemaVersion: 1;
  envelope: Record<string, string>;
  taskRecord: { required: string[]; optional: string[] };
  nested: {
    acceptanceCriteria: string[];
    validationPlan: string[];
    evidence: string[];
    blocker: string[];
    decisions: string[];
    residualRisks: string[];
  };
  exampleEnvelope: Record<string, unknown>;
  transports: Record<string, string>;
  /** Values and rules the validator enforces, so an envelope can be built right the first time. */
  constraints: {
    mode: string[];
    status: string[];
    checkpoint: string[];
    scope: string[];
    result: string[];
    criterionStatus: string[];
    taskId: string;
    epicId: string;
    sortedUniqueArrays: string[];
    checkCwd: string;
    checkBaseline: string;
    newCriterion: string;
    requiredCheck: string;
    envelope: string;
    idLists: string;
    brief: string[];
    /** Per action flag: whether `--reason` is required, optional (also after planning) or not accepted. */
    reason: Record<string, string>;
  };
}

/** The default `--schema`: everything except the per-flag transport prose, which costs most of the tokens. */
export type BriefWorkflowEnvelopeSchemaV1 = Omit<WorkflowEnvelopeSchemaV1, "transports"> & {
  transportsOmitted: string;
};

export function briefWorkflowEnvelopeSchema(): BriefWorkflowEnvelopeSchemaV1 {
  const { transports, ...rest } = workflowEnvelopeSchema();
  void transports;
  return { ...rest, transportsOmitted: "harnix workflow --schema --full prints the description of every flag." };
}

/** Read-only self-description so an agent can build a valid envelope before its first save fails. */
export function workflowEnvelopeSchema(): WorkflowEnvelopeSchemaV1 {
  return {
    generator: "harnix",
    schemaVersion: 1,
    envelope: {
      artifacts: "optional { prd?, plan?, design?, research?: { <safe>.md: text }, context? }",
      contractRevision:
        "optional { reason: 10-1000 characters }, accepted in the save that sets checkpoint replan on an unfinished task and revises unproven obligations",
      epic: "optional EpicRecord schema v1; when present, upserts .harnix/epics/<YYYY-MM>/<epic-id>/epic.json (a legacy flat layout is kept in place until migrated) and regenerates epic.md",
      epicMembers:
        "optional TaskRecord[] schema v3 in planning state; saved as non-active member tasks with matching epicId",
      task: "TaskRecord, required",
    },
    taskRecord: taskRecordFieldManifest(3),
    nested: {
      acceptanceCriteria: [...acceptanceCriterionKeys].sort(),
      validationPlan: [...validationCheckV2Keys].sort(),
      evidence: [...evidenceV2Keys].sort(),
      blocker: [...blockerKeys].sort(),
      decisions: [...decisionKeys].sort(),
      residualRisks: [...residualRiskKeys].sort(),
    },
    exampleEnvelope: {
      task: {
        generator: "harnix",
        schemaVersion: 3,
        id: "20261024-120000-example-task",
        title: "Example task title",
        mode: "lite",
        status: "planning",
        checkpoint: "planning",
        goal: "Example goal description",
        nonGoals: [],
        acceptanceCriteria: [
          {
            id: "ac-1",
            text: "Example acceptance criterion",
            status: "pending",
            evidenceIds: [],
          },
        ],
        relevantPaths: ["src/index.ts"],
        relevantSpecs: [],
        validationPlan: [
          {
            id: "chk-1",
            description: "Example check",
            command: "pnpm test",
            scope: "focused",
            required: true,
            criterionIds: ["ac-1"],
            inputs: ["src/**"],
          },
        ],
        evidence: [],
      },
    },
    constraints: {
      mode: [...taskModes],
      status: [...taskStatuses],
      checkpoint: [...workflowCheckpoints],
      scope: [...checkScopes],
      result: [...evidenceResults],
      criterionStatus: [...criterionStatuses],
      taskId: taskIdPattern.source,
      epicId: epicIdPattern.source,
      sortedUniqueArrays: ["validationPlan[].criterionIds", "validationPlan[].inputs"],
      checkCwd:
        'optional repository-relative POSIX path ("." is the root); traversal, absolute and drive-relative forms are rejected',
      checkBaseline: "optional { result?, classification?, authorizedBy?, scope? }; no other key",
      newCriterion: 'status "pending" with evidenceIds: [] on every criterion; criteria text is free-form',
      requiredCheck:
        "a required check needs non-empty criterionIds and inputs; every non-waived criterion is covered by one",
      envelope:
        "{ task, artifacts?, contractRevision?, epic?, epicMembers? }; the TaskRecord goes under task, never bare",
      idLists:
        "--criteria, --criterion, --evidence-ids and --check take ids separated by comma, plus or space (or repeat the flag)",
      brief: briefFlagNames(),
      reason: reasonConstraints(),
    },
    transports: {
      "--init-epic":
        "Create an epic and all its member tasks without JSON: --init-epic --title <epic title> --slug <english-kebab-case> [--goal <g> --mode lite|full --command <cmd> --input <glob,glob> --dry-run] --member '<title>|<english-slug>[|cwd=<dir>][|command=<cmd>]' (repeat, at least 2, in run order; cwd and command set that member's default check, command last). IDs take the clock prefix one second apart so members run in the order given; every member is a planning task with the default check from verify-plan, Lite unless --mode full (then the first member also gets prd.md and plan.md; --scaffold-docs writes the others' after it becomes active); the first member becomes active and the rest stay planning. --dry-run prints the plan and writes nothing; every problem (missing title, a member without a slug, one member only, duplicate slugs) is reported in one error with the corrected command. advisories in the result (also printed as notice: lines on stderr) carries the merge advice for three or more members that are all Lite, with how to choose Full (--mode full or --set-mode full), and names any other epic whose members are all still planning, because one request makes at most one epic; it never blocks the save.",
      "--scaffold-docs":
        "Write prd.md and plan.md of a Full task that is still planning, without JSON: --scaffold-docs [--prd-file <p>] [--plan-file <p>] [--force] [--task <id>]. With no file it generates both from the criteria and checks the task has now (every required check gets a [chk-id] checklist line); with a file only that document is written, from its UTF-8 text (BOM dropped, mojibake refused). A document that is empty or still the unedited scaffold is replaced; one with content of its own is kept and the call is refused with the hint --force, which replaces it. Nothing is written when any target is refused. A Lite task, or a task past planning, is refused with the corrected command.",
      "--init":
        "Create a valid v3 task and set it active: --init --title <t> [--mode lite|full --goal <g> --text <criterion> (repeat for more criteria) --with-check id=<id>;command=<cmd>;criteria=<ac-1+ac-2>;input=<glob+glob>[;scope=focused|full][;description=<text>][;cwd=<path>] (quoted; repeat for more required checks) --command <cmd> --input <glob,glob> --epic <epic-id> --follow-up <task-id> --cwd <package-dir> --no-activate --with-lint]; the command and inputs default from verify-plan (with --cwd, from that package: its test command, the check cwd and the input <package-dir>/**; the default input is ** and narrows to the src tree, the test tree, root manifests and root config, lock and solution files when the directory has both trees), and a check running the project test command is check-suite with scope full; --epic attaches an existing epic and --follow-up records followUpOf and inherits the parent's epic and paths; --no-activate creates the task without moving the active pointer (to add a member to an existing epic while another task is active); --with-lint also declares a required full-scope check-lint before check-suite from the project lint command (skipped with a notice when there is none or it contains --fix, --write or a formatter -w).",
      "--preflight":
        "Read-only routing metadata: clock, learning notes, check counts, active task and nextStage; baselineHint (one line) appears while implementing or verifying when the same suite was red in the last two finished tasks, asking for a user-authorized --set-baseline; retryHint (one fixed line) appears when the retry limit is why nextStage is stop; techniqueHint (one fixed line) appears beside suggestedTechniques and says to load each suggested skill with harnix skill <name> --raw; delegationHint (one fixed line) always appears and asks the cheapest-model subagent to do bulk collection with harnix skill harnix-plan --reference delegation.",
      "--snapshot": "Read-only input digest of one check (--snapshot --check <id>).",
      "--inspect":
        "Read-only view of the active workflow state; --inspect --task <task-id> reads another unfinished task without moving the active pointer.",
      "--save": "Full record plus artifacts. Required for obligations, artifacts and contract revisions.",
      "--transition":
        "Status and checkpoint only, read from the persisted record: --transition <status>/<checkpoint> [--dry-run] [--reviewed]. Entering ready/ready checks the plan content (placeholders, every criterion named in plan.md, a focused required check per criterion); a Full task also needs --reviewed after the ready-review, and --dry-run returns reviewChecklist for a Full task entering ready, for a ready target that has issues, or on any dry run with --checklist.",
      "--evidence":
        "Append exactly one evidence item from a stdin envelope, or from --check, --result, --summary and optional --exit-code, --artifact, --digest flags; add --criterion <ids> --met (with --result pass) to mark those criteria met in the same save by the rule of --criterion --met (every required check covering a criterion needs a fresh pass, the one just recorded counts), and nothing is written when that is refused.",
      "--criterion":
        "Mark criteria met from fresh passing evidence: --criterion <ids> --met [--evidence-ids <ids>]; or waive them with --criterion <ids> --waive --reason <why>, a guarded replan save after planning; schema v3 only.",
      "--migrate":
        "Migrate the active unfinished legacy v1/v2 task to schema v3; optional stdin { checks } supplies criterionIds and inputs.",
      "--run-check":
        "Run the declared command of one check between two input snapshots and record the outcome: --run-check <id> alone runs the declared command in the declared cwd, and a command after -- must equal it; a check that failed twice in a row is refused until its inputs change (a new input digest), a user-authorized --reset-breaker or --replace-check; a failing check returns a short failure summary as outputTail (also with --brief), a pass none, and the evidence never stores it; a failing run also keeps the whole output (last 64 KiB, colors, machine paths and secrets removed) in .harnix/tmp/check-logs/<id>.log, git-ignored, and returns its path as logPath, while a pass removes the older log; the evidence records the run time as optional durationMs (milliseconds, also in the result); a launcher error (no package.json, missing script, command not found) is reported as could not start and records no evidence.",
      "--run-checks":
        "Run every required check that is not passing (pending, stale or failed), focused before full and, inside a scope, the check with the shortest passing durationMs first (declaration order when any check in the scope has none), each with its declared command and cwd like --run-check, and stop at the first failure; prints { ran: [{ id, result, exitCode, durationMs }], remaining } and nothing is run when a check is at the circuit breaker or declares no command; a failing check also returns its short outputTail and its logPath, with or without --brief. It can start a finish batch with --criterion <ids> --met, --transition verifying/finishing and --finish (always in that order): an implementing task is first moved to verifying/verifying, the first failing check stops the batch (the result lists the steps skipped), and a task that is not in_progress or verifying is refused before any check runs.",
      "--set-check":
        "Add or update one validation check of the active v3 task from flags; after planning it needs --reason and makes the guarded replan save.",
      "--replace-check":
        "Retire a failed or unpassed required check and activate or declare a replacement check covering its criteria: --replace-check <old> <new> --reason <why> [--description --command --scope --input --criteria --cwd]; the replacement must differ from the retired check in command, inputs or cwd; schema v3 only.",
      "--set-criterion":
        "Rewrite the text of one acceptance criterion: --set-criterion <id> --text <text> [--reason <why>] [--task <task-id>]; free in planning, afterwards it needs --reason and makes the guarded replan save; when a check of the criterion recorded evidence, those passes turn stale and are rerun.",
      "--add-criterion":
        "Add one acceptance criterion from --text and cover it with the --check IDs, or with a new check declared in the same save: --with-check id=<id>;command=<cmd>;input=<glob+glob> (criteria defaults to the new criterion; repeatable); same --reason rule as --set-check.",
      "--add-decision": "Record one decision (--text, --rationale) on the active v3 task; review data, so no --reason.",
      "--add-risk":
        "Record one residual risk (--text, optional --severity and --mitigation, which is kept inside the risk text) on the active v3 task; review data, so no --reason.",
      "--remove-check":
        "Remove one check that never recorded evidence (--remove-check <id> [--reason <why>] [--task <task-id>]), for example a duplicate suite check; free in planning, afterwards it needs --reason and makes the guarded replan save; refused when the check recorded evidence (use --replace-check) or when a criterion would be left without a required check.",
      "--remove-decision":
        "Remove one decision while the task is in planning (--remove-decision <id> [--task <task-id>]); refused afterwards.",
      "--remove-risk":
        "Remove one residual risk (--remove-risk <id> [--task <task-id>]) from an unfinished task; review data, so no --reason.",
      "--remove-criterion":
        "Remove one acceptance criterion while the task is in planning and take it out of every check that covered it (--remove-criterion <id> [--task <task-id>]); refused afterwards, when a check of it recorded evidence, or when a required check would cover no criterion.",
      "--set-title":
        "Update the task title (--set-title <title> [--reason <why>] [--task <task-id>]); review data, so --reason is accepted for symmetry (10-1000 characters when given) and never required.",
      "--set-mode":
        "Raise a task still in planning from Lite to Full (--set-mode full [--task <task-id>]); criteria, checks, decisions and risks are kept and prd.md and plan.md come from --scaffold-docs. The same mode is a no-op with a notice:; a Full task is never lowered to Lite; a task past planning is refused with the hint to use checkpoint replan with --reason.",
      "--set-goal":
        "Update the task goal (--set-goal <goal> [--reason <why>] [--task <task-id>]); review data, so --reason is accepted for symmetry (10-1000 characters when given) and never required.",
      "--set-paths":
        "Replace the relevant paths and/or specs from repeatable --relevant-path and --relevant-spec flags; needs no reason.",
      "--batch":
        "Apply criteria, checks, decisions, risks and paths atomically from the stdin envelope { criteria?: [{ id, text?, status?, waiverReason?, checks? }], checks?: [{ id, description?, command?, cwd?, scope?, required?, criteria?, inputs? }], decisions?: [{ id, text, rationale }], risks?: [{ id, text, severity? }], paths?: { paths?, specs? }, reason? } in one save under the workflow lock; decision and risk ids must be new (severity defaults to low); changing criteria or checks follows --set-check, so after planning it needs reason (10-1000 characters); a field an item does not take is refused and nothing is saved; schema v3 only.",
      "--brief":
        "Print only id, status, checkpoint and updatedAt (preflight: without learning); the commands that accept it are listed in constraints.brief.",
      "--finish":
        "Terminal completion; accepts no body. With --brief it also returns learning { notes, captured, hint? } and, only when a file of the task (relevant paths or check inputs) that changed since HEAD (every such file when Git cannot answer, noted in the hint) shows a sign of a secret, secretAdvisory { files, findings: [{ path, rule }], hint } (at most 5, never a value; hint names .gitignore, narrower check inputs and harnix-secret-waiver; advice, it does not block).",
      "--cancel":
        "Terminal cancellation; the only cancellation transport. Add --task <task-id> to cancel another unfinished task (the active pointer is cleared only if it names that task). It accepts --brief for uniformity but always prints the cancelled record with its cancellation, so a script that adds --brief to every write does not fail here.",
      "--tick":
        "Mark checklist item(s) in plan.md as completed (- [x]): --tick <item> (item is a check id such as 'chk-3' matched exactly against its [chk-3] tag, a 1-based index among the still unchecked items, 'all', or a substring pattern); --brief omits the ticked item names.",
      "--learn":
        'Record one hand-authored learning candidate from stdin { "candidate": { id, statement, sourceTaskIds, evidenceIds } } (no --text or --rationale flags); needs an active verifying/finishing task whose required checks are fresh, and the candidate must cite its evidence. Without a stdin body, --add-decision or --add-risk on the active task is captured at --finish.',
    },
  };
}
