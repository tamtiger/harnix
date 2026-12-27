import { describe, expect, it } from "vitest";

interface ClaudeSession {
  transcriptFolder(project: string): string;
  readStream(text: string): {
    answer: string;
    tools: { name: string; input?: Record<string, unknown> }[];
    hooks: { name: string; outcome: string; output: number }[];
  };
  shellCommands(tools: { name: string; input?: Record<string, unknown> }[]): string[];
}
interface CompactExercise {
  failedConditions(report: Record<string, unknown>): string[];
}
interface LiteCalls extends CompactExercise {
  workflowCalls(commands: string[]): number;
  median(values: number[]): number;
  requiredChecksPassed(task: Record<string, unknown>): boolean;
}
interface LeftoversAgent extends CompactExercise {
  ranLeftovers(commands: string[]): boolean;
}

const load = async <T>(name: string) => (await import(new URL(`../../scripts/${name}`, import.meta.url).href)) as T;
const session = await load<ClaudeSession>("claude-session.mjs");
const compact = await load<CompactExercise>("exercise-claude-compact.mjs");
const lite = await load<LiteCalls>("exercise-lite-calls.mjs");
const agent = await load<LeftoversAgent>("exercise-leftovers-agent.mjs");

describe("claude-session", () => {
  it("derives the transcript folder of a project the way Claude Code names it", () => {
    expect(session.transcriptFolder("C:\\Temp\\a_b.c\\project")).toBe("C--Temp-a-b-c-project");
  });

  it("reads the last answer, the tool calls and the hook outcomes of a stream and skips broken lines", () => {
    const events = [
      { type: "system", subtype: "hook_response", hook_name: "SessionStart", outcome: "success", output: "four" },
      { type: "assistant", message: { content: [{ type: "tool_use", name: "Bash", input: { command: "ls" } }] } },
      { type: "assistant", message: { content: [{ type: "tool_use", name: "Read", input: {} }] } },
      { type: "result", result: "first" },
      { type: "result", result: "last" },
    ];
    const stream = session.readStream(["not json", ...events.map((event) => JSON.stringify(event))].join("\n"));

    expect(stream.answer).toBe("last");
    expect(stream.hooks).toEqual([{ name: "SessionStart", outcome: "success", output: 4 }]);
    expect(session.shellCommands(stream.tools)).toEqual(["ls"]);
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
});

describe("exercise-lite-calls", () => {
  const run = (calls: number) => ({ ok: true, calls, finished: true, checksPassed: true, leftovers: 0 });

  it("counts every started workflow command, chained ones included, and no other text", () => {
    expect(
      lite.workflowCalls([
        "harnix workflow --preflight; cat .harnix/workflow.md",
        "harnix workflow --transition ready/ready --brief && harnix workflow --run-checks --brief",
        "cd app\nharnix workflow --finish --brief",
        'harnix status --summary; grep "harnix workflow" notes.md',
      ]),
    ).toBe(4);
  });

  it("passes only when three finished sessions with green checks need fewer calls than before", () => {
    const good = { sessions: [run(8), run(9), run(12)], before: [10, 11, 11] };

    expect(lite.median([12, 8, 9])).toBe(9);
    expect(lite.failedConditions(good)).toEqual([]);
    expect(lite.failedConditions({ ...good, before: [9, 9, 9] })).toEqual(["the median number of calls did not fall"]);
    expect(lite.failedConditions({ ...good, before: [] })).toHaveLength(1);
    expect(lite.failedConditions({ ...good, sessions: [run(1), run(1)] })).toHaveLength(1);
    expect(
      lite.failedConditions({
        ...good,
        sessions: [run(8), run(8), { ...run(8), finished: false, checksPassed: false }],
      }),
    ).toEqual(["a session did not finish its task", "a finished task has a required check without a pass"]);
  });

  it("takes the latest evidence of each required check", () => {
    const task = {
      validationPlan: [
        { id: "a", required: true },
        { id: "b", required: false },
      ],
      evidence: [
        { checkId: "a", result: "fail" },
        { checkId: "a", result: "pass" },
      ],
    };

    expect(lite.requiredChecksPassed(task)).toBe(true);
    expect(lite.requiredChecksPassed({ ...task, evidence: [...task.evidence].reverse() })).toBe(false);
    expect(lite.requiredChecksPassed({ ...task, evidence: [] })).toBe(false);
  });
});

describe("exercise-leftovers-agent", () => {
  const run = (ran: boolean) => ({ ok: true, ran, leftovers: 0 });

  it("recognizes a started leftovers command and nothing that only mentions it", () => {
    expect(agent.ranLeftovers(["cat README.md", "cd app && harnix leftovers --limit 5"])).toBe(true);
    expect(agent.ranLeftovers(['grep "harnix leftovers" README.md', "harnix status --summary"])).toBe(false);
  });

  it("passes when two of three finished sessions ran it", () => {
    expect(agent.failedConditions({ sessions: [run(true), run(false), run(true)] })).toEqual([]);
    expect(agent.failedConditions({ sessions: [run(true), run(false), run(false)] })).toEqual([
      "fewer than two sessions ran harnix leftovers",
    ]);
    expect(agent.failedConditions({ sessions: [run(true), run(true)] })).toEqual(["a claude session did not finish"]);
  });
});
