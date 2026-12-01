# Delegating to a subagent

Optional token saver. Where the platform has no subagent, or the work is small, do it yourself; never pretend a subagent ran.

## What to delegate

Reading, searching, tracing calls, summarizing files or config, a light first-pass review, a small isolated edit with a clear acceptance check. Use a cheaper model for it when the platform lets you choose. Do not delegate when briefing costs more than doing it.

## What stays with you

Architecture and trade-offs, ambiguous business rules, security-sensitive code, cross-module changes, root-cause debugging, concurrency and data design, and every final decision.

## Brief

Give: the objective, the paths in scope, constraints, the output format, and "read-only unless an edit is asked for". Do not add your own conclusion. Ask it to separate verified facts (with `file:line`), inferences, and unknowns. One focused delegation beats several overlapping ones.

## Specialized protocols

Research or scouting delegate: `harnix skill harnix-research --reference scouting-isolation`. Parallel members in worktrees: `harnix skill harnix-plan --reference epic-git`. Independent review lenses: `harnix skill harnix-review --reference multi-lens`.

## Verify before you use it

A subagent report is a hypothesis. Open the code behind every claim that drives a decision, drop what you cannot confirm, and say so. State confidence: high (source or a reproduced result), medium (reasoned inference), low (unverified). Never record an unverified claim as a decision, risk or learning.
