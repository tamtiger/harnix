# Scenario dimensions

`verification-blindspots` probes one value at a time (empty string, zero, `NaN`). This reference looks one level up: which situations the feature will meet, and which of them no check names. Use it while drafting the validation plan or when judging whether a green suite really covers the criterion.

## How to use

1. Read the criterion and list who or what touches the behavior and what can go wrong around it.
2. Keep only the relevant dimensions below, usually three to five. A dimension with no honest example for this feature is skipped, not padded.
3. For each kept dimension write one scenario as input, state and expected result, then find the check that would fail if it broke. No such check means a gap: add the assertion or record the residual risk.
4. Stop when a full pass over the kept dimensions yields no scenario that is new (a variant of an earlier one is not new). Do not widen to dimensions you dismissed in step 2 just to look thorough.

## Dimensions

| Dimension | Ask | Example scenario |
| --- | --- | --- |
| User types | Who else can call this: another role, a first-time user, an automated caller? | A caller without the role gets the refusal, not an empty success. |
| Timing and concurrency | What if two calls overlap, repeat, arrive late or time out? | A retry after a timeout does not apply the change twice. |
| Scale | What changes at zero, one and a very large number of items, or at a page boundary? | An empty list and an exact page-size list both return the right shape. |
| State transitions | Where can the flow start, stop or resume out of order? | A run killed halfway resumes without redoing or losing finished work. |
| Error cascades | When a dependency is down, slow or half done, what is left behind? | A failed second write leaves no orphan from the first. |
| Authorization | Does each path check who may do it, including links, tokens and cross-origin calls? | An expired credential is rejected on the second call, not only the first. |
| Data integrity | Can duplicates, dangling references or mixed encodings get in or survive a change? | Re-importing the same file adds no second record. |
| Integration | What if the other side changes version, replays a message or answers wrongly? | A replayed event is ignored once its effect is stored. |
| Compliance | Does it log, keep or expose data it should not, and can a deletion request be honored? | A deleted account leaves no personal data in the logs. |
| Business rules | What do the domain's odd cases do: zero, negative, partial, limits? | A refund after a partial delivery returns the partial amount. |

## What it does not prove

A table of scenarios proves nothing by existing: only a check that fails when the scenario breaks counts. Name the claim each check leaves open and the scope it covered, as the skill's "What a check does not prove" step asks.
