# What a review must disclose

A review that lists only what was found hides how far the reading went. Every review carries the first two sections below; the third applies only when a second reviewer is used (none is required).

## Could-Not-Verify

List every requirement, path or behavior you could not judge and why (no access, no test, not run, out of scope). Keep the section even when empty and write "none" so the reader knows it was considered. An empty list is a claim: be able to say which checks and reads back it.

## Tried to disprove, found nothing

When a suspicion did not hold, say what you tried and what the code showed (the guard you found, the caller you traced, the test you ran). "No finding" without this line says only that nothing was seen; with it, the reader can repeat the attempt.

## Independent reviewer (only when a second reviewer is used)

A second reviewer, whether a subagent or another pass, receives the thesis under review and the evidence for it: the diff, the requirement, the test output. It does not receive the author's reasoning, the summary of why the change is fine, or a hypothesis to confirm; a reviewer handed a conclusion tends to confirm it. The reviewer lists findings and does not edit; one writer owns the artifact. If a reviewer finds nothing, ask the same question: what did it try?

## Four questions before a finding

Report a finding only when you can answer all four: (1) the exact `file:line`; (2) a concrete failure scenario (the input or state and the wrong result); (3) you read the surrounding code (callers, guards, tests); (4) it is defensible against the author's reply. A finding without a `file:line` is discarded; one that fails another answer is dropped or lowered.

A HIGH or CRITICAL finding also carries the code, the failure scenario and why the existing guard does not stop it; if one of the three is missing, lower its severity.

Do not report style, naming or magic numbers unless they cause a defect. No finding is a valid result: do not invent one to look thorough; the "tried to disprove" line above shows how far the reading went.

Verdicts, triage and evidence gaps stay in `finding-triage`; this note only adds what the review must disclose.
