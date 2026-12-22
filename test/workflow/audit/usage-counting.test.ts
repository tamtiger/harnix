import { describe, expect, it } from "vitest";

import { antigravityTool, claudeResult, claudeTool, jsonl } from "test/support/audit-fixtures.js";
import { audit, type Event } from "test/support/audit-modules.js";

const { AGENTS } = audit;
const metrics = (await import(new URL("../../../scripts/audit/metrics.mjs", import.meta.url).href)) as {
  measureSession(events: Event[]): Record<string, number>;
};
const parse = (agent: string, ...records: object[]) => AGENTS[agent]!.parse(jsonl(...records));
const hooks = (...records: object[]) => parse("claude", ...records).events.filter((event) => event.kind === "hook");

const hookSuccess = (stdout: string, content = "") => ({
  type: "attachment",
  attachment: { type: "hook_success", hookEvent: "PreToolUse", content, stdout },
});
const reminder = (text: string) =>
  JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: text } });

describe("claude PreToolUse reminders", () => {
  it("counts one reminder whose text sits in stdout, and not its additional-context twin", () => {
    const twin = {
      type: "attachment",
      attachment: { type: "hook_additional_context", hookEvent: "PreToolUse", content: ["Harnix: use repo-map"] },
    };

    expect(hooks(hookSuccess(reminder("Harnix: use repo-map")), twin)).toEqual([{ kind: "hook", event: "PreToolUse" }]);
  });

  it("ignores another tool's hook and a stdout that is not JSON", () => {
    expect(hooks(hookSuccess(reminder("Other: note")), hookSuccess("Harnix {broken"), hookSuccess("null"))).toEqual([]);
  });
});

describe("antigravity read_file ranges", () => {
  it("keeps the line range, so two pages of one file are not a repeated or a whole-file read", () => {
    const read = (StartLine: number, EndLine: number) =>
      antigravityTool([{ name: "read_file", args: { Path: "/r/src/c.ts", StartLine, EndLine } }]);

    const counters = metrics.measureSession(parse("antigravity", read(1, 40), read(41, 80)).events);

    expect(counters).toMatchObject({ reads: 2, repeatedReads: 0, wholeSourceReads: 0 });
  });
});

describe("replan saves", () => {
  const edit = 'harnix workflow --set-criterion ac-1 --text "x" --reason "why" --brief';
  const replans = (status: string) =>
    metrics.measureSession(
      parse("claude", claudeTool("Bash", { command: edit }, "t1"), claudeResult("t1", `{"status":"${status}"}`, false))
        .events,
    ).replanSaves;

  it("does not count an obligation edit of a task that is still planning", () => {
    expect(replans("planning")).toBe(0);
  });

  it("counts an obligation edit once the task has left planning", () => {
    expect(replans("in_progress")).toBe(1);
  });
});
