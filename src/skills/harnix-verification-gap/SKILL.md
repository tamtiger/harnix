---
name: harnix-verification-gap
description: Use when evaluating whether a test suite, verification plan or review scope has hidden gaps, false-success blind spots or unverified requirements.
metadata:
  version: "3.4.2"
---

# Verification gap analysis

Identify what existing tests claim to verify versus what is actually proven by code execution and assertions.

## Evidence and Rationale

Automated tests and agent self-evaluations frequently exhibit false success when assertions are loose, tautological, or bypassed through mocks that mask runtime assumptions. A systematic verification-gap review exposes blind spots before implementation is declared complete.

## When to use

- In planning: when drafting the validation plan to ensure every non-waived criterion has an unambiguous, falsifiable check.
- In review/verification: when judging test coverage beyond raw line counts to ensure acceptance criteria are genuinely exercised.
- When evaluating flaky or unexpectedly passing suites where behavior should have failed.

## Focus areas

1. **Assertion strength**:
   - Check if assertions test exact outputs or merely check for non-null/truthy values.
   - Detect tautologies: tests that assert `true === true` or test mocked behavior against the mock definition rather than production logic.
   - Ensure negative conditions and error codes are explicitly asserted, not just "an error was thrown".

2. **Mock fidelity**:
   - Identify over-mocking: mocks that return pre-cooked answers for the exact logic under test.
   - Verify that boundary interfaces (filesystem, network, process runner, time) have realistic contracts and error behaviors.

3. **Requirement traceability**:
   - Map each acceptance criterion to specific test cases and verify the test fails if the criterion is broken.
   - Look for omitted combinations: concurrent access, empty states, boundary values, invalid encoding.

4. **Integration boundary**:
   - Check whether unit passes leave cross-component wiring untested.
   - Ensure suite gates cover real artifacts without relying on in-memory mock short-circuits.

5. **Adversarial challenge**:
   - Actively challenge solutions and assertions from an adversarial perspective (no mandatory subagents required).
   - Attack assumptions: attempt to find malicious payloads, unhandled edge conditions, extreme boundaries or concurrent mutations that break the invariant.
   - Formulate edge-case counterexamples before accepting a passing status.

6. **Floor guard and anti-moving goalposts**:
   - Verify that test assertions, criteria, or constraints are never weakened, relaxed, or skipped to make a failing suite pass.
   - Check git diff for removed assertions, widened regexes, softened error checks, or deleted test files.
   - Also a floor drop: a longer timeout, more retries or a lower threshold; a regenerated snapshot that no intended change explains; product code that branches on the test environment.
   - Guard the baseline floor: any change that lowers the verification bar must be flagged and rejected immediately.

7. **What a check does not prove**:
   - For each check name the claim it leaves open (a passing unit test does not prove the packaged artifact works) and write its scanned scope: the files, inputs or sample it actually covered. A clean result over a sample is not a result over the whole.
   - A skipped check, a run that executed zero tests, or a filter that matched nothing is not a pass; call it unverified.
   - For a critical state machine, concurrency or money path, name the property examples cannot prove; suggest a property-based test (`harnix skill harnix-bugfix-preserve --reference invariant-debugging`), and a model check only when the project already uses one.

## Analysis steps

1. Trace backwards from each acceptance criterion to its designated check command.
2. Read the actual test assertions in the test files matching the criterion.
3. Formulate one gap hypothesis: "If bug X occurred, would this test catch it or pass silently?"
4. If it would pass silently, document the verification gap and propose the exact assertion or test case needed.

Detail on demand: `harnix skill harnix-verification-gap --reference verification-blindspots` (value-level boundaries); scenarios no check names (roles, timing, state, failure cascades): `--reference scenario-dimensions`. Auditing a suite for tests that prove nothing: `harnix skill harnix-verification-gap --reference test-audit`.
