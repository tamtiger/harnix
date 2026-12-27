import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { useTemporaryRepositories } from "test/support/temporary-repository.js";

interface Step {
  name: string;
  args: string[];
  input?: string;
  expect: string;
  statuses?: number[];
}
interface NodeFloor {
  floorSteps(project: string): Step[];
  floorProblem(version: string, engines: string): string | undefined;
  runSteps(
    steps: Step[],
    run: (args: string[], input?: string) => { status: number; stdout: string; stderr: string },
  ): { name: string; ok: boolean; exitCode?: number; output?: string }[];
}
interface AntigravityExercise {
  summarizeCalls(calls: { args: string[]; fields: string[]; stdout: string }[]): {
    eventsBySource: Record<string, string[]>;
    shippedHookCalls: number;
    shippedHookInjected: boolean;
  };
  profileFingerprint(root: string): Promise<string[]>;
  changedEntries(before: string[], after: string[]): string[];
  renameContextField(stdout: string, field: string): string;
  failedConditions(report: Record<string, unknown>): string[];
}

interface CompactExercise {
  transcriptFolder(project: string): string;
  failedConditions(report: Record<string, unknown>): string[];
}

const load = async <T>(name: string) => (await import(new URL(`../../scripts/${name}`, import.meta.url).href)) as T;
const floor = await load<NodeFloor>("smoke-node-floor.mjs");
const antigravity = await load<AntigravityExercise>("exercise-antigravity-hook.mjs");
const compact = await load<CompactExercise>("exercise-claude-compact.mjs");
const temporaryDirectory = useTemporaryRepositories("harnix-field-exercise-");

describe("smoke-node-floor", () => {
  const ok = (stdout: string) => ({ status: 0, stdout, stderr: "" });

  it("runs every step after a failure and names each command that did not work", () => {
    const steps = [
      { name: "crash", args: ["crash"], expect: "x" },
      { name: "wrong output", args: ["wrong"], expect: "expected text" },
      { name: "fine", args: ["fine"], expect: "x" },
      { name: "warnings allowed", args: ["warn"], expect: "x", statuses: [0, 1] },
    ];

    const results = floor.runSteps(steps, ([name]) => {
      if (name === "crash") return { status: 1, stdout: "", stderr: "SyntaxError: unexpected token" };
      return name === "warn" ? { ...ok("x"), status: 1 } : ok("x");
    });

    expect(results.filter((step) => !step.ok)).toEqual([
      { name: "crash", ok: false, exitCode: 1, output: "SyntaxError: unexpected token" },
      { name: "wrong output", ok: false, exitCode: 0, output: "x" },
    ]);
    expect(results.filter((step) => step.ok).map((step) => step.name)).toEqual(["fine", "warnings allowed"]);
  });

  it("refuses to call a newer Node the floor", () => {
    expect(floor.floorProblem("v18.20.8", ">=18")).toBeUndefined();
    expect(floor.floorProblem("v25.8.1", ">=18")).toMatch(/v25\.8\.1.*>=18/u);
  });

  it("covers the commands a user meets first", () => {
    const commands = floor.floorSteps("/project").map((step) => step.args.slice(0, 2).join(" "));

    expect(commands).toEqual(
      expect.arrayContaining([
        "init --user",
        "setup --kiro",
        "status",
        "workflow --preflight",
        "workflow --run-check",
        "context --platform",
        "repo-map --query",
      ]),
    );
  });
});

describe("exercise-antigravity-hook", () => {
  it("tells the shipped hook from the probes and names the source of each event", () => {
    const call = (args: string[], stdout = "") => ({ args, fields: [], stdout });

    const summary = antigravity.summarizeCalls([
      call(["--version"], "2.0.0"),
      call(["probe", "config", "Stop"]),
      call(["probe", "config", "PreInvocation"]),
      call(["probe", "config", "Stop"]),
      call(["context", "--platform", "antigravity"], "Title: zebra-quartz-4471"),
    ]);

    expect(summary).toMatchObject({
      eventsBySource: { config: ["PreInvocation", "Stop"], "antigravity-cli": [], workspace: [] },
      shippedHookCalls: 1,
      shippedHookInjected: true,
    });
    expect(antigravity.summarizeCalls([]).shippedHookInjected).toBe(false);
  });

  it("names every condition that failed, a workspace hook that replaced the shipped one included", () => {
    const session = { exitCode: 0, shippedHookCalls: 1, reachedModel: true };
    const good = {
      session,
      withWorkspaceHook: session,
      realProfileChanges: [],
      leftoverProcesses: 0,
      leftoverFolders: 0,
    };

    expect(antigravity.failedConditions(good)).toEqual([]);
    expect(antigravity.failedConditions({ ...good, withWorkspaceHook: { ...session, exitCode: 1 } })).toEqual([
      "the second agy session did not finish",
    ]);
    expect(antigravity.failedConditions({ ...good, leftoverFolders: 1 })).toEqual([
      "a temporary folder was left behind",
    ]);
    expect(antigravity.failedConditions({ ...good, withWorkspaceHook: { ...session, shippedHookCalls: 0 } })).toEqual([
      "the shipped hook did not run beside the workspace hook",
    ]);
    expect(
      antigravity.failedConditions({
        session: { exitCode: 1, shippedHookCalls: 0, reachedModel: false },
        realProfileChanges: ["a.json"],
        leftoverProcesses: 2,
        leftoverFolders: 1,
      }),
    ).toHaveLength(8);
  });

  it("renames only the context field when another one is being tried", () => {
    const stdout = '{"injectSteps":[{"ephemeralMessage":"a \\"ephemeralMessage\\": b"}]}';

    expect(JSON.parse(antigravity.renameContextField(stdout, "systemMessage"))).toEqual({
      injectSteps: [{ systemMessage: 'a "ephemeralMessage": b' }],
    });
    expect(antigravity.renameContextField(stdout, "ephemeralMessage")).toBe(stdout);
    expect(antigravity.renameContextField("not json", "systemMessage")).toBe("not json");
  });

  it("notices a changed, added or removed profile file by name, and nothing when the profile is untouched", async () => {
    const root = await temporaryDirectory();
    await mkdir(join(root, "plugins"));
    await writeFile(join(root, "plugins", "my hooks.json"), "{}");
    await writeFile(join(root, "gone.json"), "{}");
    const before = await antigravity.profileFingerprint(root);

    expect(antigravity.changedEntries(before, await antigravity.profileFingerprint(root))).toEqual([]);
    await writeFile(join(root, "plugins", "my hooks.json"), '{"a":1}');
    await writeFile(join(root, "new.json"), "{}");
    const after = (await antigravity.profileFingerprint(root)).filter((entry) => !entry.startsWith("gone.json "));

    expect(antigravity.changedEntries(before, after)).toEqual(["gone.json", "new.json", "plugins/my hooks.json"]);
    await expect(antigravity.profileFingerprint(join(root, "missing"))).resolves.toEqual([]);
  });
});

describe("exercise-claude-compact", () => {
  const turn = { ok: true };
  const good = { turns: [turn, turn, turn], answer: "It is 2026-a.", taskId: "2026-a", toolCalls: 0, leftovers: 0 };

  it("passes only when the model names the task without a tool after three finished turns", () => {
    expect(compact.failedConditions(good)).toEqual([]);
    expect(compact.failedConditions({ ...good, answer: "NONE" })).toEqual([
      "the model did not name the active task after /compact",
    ]);
    expect(compact.failedConditions({ ...good, taskId: "" })).toHaveLength(1);
    expect(compact.failedConditions({ ...good, toolCalls: 1 })).toEqual(["the model used a tool"]);
    expect(compact.failedConditions({ ...good, turns: [turn, { ok: false }, turn], leftovers: 1 })).toEqual([
      "a claude turn did not finish",
      "a temporary folder was left behind",
    ]);
  });

  it("derives the transcript folder of a project the way Claude Code names it", () => {
    expect(compact.transcriptFolder("C:\\Temp\\a_b.c\\project")).toBe("C--Temp-a-b-c-project");
  });
});
