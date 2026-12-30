# Less common commands and command details

The Command cookbook in `.harnix/workflow.md` lists the everyday forms; this page holds only the rarer forms and the
details that sheet leaves out, so nothing is repeated. `harnix workflow --schema --full` describes every flag.

```text
harnix workflow --evidence --check <check-id> --result pass --exit-code 0 --summary "<command> - <result>" --brief   # record a run made outside --run-check (one check id)
harnix workflow --set-baseline <check-id> --result fail --classification pre-existing --authorized-by user --scope "<why the suite is red>" --brief   # authorized red suite; pair it with a focused required check
harnix workflow --remove-decision <id> --brief   # planning only; --remove-criterion <id> likewise (refused after planning or once a check recorded evidence)
harnix workflow --epic-order <epic-id> <task-id>...   # explicit run order of an epic's members
harnix workflow --schema --full              # the envelope schema plus the description of every flag
harnix workflow --init --mode full ... --prd-file <path> --plan-file <path>   # Full: start from your own prd.md/plan.md instead of the templates; the result prints taskDir
harnix workflow --tick <chk-id|N|all> [--brief]  # tick plan.md items by exact check id (preferred; N counts only unchecked items) (Full)
harnix workflow --set-title | --set-goal "<t>" | --set-mode full | --set-paths --relevant-path <p> --brief
harnix workflow --remove-risk <id> --brief   # drop a settled residual risk
harnix repo-map --query|--impact|--tests|--outline|--refs <x>   # navigation hints; verify the source yourself
harnix workflow --reset-breaker <check-id> --reason "<why, 10-1000 characters>" --brief   # only when the user explicitly says reset, "go on" is not enough; the other exits are a new input digest and --replace-check
```

- `--run-checks` runs every required check that is not passing (focused first, suite last) with its declared command
  and prints `{ ran, remaining }`; a failing check exits 1 and carries a short `outputTail` and a `logPath` to its whole cleaned
  output, a launcher error is "could not start" and records nothing. A check that failed twice in a row runs again once
  its inputs change (a new input digest).
- `--criterion <ids> --met --transition verifying/finishing --finish` marks criteria, advances and finishes in one call;
  start it with `--run-checks` to run the pending checks first (an implementing task moves to verifying itself, the first
  failing check stops the batch and the result lists `skipped`; it never replaces ready, the start of work or review).
- `--criterion <ids> --waive --reason "<why>"` waives criteria the user dropped.
- `--batch` is atomic and order does not matter: references between items resolve after all are applied. An unknown item
  field is refused by name; a check takes `cwd` like `--set-check`.
- `--input` takes one glob, so repeat the flag; only `--with-check` joins globs with `+`. A `command` runs without a shell:
  one check per command, or `bash -c "<a> && <b>"`. Declaring a check prints a `notice:` for both, and for a glob that
  matches no file yet; the check is saved either way.
- Delete a task directory only when the user asks and its `task.json` status is `cancelled`. Otherwise `harnix archive --task <id> --apply` stores one finished or cancelled task, whatever its
  age (list first without `--apply`; `--restore <id>` brings it back). A member of an epic goes with its epic.
- `harnix status --criteria` lists id, status, text and coveredBy of each criterion; `harnix status --checks` lists id, scope, required, criterionIds, command and freshness of each check (`harnix workflow --remove-check <id>` drops a check that never recorded evidence; `--evidence ... --criterion <ids> --met` records a pass and marks the criteria in one command), plus `baseline { accepted, reason? }` when a check declares one (`accepted` is what the finish gate decides, `reason` says what is still missing); the other public commands are in
  the `workflow-routing` reference.
