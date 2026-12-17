# Delegating to a subagent

## Preamble to paste into the subagent prompt

```
Use `harnix repo-map --query`, `--refs <symbol>`, or `--outline <path> --symbol <name> --body` before reading whole files.
Stay read-only unless this brief asks for an edit.
Return verified facts as `file:line`, then inferences, then unknowns.
```

Any prompt, brief or plan you write for another agent (a subagent, a later session, a teammate) names the first `harnix repo-map` command it should run: `--context <path>` (outline, dependents and tests of one file at once), `--changed <base>..<head>` (files and symbols a branch changed); without it the reader falls back to `grep` and `git show`.

When the platform has a subagent tool, bulk collection MUST go to a subagent on the cheapest model the platform allows. Where it has none, or the collection is tiny (briefing costs more than doing it), do it yourself; never pretend a subagent ran.

## What goes to the subagent

Reading many files, searching, tracing calls, summarizing files or config, long check runs with a short summary, the collection pass of a review (candidate findings with `file:line`), a small isolated edit with a clear acceptance check. Tell it to try `harnix repo-map` (`--query`, `--refs`, `--outline <path> --symbol <name> --body`) before reading whole files.

## What stays with you

Architecture and trade-offs, ambiguous business rules, security-sensitive code, cross-module changes, root-cause debugging, concurrency and data design, grading and every final decision. Only you run `harnix workflow` writes, record evidence and commit; a subagent never does.

## Brief

Give: the objective, the paths in scope, constraints, the output format, and "read-only unless an edit is asked for". Do not add your own conclusion. Ask it to separate verified facts (with `file:line`), inferences, and unknowns. One focused delegation beats several overlapping ones.

## Scout report

For a module read worth reusing, ask for one JSON object per module, and take file trees, symbols and references from `harnix repo-map`, not from the model:

```json
{"module":"","sourcePaths":[],"responsibilities":[],"dependencies":[],"entryPoints":[{"path":"","symbols":[]}],"facts":[{"claim":"","evidence":"path:line"}],"inferences":[],"unknowns":[],"confidence":"high|medium|low"}
```

`module` is a lowercase slug. `sourcePaths` lists every file read, dependencies included, at most 30. Every fact carries `path:line` inside `sourcePaths`; inferences and unknowns carry no evidence and stay in their own lists.

## Knowledge cache

Once you have checked the report against the source, pipe it into `harnix tool knowledge save`. It validates the report, masks secrets and writes `.harnix/cache/knowledge/<module>.json`: a git-ignored, rebuildable cache, never evidence, a decision or a task file. It adds the schema version, the time, the commit and a sha256 of every source file. `harnix tool knowledge list` marks each entry fresh, stale (a source changed or is gone) or invalid by comparing those hashes, without Git, and `harnix workflow --preflight` names them. For a stale entry read the source again and save again; `harnix tool knowledge remove <module>` drops one.

## Summary is a map

A summary is a map to the source, never a replacement. Before a decision rests on a fact, open its evidence with `harnix repo-map --outline <path> --symbol <name> --body`, even when the entry is fresh.

## Trying it

Compare 10 to 20 real tasks with and without a cheap scout: total tokens of both models, and the audit counters `mainBulkReads`, `repeatedReads` and `childRepoMapShare`. It pays only when the total falls and the answers stay as correct.

## Specialized protocols

Research or scouting delegate: `harnix skill harnix-research --reference scouting-isolation`. Parallel members in worktrees: `harnix skill harnix-plan --reference epic-git`. Independent review lenses: `harnix skill harnix-review --reference multi-lens`.

## Verify before you use it

A subagent report is a hypothesis. Open the code behind every claim that drives a decision, drop what you cannot confirm, and say so. State confidence: high (source or a reproduced result), medium (reasoned inference), low (unverified). Never record an unverified claim as a decision, risk or learning.
