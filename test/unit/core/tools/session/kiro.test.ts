import { describe, expect, it } from "vitest";

import { kiroStats, readKiro } from "src/core/tools/session/kiro.js";
import { useDisposableHome } from "test/support/session-fixtures.js";

const disposable = useDisposableHome();

describe("Kiro sessions", () => {
  it("counts user turns, execute_ commands, failed results and disclose_context, and records no tokens", () => {
    const stats = kiroStats([
      { payload: { type: "user" } },
      { payload: { type: "tool_call", toolName: "execute_bash" } },
      { payload: { type: "tool_call", toolName: "disclose_context" } },
      { payload: { type: "tool_call", toolName: "read_files" } },
      { payload: { type: "tool_result", success: false } },
      { payload: { type: "tool_result", success: true } },
    ]);
    expect(stats).toEqual({
      userTurns: 1,
      commands: 1,
      toolErrors: 1,
      skillLoads: 1,
      cliSkillLoads: 0,
      harnixErrors: 0,
      tokens: null,
    });
  });

  it("reads messages.jsonl and says tokens are credits", () => {
    const { home, write } = disposable();
    write(".kiro/sessions/h/sess_1/messages.jsonl", [{ payload: { type: "user" } }]);
    expect(readKiro({ home, env: {}, since: undefined })).toMatchObject({
      platform: "kiro",
      sessions: 1,
      tokens: null,
      tokensReason: "Kiro records credits, not tokens.",
    });
  });
});

describe("Kiro harnix calls", () => {
  it("counts a CLI skill load and a failed harnix command apart from other failures", () => {
    const call = (toolCallId: string, command: string) => ({
      payload: { type: "tool_call", toolName: "execute_bash", toolCallId, args: { command } },
    });
    const failed = (toolCallId: string) => ({ payload: { type: "tool_result", toolCallId, success: false } });

    expect(
      kiroStats([
        call("1", "harnix skill harnix-plan --raw"),
        call("2", "harnix workflow --read-workflow"),
        failed("2"),
        call("3", "dotnet test"),
        failed("3"),
      ]),
    ).toMatchObject({ toolErrors: 2, skillLoads: 0, cliSkillLoads: 1, harnixErrors: 1 });
  });
});
