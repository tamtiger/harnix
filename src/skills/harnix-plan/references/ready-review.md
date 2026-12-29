# Ready self-review

Run every item before `ready`; if one fails keep the current planning status, use checkpoint `replan` for a previously prepared task, and report the exact gap.

- **Decisions:** no unresolved material decision is disguised as an implementation step.
- **Wording:** write the user's language as a native would. Keep familiar technical terms in English (asset, UI, cache), keep status and severity values in English (BLOCKER, MAJOR, MINOR, met, pending), translate nothing word for word, use no private label ("Task 3A"), put mechanism in `plan.md`, not in a criterion. Every check has a description and an epic a goal of its own.
- **Criteria:** every criterion is atomic: one behavior, one result observable from outside the code, a threshold beside every quantitative word ("fast", "large"), no internal name where the user-visible effect can be stated, one actor. Split a criterion that joins two behaviors.
- **Done means:** each criterion ends in an observable state (what a command or a user sees), cleanup included: temporary files, flags, branches and processes are gone; `implemented` is not a state.
- **Assumptions:** list each assumption in `prd.md` as `validated` (checked this session), `assumed` (from context or memory, unchecked) or `unknown`, with its impact if wrong. An `unknown` of high impact becomes a decision, a check or a blocker before `ready`.
- **Coverage:** every requirement maps to an implementation slice and a validation check; the project-level suite check runs the project's test command from `harnix verify-plan` (a command that runs only part of the tests is rejected).
- **Review focus:** every input or failure kind the spec implies (empty, boundary, malformed, repeated, unauthorized) is assigned to a named test; one with no test is a gap, not an assumption.
- **Static tools:** what a tool can verify is a check, not a review comment: when `harnix verify-plan` lists a read-only lint or typecheck command, a required check runs it (`--init --with-lint`, or `--with-check` with `scope=full`); never one that rewrites files.
- **Contracts:** field names, enums, inputs, outputs, errors, precedence, migration and ownership are exact where they affect implementation.
- **Placeholders:** no `TBD`, `TODO`, "handle appropriately", "similar to above", unnamed type or deferred choice that could change the implementation.
- **Consistency:** PRD, plan, research, task record and repository instructions do not contradict each other.
- **Context freshness:** if continuation reported `contextDrift: stale`, complete context reselection first.
- **Premortem:** name what would most likely make this plan fail and the check or criterion that would catch it; add one when none would.
- **Scope:** small enough to implement and verify without mixing independent products.
- **Worktree:** unrelated and user-owned changes are identified and their preservation is explicit.
- **Tracking:** the task name is a readable hyphenated slug; the Full checklist maps one-to-one to the ordered slices and starts unchecked.
- **Artifacts:** a Full task has non-empty `prd.md` and `plan.md`, and the plan has at least one `- [ ]` item (the only checks the ready gate makes on them).
- **Commit discipline:** before any commit, show the changes and message and wait for approval.

End the summary you present at `await` with "Điều bạn có thể chưa biết": what the user may not know yet (high-impact `assumed` or `unknown` items, side effects, residual risks); write `None` when there is nothing. If the user wants to read the plan in a browser, or it is long, offer `harnix tool review-page` in one line; run it only when they say yes.

A plan may begin with a contract-freeze slice only when it resolves implementation detail, not an undecided product contract.

## What the CLI checks for you

When a task enters `ready/ready`, `harnix workflow --transition` and `--save` reject: hard placeholder tokens (`TBD`, `TODO`, `FIXME`, `???`, `<placeholder>`) in a Full `prd.md` or `plan.md` outside code spans and fences (the issue names `file:line`); a criterion id that `plan.md` never names; a criterion with no required `focused` check (the full-scope suite check does not count; a Lite task only gets an advisory). Soft deferral phrases are advisories. A Full task must also pass `--reviewed` after you run this review; without it the command prints this checklist and what it found, and `--dry-run` returns it as `reviewChecklist` (for a Full task; `--checklist` adds it for any target). The rest of this review stays yours: the CLI cannot judge decisions, contracts or scope.
