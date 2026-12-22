---
name: harnix-implement
description: Use when an authorized Harnix task is ready or in progress, or a small direct change needs test-first implementation, refactoring, release preparation or technical-feedback handling.
metadata:
  version: "2.49.0-dev.2"
---

# Implement with evidence

Review before coding, prove the behavior with a failing test, make the smallest coherent change, leave resumable evidence.

## Start

The guard and state rules are in the always-loaded Harnix block. For a tracked task run `harnix workflow --preflight`; `nextStage: implement` is yours. A `ready` task needs the latest request to authorize implementation; then `harnix workflow --transition in_progress/implementing` before the first product edit. A direct Bypass change has no task: skip the task steps, keep the TDD and verify rules, and report the commands you ran.

A blocked task: read its blocker, resolve it or report the exact condition, then continue at its resume status. Route every reproducible failure to `harnix-debug`. A transition can carry advisories (`notice:` on stderr, `advisories` in `--dry-run`): product files changed before `in_progress`, drafts older than the code, a `code-only` run with no risk; they never block, so read and act on them.

## Load map

- **Active Trigger (.NET / C# Microservices):** When implementing .NET microservices, DDD layering, Kafka event publishing/consumption or NSubstitute mocks, MUST load `harnix skill harnix-implement --reference dotnet-microservices`.
- Complex bugfix preserving behavior: `harnix skill harnix-bugfix-preserve` builds test specifications to protect working contracts.
- Schema/contract evolution: `harnix skill harnix-migration-safety` guards data and compatibility.
- Behavior a caller observes (API, CLI, page): `harnix skill harnix-exercise` proves it by running it and records the evidence (read the repo runbook first when `verify-plan` reports `runbook`); a defect the user reported gets a regression test through that real path, not only a model-level test.
- Bulk reading or search when the platform has a subagent tool: MUST read `harnix skill harnix-plan --reference delegation` and delegate it to the cheapest model (without one, do it yourself).
- Server, busy port, large or office file: `harnix skill harnix-verify --reference tools`.
- Review timing: a standalone task gets `harnix-review` right after implementation, before finish; an epic once, after its last member (`harnix skill harnix-verify --reference workflow-routing`).

## Review the plan

Read the task artifacts, the matching `.harnix/spec/guides/`, confirmed commands in `.harnix/spec/project-facts.md`, custom project skills in `.harnix/spec/skills/` (or `harnix skill --all`), the affected code and tests, and the current diff. Confirm no material decision is open, every named file or interface exists or is created, each slice has a RED and a focused GREEN command, and the checklist is ordered and unchecked. A new finding during implementation MUST be sorted into one of four tiers first (`harnix skill harnix-implement --reference discoveries`). A critical gap is not coded around: set checkpoint `replan` (a flag edit with `--reason`) and hand back to `harnix-plan`. Before `grep -r` for a symbol or a second `sed -n` on one file, run `harnix repo-map --refs <symbol> [--path <path>]` (call sites) or `--outline <path> --symbol <name> --body` (that symbol's own lines, secrets hidden; add `--format compact` for a short list); `--query <text>`, `--impact <path>` and `--tests <path>` find files and the tests to run. They are navigation hints: verify the source yourself. Before editing an existing file you MUST load `harnix skill harnix-implement --reference brownfield` (local conventions, isolated changes).

## RED, GREEN, REFACTOR per behavior

1. **RED:** one focused test of real behavior. Run it and see it fail for the intended reason (not a setup crash, not a rename of a passing test). A test that passes at once proves nothing.
2. **GREEN:** the minimal implementation of the frozen contract. Run the affected tests (use `harnix repo-map --tests <path>` or `harnix verify-plan --impact [path]` to identify them), then neighboring tests and the package suite. Fix production code when the contract is right; never bend the test.
3. **Evidence:** for a schema v3 required check run `harnix workflow --run-check <id> -- <exe> [args...]` (snapshots the inputs before and after, records the outcome). Detail: `harnix skill harnix-verify --reference evidence`.
4. **REFACTOR** only while green, run the project's formatter, then its lint command on the changed files (commands from `harnix verify-plan` or `.harnix/spec/project-facts.md`), then rerun the focused checks.

Prose-only wording, generated snapshots and trivial wiring may skip RED: record why and use the strongest alternative (schema validation, parity, typecheck, build, focused integration test).

## Track progress

After each slice and its focused evidence tick its `- [ ]` to `- [x]` in `plan.md` using `harnix workflow --tick <chk-id|all>` (an id such as `chk-3` matches the exact `[chk-3]` tag; a bare number counts only unchecked items and shifts) (Full tasks; a Lite task has none and its progress is the persisted checks; running `harnix workflow --run-check` or `--evidence` automatically ticks items tagged with `[<chk-id>]` when the check passes). The Full checklist must be 100% before `harnix workflow --transition verifying/verifying`. Record reusable lessons as you learn them: `harnix workflow --add-risk <id> --text <t>` / `--add-decision`.

## Release preparation

Release-visible changes follow the version policy: a standalone task bumps the patch, a member of an epic bumps the pre-release `X.Y.0-dev.N`, the last member in epic order closes the epic with the minor release (a major only for a frozen-contract break); you bump, during implementation. Bump the package version at most once with the project's own version command (named in its instructions) and amend the same changelog entry; regenerate managed output when its canonical input changes. Do this before verifying: finish never edits the product.

## Documentation synchronization

- **Project documentation:** after implementation and before `verifying`, synchronize the documentation the change affects (README, agent instructions, templates, skills, specs) when the project's instructions or the task require it; a project may keep its own checklist in a project skill (`harnix skill --all`).
- **Otherwise:** documentation updates follow the task's explicit scope and requirements (e.g. updating docs only when asked or when modifying public interfaces).

## Feedback and stop conditions

Reviewer or user feedback is a hypothesis: read all of it, verify it against the code and contract, apply one item at a time, push back with evidence; when feedback arrives you MUST load `harnix skill harnix-implement --reference feedback`. Stop and route on a new product or compatibility decision, a plan that contradicts evidence, a missing dependency or authority, a repeated unexplained failure, or a change that would overwrite user-owned content.

## Exit

- Resumable partial work: stay `in_progress` and report the checkpoint.
- Confirmed defect: `harnix-debug`. Requirement gap: replan via `harnix-plan`.
- Implementation and focused checks done: `--transition verifying/verifying`, hand to `harnix-verify`.

Before showing proposed commits, review diffs and structure messages: `harnix skill harnix-implement --reference commit-hygiene`. Never branch, commit, push or open a PR on your own; before a commit run `git branch --show-current`, never pipe `git checkout`, show the diff and message and wait for approval.
