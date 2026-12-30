import { describe, expect, it } from "vitest";

import { claudeStats, readClaude } from "src/core/tools/session/claude.js";
import { SENTINEL_PROMPT, useDisposableHome } from "test/support/session-fixtures.js";

const disposable = useDisposableHome();
const assistant = (id: string, content: unknown[], usage?: object) => ({
  type: "assistant",
  message: { id, content, usage },
});

describe("Claude Code transcripts", () => {
  it("counts turns, commands, tool errors and skill loads, and each message id's tokens once", () => {
    const stats = claudeStats([
      { type: "user", message: { content: SENTINEL_PROMPT } },
      { type: "user", isMeta: true, message: { content: "meta" } },
      assistant(
        "m1",
        [
          { type: "tool_use", name: "Bash", id: "a" },
          { type: "tool_use", name: "Skill", id: "b" },
        ],
        { input_tokens: 5, output_tokens: 1 },
      ),
      assistant("m1", [{ type: "tool_use", name: "PowerShell", id: "c" }], {
        input_tokens: 5,
        output_tokens: 9,
        cache_read_input_tokens: 100,
        cache_creation_input_tokens: 7,
      }),
      { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "a", is_error: true }] } },
      { type: "user", message: { content: [{ type: "text", text: "second" }] } },
      { type: "user", isSidechain: true, message: { content: "agent" } },
    ]);
    expect(stats).toEqual({
      userTurns: 2,
      commands: 2,
      toolErrors: 1,
      skillLoads: 1,
      cliSkillLoads: 0,
      harnixErrors: 0,
      tokens: { input: 5, output: 9, cacheRead: 100, cacheWrite: 7 },
    });
  });

  it("reads main transcripts under CLAUDE_CONFIG_DIR or ~/.claude and leaves subagent transcripts out", () => {
    const { home, write } = disposable();
    write(".claude/projects/p1/s1.jsonl", [{ type: "user", message: { content: "x" } }]);
    write(".claude/projects/p1/s1/subagents/agent-1.jsonl", [{ type: "user", message: { content: "y" } }]);
    const report = readClaude({ home, env: {}, since: undefined });
    expect(report).toMatchObject({ platform: "claude", supported: true, sessions: 1, userTurns: 1 });
    expect(readClaude({ home, env: { CLAUDE_CONFIG_DIR: `${home}/elsewhere` }, since: undefined })).toMatchObject({
      sessions: 0,
    });
  });
});

describe("Claude harnix calls", () => {
  it("counts a CLI skill load and a failed harnix command", () => {
    const use = (id: string, command: string) => ({
      type: "assistant",
      message: { id, content: [{ type: "tool_use", id, name: "Bash", input: { command } }] },
    });
    const failed = (id: string) => ({
      type: "user",
      message: { content: [{ type: "tool_result", tool_use_id: id, is_error: true }] },
    });

    expect(
      claudeStats([use("a", "harnix skill harnix-plan --raw"), use("b", "harnix epic nope"), failed("b")]),
    ).toMatchObject({ skillLoads: 0, cliSkillLoads: 1, harnixErrors: 1 });
  });
});
