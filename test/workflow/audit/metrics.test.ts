import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import type { Event } from "test/support/audit-modules.js";

type Counters = Record<string, number | Record<string, number | Record<string, number>>>;

const metrics = (await import(new URL("../../../scripts/audit/metrics.mjs", import.meta.url).href)) as {
  measureSession(events: Event[]): Counters;
  isHarnixRepo(workdirs: string[], events: Event[]): boolean;
  classifyError(text: string): string;
};

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

const cmd = (command: string, callId?: string): Event => ({ kind: "command", command, callId });
const edit = (path: string): Event => ({ kind: "edit", path });
const read = (path: string): Event => ({ kind: "read", path });
const result = (callId: string, text: string, failed = false): Event => ({
  kind: "result",
  callId,
  length: text.length,
  text,
  failed,
});
const failure = (message: string) => `{"ok":false,"error":{"exitCode":2,"message":"${message}"}}`;

describe("repo filter", () => {
  it("recognizes a Harnix repository from a working directory or from the directory of an edited file", () => {
    const root = mkdtempSync(join(tmpdir(), "harnix-audit-repo-"));
    directories.push(root);
    mkdirSync(join(root, ".harnix"), { recursive: true });
    mkdirSync(join(root, "src", "deep"), { recursive: true });
    writeFileSync(join(root, ".harnix", "config.yaml"), "version: 1\n");
    const plain = mkdtempSync(join(tmpdir(), "harnix-audit-plain-"));
    directories.push(plain);

    expect(metrics.isHarnixRepo([join(root, "src")], [])).toBe(true);
    expect(metrics.isHarnixRepo([], [edit(join(root, "src", "deep", "a.ts"))])).toBe(true);
    expect(metrics.isHarnixRepo([plain], [edit(join(plain, "a.ts"))])).toBe(false);
    expect(metrics.isHarnixRepo([], [])).toBe(false);
  });
});

describe("compliance counters", () => {
  it("tells a session that preflighted, had a task and reviewed before finish from one that did not", () => {
    const good = metrics.measureSession([
      cmd("harnix workflow --preflight"),
      cmd("harnix workflow --init --title x"),
      edit("/r/src/a.ts"),
      cmd("harnix skill harnix-review --raw"),
      cmd("harnix workflow --finish --brief"),
    ]);
    const bad = metrics.measureSession([edit("/r/src/a.ts"), cmd("harnix workflow --finish --brief")]);

    expect(good).toMatchObject({
      sessionsEditing: 1,
      editingWithPreflight: 1,
      editingWithTask: 1,
      sessionsFinished: 1,
      finishedWithReview: 1,
    });
    expect(bad).toMatchObject({
      sessionsEditing: 1,
      editingWithPreflight: 0,
      editingWithTask: 1,
      sessionsFinished: 1,
      finishedWithReview: 0,
    });
  });

  it("counts replan saves (obligation edits with --reason) and not plain obligation edits", () => {
    const counters = metrics.measureSession([
      cmd('harnix workflow --set-criterion ac-1 --text "x" --reason "why" --brief'),
      cmd('harnix workflow --replace-check chk-a chk-b --reason "failed"'),
      cmd('harnix workflow --add-criterion ac-2 --text "x" --check chk-a'),
      cmd("harnix workflow --set-title t --reason r | cat"),
    ]);

    expect(counters).toMatchObject({ replanSaves: 2 });
  });

  it("does not count an edit of Harnix task files as a product edit", () => {
    const counters = metrics.measureSession([edit("/r/.harnix/tasks/x/plan.md")]);

    expect(counters).toMatchObject({ sessionsEditing: 0 });
  });
});

describe("navigation, skills, tokens and advisory counters", () => {
  it("counts repo-map calls against recursive searches and repeated reads of one file", () => {
    const counters = metrics.measureSession([
      cmd("harnix repo-map --refs Foo"),
      cmd("grep -rn Foo src"),
      cmd("rg Foo"),
      cmd("Get-ChildItem -Recurse | Select-String Foo"),
      cmd("git grep Foo"),
      cmd("grep -c Foo one.txt"),
      read("/r/a.ts"),
      read("/r/a.ts"),
      read("/r/b.ts"),
    ]);

    expect(counters).toMatchObject({ repoMapCalls: 1, searchCalls: 4, reads: 3, repeatedReads: 1 });
  });

  it("tells whether a MUST reference was loaded before the moment that triggers it", () => {
    const loadedFirst = metrics.measureSession([
      cmd("harnix skill harnix-plan --reference ready-review --raw"),
      cmd("harnix skill harnix-plan --reference pre-ready-risk --raw"),
      cmd("harnix workflow --transition ready/ready --reviewed --brief"),
      cmd("harnix skill harnix-implement --reference brownfield --raw"),
      edit("/r/src/a.ts"),
    ]);
    const loadedLate = metrics.measureSession([
      cmd("harnix workflow --transition ready/ready --reviewed --brief"),
      edit("/r/src/a.ts"),
      cmd("harnix skill harnix-plan --reference ready-review --raw"),
      cmd("harnix workflow --evidence --check c --result pass"),
    ]);

    expect(loadedFirst.triggers).toEqual({
      "ready-review": { triggered: 1, loadedBefore: 1 },
      "pre-ready-risk": { triggered: 1, loadedBefore: 1 },
      brownfield: { triggered: 1, loadedBefore: 1 },
    });
    expect(loadedLate.triggers).toEqual({
      "ready-review": { triggered: 1, loadedBefore: 0 },
      "pre-ready-risk": { triggered: 1, loadedBefore: 0 },
      brownfield: { triggered: 1, loadedBefore: 0 },
      evidence: { triggered: 1, loadedBefore: 0 },
    });
  });

  it("counts a session that edited before loading any skill and a skill load cut by a pipe", () => {
    const counters = metrics.measureSession([
      edit("/r/src/a.ts"),
      cmd("harnix skill harnix-plan --raw | head -c 3000", "cut"),
      result("cut", "# Skill\ncut in the middle"),
      cmd("harnix skill harnix-implement --reference brownfield"),
    ]);

    expect(counters).toMatchObject({
      skillLoads: { "harnix-plan": 1 },
      referenceLoads: { "harnix-implement:brownfield": 1 },
      truncatedLoads: 1,
      editedBeforeAnySkill: 1,
    });
  });

  it("sums the size of harnix results and flags the very large ones", () => {
    const counters = metrics.measureSession([
      cmd("harnix status --inspect", "a"),
      { kind: "result", callId: "a", length: 25000, text: "x", failed: false },
      cmd("harnix status --summary", "b"),
      result("b", "12345"),
      cmd("cat .harnix/workflow.md", "c"),
      read("/r/.harnix/workflow.md"),
    ]);

    expect(counters).toMatchObject({ resultChars: 25005, bigResults: 1, workflowMdReads: 2 });
  });

  it("counts delegation prompts, child repo-map use, main reads and epic members per command", () => {
    const counters = metrics.measureSession([
      { kind: "subagent", callId: "s1", promptHasRepoMap: true },
      { kind: "subagent", callId: "s2", promptHasRepoMap: false },
      cmd("harnix skill harnix-plan --reference delegation --raw"),
      cmd('harnix workflow --init-epic --title t --slug e --member "A|a" --member "B|b" --member "C|c"'),
      { kind: "command", command: "harnix repo-map --refs Bar", callId: "r1", child: true },
      { kind: "search", callId: "g1", child: true },
      read("/main/a.ts"),
      { kind: "read", path: "/child/a.ts", child: true },
    ]);

    expect(counters).toMatchObject({
      subagentPrompts: 2,
      subagentPromptsWithRepoMap: 1,
      childRepoMapCalls: 1,
      childSearchCalls: 1,
      mainBulkReads: 1,
      delegationRefLoaded: 1,
      initEpicCommands: 1,
      initEpicMembers: 3,
    });
  });

  it("counts a skill named in a result as an advisory and whether it was loaded in the next five commands", () => {
    const counters = metrics.measureSession([
      cmd("harnix workflow --run-check c", "1"),
      result("1", "notice: run `harnix skill harnix-debug --raw` before fixing"),
      cmd("ls"),
      cmd("harnix skill harnix-debug --raw"),
      cmd("harnix workflow --transition ready/ready", "2"),
      result("2", "notice: Full task, see harnix skill harnix-plan --reference ready-review"),
      cmd("a"),
      cmd("b"),
      cmd("c"),
      cmd("d"),
      cmd("e"),
      cmd("f"),
      cmd("harnix skill harnix-plan --reference ready-review"),
    ]);

    expect(counters).toMatchObject({ advisorySeen: 2, advisoryFollowed: 1 });
  });
});

describe("cli use and errors", () => {
  it("counts --brief writes, inspect calls and failures by kind from a closed list", () => {
    const counters = metrics.measureSession([
      cmd("harnix workflow --set-check c --brief", "1"),
      result("1", '{"id":"x"}'),
      cmd("harnix workflow --tick chk-1", "2"),
      result("2", failure("--brief is not supported for workflow --tick; it w"), true),
      cmd("harnix workflow --inspect", "3"),
      result("3", "{}"),
      cmd("harnix repo-map --outline a --body --format compact", "4"),
      result("4", failure("--body cannot be combined with --format compact."), true),
      cmd("harnix workflow --transition verifying/verifying", "5"),
      result("5", failure("Cannot enter verifying: plan.md checklist is not 100%"), true),
      cmd("harnix workflow --transition ready/ready", "6"),
      result("6", failure("something nobody has seen before, mentioning /secret/path"), true),
    ]);

    expect(counters).toMatchObject({
      harnixCalls: 6,
      harnixResults: 6,
      harnixFailures: 4,
      workflowWrites: 4,
      briefWrites: 1,
      inspectCalls: 1,
    });
    expect(counters.errorKinds).toEqual({ "flag-combination": 2, "plan-checklist": 1, "cli-other": 1 });
  });

  it("maps every message to one kind without keeping the message", () => {
    expect(metrics.classifyError("Workflow run-check command differs from the command declared")).toBe("check-command");
    expect(metrics.classifyError("workflow --add-criterion requires --check <check-id>")).toBe("flag-combination");
    expect(metrics.classifyError("TaskRecord v3 validation criterion coverage is invalid")).toBe("criterion-coverage");
    expect(metrics.classifyError("password=hunter2 leaked here")).toBe("other"); // harnix-ignore-secret: fake value on purpose
  });

  it("tells harnix messages from shell trouble, even when the shell prints its own exit code first", () => {
    expect(metrics.classifyError("Exit code 1\n" + failure("Workflow check chk-x is not declared."))).toBe("not-found");
    expect(metrics.classifyError("Output:\nTimed out waiting for Harnix lock: x")).toBe("lock-timeout");
    expect(metrics.classifyError("Output:\n\nCommand timed out after 120000ms")).toBe("timeout");
    expect(metrics.classifyError("Exit code 5\n0 [main] bash fatal error - add_item")).toBe("shell");
    expect(metrics.classifyError("workflow --init: the title is not plain ASCII, so pass --slug")).toBe(
      "init-arguments",
    );
    expect(metrics.classifyError("Workflow contractRevision must retain failed check")).toBe("contract-revision");
    expect(metrics.classifyError("Workflow ready requires a required check whose inputs cover both")).toBe(
      "ready-gate",
    );
  });

  it("does not count a call whose result is missing as a failure", () => {
    const counters = metrics.measureSession([cmd("harnix status --summary", "9")]);

    expect(counters).toMatchObject({ harnixCalls: 1, harnixResults: 0, harnixFailures: 0 });
  });

  it("finds removed commands, unknown skills and unknown reference topics without naming them", () => {
    const counters = metrics.measureSession([
      cmd("harnix roadmap list"),
      cmd("harnix workflow --audit-ready"),
      cmd("harnix skill harnix-finish-work --raw"),
      cmd("harnix skill harnix-plan --reference no-such-topic"),
      cmd("harnix skill harnix-plan --reference replan --raw"),
    ]);

    expect(counters).toMatchObject({ staleCommands: 2, unknownSkills: 1, unknownReferences: 1 });
    expect(JSON.stringify(counters)).not.toContain("finish-work");
  });
});
