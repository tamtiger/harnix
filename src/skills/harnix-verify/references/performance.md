# Measuring performance

For any number you report or act on: a speedup, a regression, a library or config choice. A rough figure the user asked for may be one run: say it is one run, and still check errors and that the work happened.

## Before changing anything

- Write the claim you expect to make, with its metric, workload and threshold.
- Prove the measurement is **sensitive**: it shows the problem on the slow case and separates an easier case. A harness that cannot tell them apart measures something else.
- Take the **baseline** from the unchanged code, and keep that harness unchanged for both sides. Already changed: take it from a temporary copy of `HEAD`, without stash or checkout.

## Each measurement

1. **Limiter:** name what bounds the number (CPU hot spot, I/O, a lock, the load generator) from a profile or counters, not from reading code.
2. **Same setup:** production build, flags, data and cache state on both sides. Otherwise you compared configurations.
3. **Arithmetic:** removing a part that takes 10% of a run makes it at most about 11% faster. A gain past that limit measured something else.
4. **Errors and work:** count failures and check outputs; a rejected, skipped, unawaited or timed-out request is not fast.
5. **Repeat:** at least 5 runs per side, alternating A, B, A, B. Report median and range. A gap inside the run-to-run spread is no difference. `run-summary --repeat` gives only exit codes: time each run on its own (its `durationMs`, which includes process start) or use the project's benchmark tool.
6. **Relevance:** report a micro result as a share of the path a user waits on.

## Verdict

`faster`, `slower`, `no measurable difference` or `inconclusive`, with the number, unit, run count, range and limiter. It is inconclusive when you claim a difference and cannot name the limiter, or could not check errors. Inconclusive is never a pass.
