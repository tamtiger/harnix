# AI slop review

Use when a diff looks machine-written: padding, ceremony, tests that prove nothing. Report a pattern only when you can name its concrete cost in this codebase (a bug it allows, a reader it misleads, code someone must now maintain); if you cannot, do not report it.

## Structure

- A wrapper, factory or interface with one caller or one implementation; a layer that only forwards calls; an option nothing reads.
- A new helper beside an existing one that does the same (search before you conclude).
- A generic file name (`utils`, `helpers`, `common`, `misc`, `manager`, `base`) that hides what the file owns.

## Micro

- A comment that restates the line; a check for a state the types make impossible; a dead branch; an unused parameter; `as any` or a needless assertion; a try block around code that cannot throw.

## Process

- A test that asserts the mock it set up; a test skipped, loosened or deleted to pass; a stub reported as done; a summary that claims more than the diff shows; files touched that the task does not own.

## Grep recipes

- Disabled checks: `rg -n "eslint-disable|@ts-ignore|@ts-expect-error|noqa|pragma warning disable|nolint|NOSONAR"` over the changed paths.
- Generic file name: `git diff --name-only | rg -i "(^|/)(utils?|helpers?|common|misc|manager|base)\.[a-z]+$"`.

## Two lenses on swallowed errors

1. **Swallowed failure:** an empty catch, a returned error that is ignored, a catch that logs and continues where the caller needs the failure, a promise with no await or catch, a fallback value that hides a failure.
2. **Wrong or stale comment:** a comment that contradicts the code, names a renamed symbol or describes old behavior. Report it only when it would lead a maintainer to a wrong change.

Severity, disproof and disclosure stay in `finding-triage` and `disclosure`.
