# Delegating to a subagent

## Preamble to paste into the subagent prompt

```
Use `harnix repo-map --query`, `--refs <symbol>`, or `--outline <path> --symbol <name> --body` before reading whole files.
Stay read-only unless this brief asks for an edit.
Return verified facts as `file:line`, then inferences, then unknowns.
```

When the platform has a subagent tool, bulk collection MUST go to a subagent on the cheapest model the platform allows. Where it has none, or the collection is tiny (briefing costs more than doing it), do it yourself; never pretend a subagent ran.

## What goes to the subagent

Reading many files, searching, tracing calls, summarizing files or config, long check runs with a short summary, the collection pass of a review (candidate findings with `file:line`), a small isolated edit with a clear acceptance check. Tell it to try `harnix repo-map` (`--query`, `--refs`, `--outline <path> --symbol <name> --body`) before reading whole files.

## What stays with you

Architecture and trade-offs, ambiguous business rules, security-sensitive code, cross-module changes, root-cause debugging, concurrency and data design, grading and every final decision. Only you run `harnix workflow` writes, record evidence and commit; a subagent never does.

## Brief

Give: the objective, the paths in scope, constraints, the output format, and "read-only unless an edit is asked for". Do not add your own conclusion. Ask it to separate verified facts (with `file:line`), inferences, and unknowns. One focused delegation beats several overlapping ones.

## Specialized protocols

Research or scouting delegate: `harnix skill harnix-research --reference scouting-isolation`. Parallel members in worktrees: `harnix skill harnix-plan --reference epic-git`. Independent review lenses: `harnix skill harnix-review --reference multi-lens`.

## Verify before you use it

A subagent report is a hypothesis. Open the code behind every claim that drives a decision, drop what you cannot confirm, and say so. State confidence: high (source or a reproduced result), medium (reasoned inference), low (unverified). Never record an unverified claim as a decision, risk or learning.
