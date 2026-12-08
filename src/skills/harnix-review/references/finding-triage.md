# Finding triage

Triage each candidate finding before it is reported, whether it comes from you, a lens or a subagent (no subagent is required).

## Try to disprove it

Ask: is the input already validated upstream; does an authentication or authorization guard cover the path; does the framework default make it safe; is the code dead or test-only; does another control compensate? Quote the evidence for each answer.

Verdict: **CONFIRMED** (no disproof holds), **DISPROVED** (drop it and say why), **DOWNGRADED** (real but lower severity; state the new one and the reason).

## One destination

Each confirmed finding has one destination: a defect goes back to `harnix-implement`; a missing decision goes to replan; missing evidence goes to research or a check; work that blocks nothing becomes a follow-up task or `--add-risk`.

## Evidence gaps

A requirement with no quoted evidence is `Not assessed`, never `Pass`; list it with what would assess it.

## Spec check: EXTRA and WARN

When you compare the change with its spec or criteria, mark work no requirement asks for as **EXTRA** and behavior that meets a requirement but carries a risk as **WARN**. Tell the user about EXTRA work; never remove it yourself.

## Rounds and verifiers

Each re-review round uses a fresh reviewer with no memory of earlier rounds, given only the diff, the requirement and an objective PASS or FAIL rule per criterion (an observable result such as a command's exit code). A verifier is asked to try to disprove a finding or a fix, not told it is probably right; "looks fine" without evidence is `Not assessed`.

## Clarifying questions

Collect every clarifying question in one batch before fixing anything; do not interleave questions with edits.
