# Brownfield navigation

Discipline for modifying existing codebases safely and predictably.

## 1. Respect local conventions

When editing an existing file or module, conform to the existing syntax, naming conventions, formatting, and structural idioms in that file, even if they differ from your personal preference or global style guides. Do not convert working code styles gratuitously.

Prefer a few user-approved exemplars to reading many files: when a matching guide in `.harnix/spec/guides/` or a rule in `.harnix/spec/learned.md` names a sample file (a canonical component, service or test), read that file and match its structure, naming and test rigor. Never pick a sample on your own authority; with none named, use the nearest file `harnix repo-map --query <text>` returns and say so.

Existing code is evidence of history, not of best practice: do not copy a pattern marked deprecated, legacy or obsolete, or one that contradicts a guide. Record dead code or a stale API you meet as a discovery (`harnix skill harnix-implement --reference discoveries`); do not clean it up outside the task.

## 2. Minimal surgical change

Confine modifications strictly to the lines and functions required to fulfill the frozen task obligation. Avoid opportunistic refactoring, sweeping renames, or unrelated cleanups that clutter git diffs and increase regression risk. Before a bulk edit (a rename or replacement that touches many files), list the number of files and the paths, and confirm that scope with the user when it is wider than the task paths; then change only that list.

## 3. Understand existing invariants

Before altering a routine, identify all callers, expected side effects, and implicit invariants. Read surrounding tests to understand why edge cases were written. If an existing behavior looks odd, apply Chesterton's Fence: understand why it was built before changing it. State the number of callers you found (`3 callers: a.ts, b.ts, c.ts`), not `update all call sites`. Search first, then read a window: find the hit with `harnix repo-map --refs` or `rg -n`, then read the lines around it, not the whole file.

## 4. Protect existing test coverage

Never disable, weaken, or comment out an existing test to make new code pass. If an existing test fails, either fix the regression in your implementation or, if the contract intentionally changed, document the contract revision explicitly.

## 5. Code hygiene and content rules

Strictly avoid anti-patterns when introducing or updating code:
- Never use debug prints (`System.out.print`, `Console.Write`, unformatted `console.log`); use structured loggers with parameterized templates.
- Always mask or hash personally identifiable information (PII) before emitting log records.
- Parameterize all database queries; never concatenate variables into raw SQL strings.
