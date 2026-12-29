import { describe, expect, it } from "vitest";

import type { Event } from "test/support/audit-modules.js";

type Counters = Record<string, number | Record<string, number | Record<string, number>>>;

const metrics = (await import(new URL("../../../scripts/audit/metrics.mjs", import.meta.url).href)) as {
  measureSession(events: Event[]): Counters;
  classifyError(text: string): string;
  isHarnixRepo(workdirs: string[], events: Event[]): boolean;
};

const cmd = (command: string, child?: boolean): Event => ({
  kind: "command",
  command,
  callId: undefined,
  ...(child === true ? { child } : {}),
});
const edit = (path: string): Event => ({ kind: "edit", path });
const read = (path: string, range?: string, child?: boolean): Event => ({
  kind: "read",
  path,
  ...(range === undefined ? {} : { range }),
  ...(child === true ? { child } : {}),
});
const reviewer = (): Event => ({ kind: "subagent", promptHasRepoMap: false, isReviewer: true, callId: undefined });
const helper = (): Event => ({ kind: "subagent", promptHasRepoMap: false, callId: undefined });
const count = (events: Event[], name: string) => metrics.measureSession(events)[name];

describe("delegationRefLoaded counts every spelling of the load (ac-5)", () => {
  it("accepts --raw before the flag, other skills and child sessions, and ignores other references", () => {
    const events = [
      cmd("harnix skill harnix-plan --reference delegation --raw"),
      cmd("harnix skill harnix-plan --raw --reference delegation"),
      cmd("cd repo && harnix skill harnix-implement --reference delegation | head -c 4000"),
      cmd("harnix skill harnix-plan --reference delegation", true),
      cmd("harnix skill harnix-plan --reference epic --raw"),
      cmd("harnix skill harnix-plan --raw"),
    ];

    expect(count(events, "delegationRefLoaded")).toBe(4);
  });
});

describe("repeatedReads separates a repeat from paging (ac-6)", () => {
  it("counts the same lines twice but not other ranges of one file, nor a child reading what the main read", () => {
    expect(count([read("/r/a.cs", "1:40"), read("/r/a.cs", "41:80"), read("/r/a.cs", "81:120")], "repeatedReads")).toBe(
      0,
    );
    expect(count([read("/r/a.cs", "1:40"), read("/r/a.cs", "1:40")], "repeatedReads")).toBe(1);
    expect(count([read("/r/a.cs"), read("/r/a.cs")], "repeatedReads")).toBe(1);
    expect(count([read("/r/a.cs"), read("/r/a.cs", undefined, true)], "repeatedReads")).toBe(0);
    expect(count([read("/r/a.cs", "1:40"), read("/r/a.cs", "1:40")], "reads")).toBe(2);
  });
});

describe("editedBeforeAnySkill (ac-7)", () => {
  it("does not count an edit that touches only documentation", () => {
    expect(
      count([edit("README.md"), edit("/r/docs/guide.txt"), cmd("harnix skill harnix-plan")], "editedBeforeAnySkill"),
    ).toBe(0);
    expect(count([edit("/r/src/a.ts"), cmd("harnix skill harnix-plan")], "editedBeforeAnySkill")).toBe(1);
  });

  it("counts reading a Harnix SKILL.md as loading that skill", () => {
    const events = [read("/h/.claude/skills/harnix-plan/SKILL.md"), edit("/r/src/a.ts")];

    expect(count(events, "editedBeforeAnySkill")).toBe(0);
    expect(count(events, "skillLoads")).toEqual({ "harnix-plan": 1 });
    expect(count([read("/h/.claude/skills/other-skill/SKILL.md"), edit("/r/src/a.ts")], "editedBeforeAnySkill")).toBe(
      1,
    );
  });

  it("counts a steering document the agent loaded by itself, without naming a skill load", () => {
    const events: Event[] = [{ kind: "steering" }, edit("/r/src/a.ts")];

    expect(count(events, "editedBeforeAnySkill")).toBe(0);
    expect(count(events, "skillLoads")).toEqual({});
  });
});

describe("reviewBeforeFinish counts a reviewer subagent (ac-10)", () => {
  const finish = cmd("harnix workflow --finish --brief");

  it("counts a reviewer that ran before finish, and neither a later reviewer nor an ordinary subagent", () => {
    expect(count([reviewer(), finish], "finishedWithReview")).toBe(1);
    expect(count([finish, reviewer()], "finishedWithReview")).toBe(0);
    expect(count([helper(), finish], "finishedWithReview")).toBe(0);
    expect(count([cmd("harnix skill harnix-review"), finish], "finishedWithReview")).toBe(1);
  });
});

describe("classifyError keeps known messages out of other (ac-9)", () => {
  it.each([
    ["workflow --init requires a non-empty --title.", "init-arguments"],
    ["--prd-file and --plan-file require --mode full (a Lite task has no prd.md).", "init-arguments"],
    ["--epic e1 conflicts with epic e2 of follow-up task t1.", "init-arguments"],
    ["workflow --evidence combines only with --criterion <ids> --met and --check.", "flag-combination"],
    ["repo-map requires at most one of --query, --impact, --tests, --outline, --refs, --events.", "flag-combination"],
  ])("%s", (message, kind) => {
    expect(metrics.classifyError(message)).toBe(kind);
  });
});

describe("review findings of 2.41.8", () => {
  it("keeps a subagent's task writes, preflight and finish out of the main session's compliance", () => {
    const events = [
      edit("/r/src/a.ts"),
      cmd("harnix workflow --preflight", true),
      cmd("harnix workflow --save --brief", true),
      cmd("harnix workflow --finish --brief", true),
    ];

    expect(count(events, "editingWithPreflight")).toBe(0);
    expect(count(events, "editingWithTask")).toBe(0);
    expect(count(events, "sessionsFinished")).toBe(0);
  });

  it("does not let a subagent's skill load hide an edit made before the main session loaded any skill", () => {
    const events = [edit("/r/src/a.ts"), cmd("harnix skill harnix-plan", true)];

    expect(count(events, "editedBeforeAnySkill")).toBe(1);
    expect(count(events, "skillLoads")).toEqual({ "harnix-plan": 1 });
  });

  it("does not take a longer reference name for the delegation reference", () => {
    expect(count([cmd("harnix skill harnix-plan --reference delegation-notes")], "delegationRefLoaded")).toBe(0);
  });

  it("does not judge a session by the audit's own directory when a read has no path", () => {
    const withoutPath: Event[] = [{ kind: "read", path: "" }];

    expect(metrics.isHarnixRepo([], withoutPath)).toBe(false);
  });
  it("counts a skill load cut by sed like one cut by head or tail", () => {
    const cutResult: Event = { kind: "result", callId: "c", length: 4, text: "cut!", failed: false };
    for (const cut of ["head -c 900", "tail -n 20", "sed -n '1,80p'", "Select-Object -First 40"]) {
      const load: Event = { kind: "command", command: `harnix skill harnix-plan --raw | ${cut}`, callId: "c" };
      expect(count([load, cutResult], "truncatedLoads"), cut).toBe(1);
    }
    expect(count([cmd("harnix skill harnix-plan --raw | wc -c")], "truncatedLoads")).toBe(0);
  });

  it("counts the ready triggers only at a reviewed, non-dry-run ready transition", () => {
    const triggers = (command: string): unknown => metrics.measureSession([cmd(command)]).triggers;

    expect(triggers("harnix workflow --transition ready/ready --brief")).toEqual({});
    expect(triggers("harnix workflow --transition ready/ready --reviewed --dry-run")).toEqual({});
    expect(triggers("harnix workflow --transition ready/ready --reviewed --brief")).toEqual({
      "ready-review": { triggered: 1, loadedBefore: 0 },
    });
  });
  it("names the failures that used to fall into other, and keeps other under 15% of them", () => {
    const samples: [string, string, boolean][] = [
      ['{"ok":false,"error":{"message":"plan.md:7 placeholder \'TODO\'"}}', "ready-gate", true],
      ['{"ok":false,"error":{"message":"No unchecked checklist item matches"}}', "plan-checklist", true],
      ['{"ok":false,"error":{"message":"--with-check has 8 problems: x is not key=value"}}', "init-arguments", true],
      ["Unknown reference for harnix-exercise. Available: api, cli", "not-found", true],
      ["A command contains characters that are unsafe for cmd.exe; run it by name", "check-command", true],
      ['{"ok":false,"error":{"message":"Cannot do the thing"}}', "cli-other", true],
      ['{"id":"20261207-000000-x","status":"planning","checkpoint":"planning"}', "chained-tool", true],
      ["72 passed in 3.1s", "chained-tool", true],
      ["password=hunter2 leaked here", "chained-tool", true], // harnix-ignore-secret: fake value on purpose
      ["harnix said nothing useful", "other", false],
    ];
    const events: Event[] = samples.flatMap(([text, , failed], at) => [
      { kind: "command", command: "harnix workflow --brief", callId: `c${at}` },
      { kind: "result", callId: `c${at}`, length: text.length, text, failed },
    ]);
    const kinds = (metrics.measureSession(events).errorKinds ?? {}) as Record<string, number>;
    const expected: Record<string, number> = {};
    for (const [, kind, failed] of samples) if (failed) expected[kind] = (expected[kind] ?? 0) + 1;

    expect(kinds).toEqual(expected);
    expect((kinds.other ?? 0) / Object.values(kinds).reduce((sum, value) => sum + value, 0)).toBeLessThan(0.15);
  });
});

describe("a tool that reports a problem is not a refusal by harnix", () => {
  const failures = (text: string, failed = true) =>
    count(
      [
        { kind: "command", command: "harnix tool run-summary -- npm test", callId: "c" },
        { kind: "result", callId: "c", text, failed, length: text.length },
      ],
      "harnixFailures",
    );

  it("skips red tests, precommit and doctor findings but keeps the refusal envelope and a broken shell", () => {
    expect(failures('{"ok":false,"exitCode":1,"problemLines":[],"tool":"run-summary"}')).toBe(0);
    expect(failures('{"ok":false,"files":4,"steps":[],"tool":"precommit"}')).toBe(0);
    expect(failures('{"ok":false,"project":{"status":"ready","findings":[]}}', false)).toBe(0);
    expect(failures('{"generator":"harnix","ok":false,"error":{"exitCode":2,"message":"x"}}', false)).toBe(1);
    expect(failures("bash: fatal error")).toBe(1);
  });
});
