# Test audit

For finding tests that prove nothing or only repeat another one, in the whole suite or the part the user names. A few proven findings beat a long list, and none is a good answer. Change nothing until the user says so.

## Judge each test by two imagined edits

- **Break the behavior** (a wrong value, a skipped or doubled effect): the test must fail. If it stays green it proves nothing. Usual causes: a loose assertion, an expected value computed by the code under test, an assertion on data the test built itself.
- **Change the internals** and keep every observable result: the test must stay green. If it fails it is pinned to the implementation.

Pair "this never happens" with a positive case where it does happen; otherwise it passes when nothing ran. Also list code that only a test still uses, together with that test.

## Prove it

Break what the test says it protects with `harnix tool prove-test --swap` (a copy; the working tree is untouched). Mutation choices: `harnix skill harnix-verification-gap --reference verification-blindspots`. Before calling a test useless or a duplicate, break each thing it alone might catch; if only this test fails, it stays.

## Report and act

Per test: file, name, what is wrong, what was broken, what happened, and `repair` or `remove`. Then the weak ones that stay, with the fault only they catch, and what was not audited. After a yes, repair or remove, then repeat the breaks: the suite catches all it caught before.
