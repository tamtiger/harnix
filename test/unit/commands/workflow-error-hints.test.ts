import { describe, expect, it } from "vitest";

import { reasonHint, ruleHint } from "src/commands/workflow-error-hints.js";

describe("reasonHint", () => {
  it.each([
    ["setCheck", "--set-check ... --reason"],
    ["addCriterion", "--add-criterion ... --reason"],
    ["setCriterion", "--set-criterion ... --reason"],
    ["replaceCheck", "--replace-check ... --reason"],
  ])("names the running flag and a runnable --reason example for %s", (action, expected) => {
    const hint = reasonHint("--reason (10-1000 characters) is required to revise obligations after planning.", [
      action,
    ]);
    expect(hint).toContain(expected);
    expect(hint).toContain('--reason "<10-1000 ký tự>"');
  });

  it("points a batch at the reason field of the envelope", () => {
    expect(reasonHint("--reason must be 10-1000 characters.", ["batch"])).toContain('"reason" trong envelope');
  });

  it("stays silent for an unrelated error or an action without --reason", () => {
    expect(reasonHint("Workflow check x is not declared.", ["setCheck"])).toBeUndefined();
    expect(reasonHint("--reason must be 10-1000 characters.", ["finish"])).toBeUndefined();
  });
});

/** Messages as the code throws them (the first words are what a rule matches), and what their hint must name. */
const CASES: readonly (readonly [string, string, RegExp])[] = [
  [
    "criterion without --met",
    "workflow --criterion requires --met.",
    /^Gợi ý: .*harnix workflow --criterion <ids> --met/u,
  ],
  [
    "evidence alone",
    "workflow --evidence combines only with --criterion <ids> --met (one command records the pass and marks the criteria).",
    /^Gợi ý: .*harnix workflow --evidence --check <id> --result pass --summary .* --exit-code 0 --criterion <ids> --met/u,
  ],
  [
    "contractRevision outside replan",
    "Workflow contractRevision is allowed only when obligations change at persisted replan.",
    /^Gợi ý: .*harnix workflow --set-criterion <id> --text .* --reason/u,
  ],
  [
    "contractRevision before replan",
    "Workflow must persist replan before contractRevision can supersede an obligation.",
    /^Gợi ý: .*--replace-check .*--reason/u,
  ],
  [
    "retain failed check",
    'Workflow contractRevision must retain failed check chk-a unchanged or retire it unchanged with a new required replacement ID. To change what it runs, use: harnix workflow --replace-check chk-a <new-id> --reason "<why>" with a different --command or --input.',
    /^Gợi ý: .*harnix workflow --replace-check <id-cũ> <id-mới> --reason/u,
  ],
  [
    "ready without criteria",
    "Workflow ready requires at least one acceptance criterion.",
    /^Gợi ý: .*harnix workflow --add-criterion <id> --text .* --check <check-id> --reason/u,
  ],
  [
    "ready without source and test inputs",
    'Workflow ready requires a required check whose inputs cover both source and test (for example inputs ["**"], or a source tree plus a test tree).',
    /^Gợi ý: .*harnix workflow --set-check <id> --input "src\/\*\*" --input "test\/\*\*" --reason/u,
  ],
  [
    "finish without source and test inputs",
    'Workflow finish requires a passing required check whose inputs cover both source and test (for example ["**"]).',
    /^Gợi ý: .*harnix workflow --set-check <id> --input "src\/\*\*" --input "test\/\*\*" --reason/u,
  ],
  [
    "suite command",
    "Workflow ready: the suite check command must be the project test command (pnpm run test); a command that runs only part of the tests does not prove the suite.",
    /^Gợi ý: .*harnix verify-plan.*harnix workflow --set-check <id> --command "<lệnh test>" --reason/u,
  ],
  [
    "init without title",
    "workflow --init requires a non-empty --title.",
    /^Gợi ý: harnix workflow --init --title "<tiêu đề>"/u,
  ],
  [
    "init non-ASCII title",
    "the title is not plain ASCII, so pass --slug <english-kebab-case> for the task ID (the title without accents is toi; translate it to English).",
    /^Gợi ý: harnix workflow --init --title "<tiêu đề có dấu>" --slug <english-kebab-case>/u,
  ],
  [
    "prd-file with a Lite task",
    "--prd-file and --plan-file require --mode full: a Lite task has no prd.md or plan.md.",
    /^Gợi ý: .*--mode full.*--scaffold-docs/u,
  ],
  [
    "epic conflicts with follow-up",
    "--epic e1 conflicts with epic e2 of follow-up task t1.",
    /^Gợi ý: bỏ --epic .*--follow-up/u,
  ],
  [
    "cancel without bounded JSON",
    "Workflow cancellation requires bounded JSON with reason and authorizedBy=user.",
    /^Gợi ý: harnix workflow --cancel --reason "<lý do>" --authorized-by user/u,
  ],
  [
    "empty --with-check",
    '--with-check requires "id=<id>;command=<cmd>;criteria=<ac-1+ac-2>;input=<glob+glob>[;scope=focused|full;description=<t>;cwd=<dir>]".',
    /^Gợi ý: .*--with-check "id=chk-1;command=pnpm test;criteria=ac-1;input=src\/\*\*"/u,
  ],
];

describe("ruleHint", () => {
  it.each(CASES)("%s", (_name, message, hint) => {
    expect(ruleHint(message)).toMatch(hint);
  });

  it("keeps every hint under 400 characters and on one line", () => {
    for (const [, message] of CASES) {
      const hint = ruleHint(message)!;
      expect(hint.length).toBeLessThan(400);
      expect(hint).not.toContain("\n");
    }
  });

  it("gives nothing for a message that already carries a hint or has no rule", () => {
    expect(ruleHint("workflow --criterion requires --met.\nGợi ý: đã có.")).toBeUndefined();
    expect(ruleHint("something else failed")).toBeUndefined();
  });

  it("keeps the three fixed hints of the old table", () => {
    expect(ruleHint("Task status/checkpoint combination is invalid")).toMatch(/legalCheckpoints/u);
    expect(ruleHint("Checklist trong plan.md chưa hoàn tất")).toMatch(/\[x\]/u);
    expect(ruleHint("Invalid or unsupported task record")).toMatch(/harnix workflow --schema/u);
  });
});

describe("ruleHint for an unsafe task path", () => {
  it("gives the normalized form to resend", () => {
    const hint = ruleHint('Task path is unsafe: relevantPaths "./src/" (normalized: "src").');
    expect(hint).toContain('--relevant-path "src"');
  });

  it("explains the accepted form when there is nothing to normalize to", () => {
    expect(ruleHint('Task path is unsafe: relevantPaths "../x".')).toMatch(/tương đối/u);
  });
});

describe("ruleHint for a path that must not be pasted as suggested", () => {
  it("names the spec flag for a rejected spec path", () => {
    const hint = ruleHint('Task path is unsafe: relevantSpecs "./docs/" (normalized: "docs").');
    expect(hint).toContain('--relevant-spec "docs"');
  });

  it("gives no command when the path would expand in a shell", () => {
    for (const path of ["src/$(id)", "src/`id`"]) {
      const hint = ruleHint(`Task path is unsafe: relevantPaths "${path}/" (normalized: "${path}").`);
      expect(hint).not.toContain('--relevant-path "src/$');
      expect(hint).not.toContain('--relevant-path "src/`');
    }
  });
});
