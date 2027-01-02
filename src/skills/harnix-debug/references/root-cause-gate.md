# Root-cause gate

Fill these six items before you change any code. Write them in your reply or the task's research; an item you cannot fill means the root cause is not found yet.

1. **Symptom:** the exact message, output or behavior.
2. **Reproduction:** the command, input and environment that show it.
3. **Expected versus actual:** what should happen and what does.
4. **Cause:** the defect at `file:line`, with the evidence that points to it. Is the bad state allowed to exist? If not, fix what produces it: a guard, retry or swallowed error only hides it.
5. **Why now:** the change, input or environment that made it appear (a bug that always existed needs the reason nobody hit it).
6. **Blast radius:** the other callers or paths that share the cause.

## Prove the regression test

After the fix, undo the fix in the working tree, run the regression test and see it fail, then restore the fix and see it pass. A test that stays green without the fix proves nothing about the fix.

## A timeout is not a pass

A check that timed out is unverified: record it as skipped or unverified, never as a pass, then rerun it narrower or with more time before you rely on it.

Hypotheses and rivals stay in `feedback-loop` and `rival-hypotheses`; this gate only decides when you may start fixing.
