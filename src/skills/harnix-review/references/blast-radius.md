# Blast radius

For a change that looks small but could break something elsewhere. Listing callers is not the job; find the breakage a symbol search does not show.

## Find the one fact

Most risky changes are safe because of **one fact** ("this only drops entries already expired"). State it. If it holds, most risks clear at once, so spend the effort there.

Then look where search stops: the source and pinned version of a library you call, when things run (async order, teardown), serialized shapes (API JSON, database column, file or wire format), another reader of the same bytes, feature flags, consumers further downstream.

## How far was it proven

1. You said so: worth nothing alone.
2. You pointed at the line (`file:line`, or the library's source).
3. You walked the failure path and it does not reach.
4. **You ran it:** a small script or test that calls the real code and fails loudly if you are wrong.
5. You reproduced it in the running application.

Reach the highest step that is cheap and say which one. Not run: write `unproven`.

## After a repair

Run the same test on the code before the fix and on the current code: it passes before and fails now means the fix caused it. Ask which input, state or stored data worked before and no longer does. A fix that was not built or run is `unproven`, not fixed.

## Report

The one fact, its step and proof; confirmed risks with `file:line`, likelihood, cost and how to check; cleared items apart. A review stays read-only: run probes in a temporary copy or describe them.
