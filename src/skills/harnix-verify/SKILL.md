---
name: harnix-verify
description: Use when a Harnix task needs fresh compliance, correctness and security verification, evidence, and a safe finish or explicit cancellation.
metadata:
  version: "3.4.2"
---

# Verify and finish Harnix work

Evidence precedes claims. Verify compliance first, then quality and security; read every result and keep failures.

## Start

The guard and state rules are in the always-loaded Harnix block. Run `harnix workflow --preflight`; `nextStage: verify` is yours (also a `completed` or `cancelled` task whose pointer is not yet cleared). Evidence recorded by hand needs `harnix workflow --transition verifying/verifying` first. Only TaskRecord schema v3 tasks are verified: an unfinished legacy v1/v2 task goes to `harnix-plan` for migration first. Standalone review of code without a task is `harnix-review`.

## Load map

Load on demand with `harnix skill <name>`:

- Verification blind spots: `harnix skill harnix-verification-gap` detects weak assertions and false-success tests.
- Security and boundary review: `harnix skill harnix-security-lens` checks injection, path traversal and secret leakage.
- Database and schema safety: `harnix skill harnix-migration-safety` ensures rollback and data integrity.
- Runtime behavior of an API, CLI or page: `harnix skill harnix-exercise` runs it for real before its evidence is recorded (read the repo runbook first when `verify-plan` reports `runbook`); state `mode: full|partial|code-only` in the summary and add a residual risk when an observable criterion reached only `code-only`.
- Optional subagent for reading diffs or running one focused check: `harnix skill harnix-plan --reference delegation`.
- Finish and cancel: `harnix skill harnix-verify --reference finish-cancel`; before finishing a standalone Full task also run `harnix-review`.

## Stage 1: compliance

Read the request, goal and non-goals, PRD/plan, guides and the diff. A Full `plan.md` checklist must be 100% `[x]` (a Lite task has none). Evaluate real-world product impact and eliminate busywork: `harnix skill harnix-verify --reference so-what`. For every criterion identify the changed files, the observable behavior, the fresh evidence and the actual outcome; `met` only with evidence, `waived` only with a reason and authority. Check scope, migration and compatibility, user-owned content, public output and docs (documentation follows the project's own instructions and the task's scope; a project may require a documented checklist). Application schema migrations must include verified rollback/down procedures. A compliance defect stops here: code defects go to `harnix-debug`, requirement defects to a replan via `harnix-plan`.

## Stage 2: quality and security

Inspect check state once. Reuse a required pass whose `inputDigest` still matches; run affected tests first (discover via `harnix repo-map --tests <path>` or `harnix verify-plan --impact [path]`), then pending, failed, stale or affected checks, and the package suite; never run the same check twice for one digest in one request. Run every check that still needs it with the one command under Finish (focused first, suite last, stops at the first failure), or one check with `harnix workflow --run-check <id> -- <exe> [args...]` (for a manual or compound form you MUST load `harnix skill harnix-verify --reference evidence`). Read the full output and exit code. Recognize rationalizations that bypass real tests: `harnix skill harnix-verify --reference rationalizations`. Review correctness and regression coverage, meaningful tests, type/lint/build output, dependency direction, input/path/command/credential boundaries, atomicity and permissions, and cross-layer error flow. A focused pass never replaces a required full gate.

Only acceptance violations, required-gate failures and material correctness, security, data-loss or compatibility defects block completion; batch them, allow one remediation round, rerun only affected evidence. A second failure with the same check, digest and exit code stops automatic work. Low findings become `harnix workflow --add-risk`. If a failed check must be replaced with a focused or corrected check, use `harnix workflow --replace-check <old> <new> --reason "..."` to atomically retire the old failed check and activate the replacement with full criterion coverage.

A speed, memory or size claim: measure it with `harnix skill harnix-verify --reference performance`.

## Record

Append each result with `--run-check` or `--evidence --check <id> --result <r> --summary <t> --exit-code <n>`; mark criteria with `--criterion <ids> --met`; keep failed evidence. Stay `verifying` while anything required is failed, missing, stale or unread. If `--finish --brief` returns `secretAdvisory`, tell the user which files and rules (never a value) before anything is committed.

A suite that was already red before the task and outside its scope: ask the user to authorize it once with `harnix workflow --set-baseline <check-id> --result fail --classification pre-existing|environment --authorized-by user --scope "<why>"`, run the suite so its latest result is the red one, and prove the deliverable with a focused required check covering the same criteria; finish and `--criterion` then accept the pair. Never baseline a failure the task introduced. Editing a check while `verifying` (`--set-check`, `--replace-check`, `--add-criterion` with `--reason`) resumes at `verifying/verifying` without replaying ready.

## Finish

After both stages, record reusable lessons with `--add-risk` / `--add-decision`, then end the task: run `harnix workflow --run-checks --criterion <ids> --met --transition verifying/finishing --finish --brief`. It enters `verifying`, runs what is not fresh and finishes only when green (at `verifying/finishing` run `harnix workflow --finish --brief`). It recomputes every digest and captures learning; read `learning.captured` and act on `learning.hint` when it is 0; when it is above 0 tell the user they can review the notes with `harnix learning` (never promote, reject or retire one yourself). Finish never edits the product. Details, recovery and cancellation: `harnix skill harnix-verify --reference finish-cancel`.

Report the outcome first, then evidence, omitted checks and residual risks. Log line: `[task] <id/summary> | [tier] <autonomous|review-required|blocked> | [touched] <paths> | [verify] <exit-0-fresh>`. Technical recap: `harnix skill harnix-verify --reference technical-recap`. Packaged tools by stage: `harnix skill harnix-verify --reference tools`. For an epic member also report progress (`harnix epic <id>`) and recommend the next task; `review.md` holds the plain summary and Code impact. Never branch, commit, push or open a PR; before a commit show the diff and message and wait for approval.

## Workflow detail

`.harnix/workflow.md` is a lean sheet. Load one page only when its rule is not enough: routing and public commands `harnix skill harnix-verify --reference workflow-routing`; record, files and obligations `harnix skill harnix-verify --reference task-state`; every gate `harnix skill harnix-verify --reference gates`; the transport `harnix skill harnix-verify --reference agent-transport`; shell and encoding notes `harnix skill harnix-verify --reference cookbook-notes`; the complete command list `harnix skill harnix-verify --reference cookbook-commands`.
