import { describe, expect, it } from "vitest";

import { codexStats, readCodex } from "src/core/tools/session/codex.js";
import { useDisposableHome } from "test/support/session-fixtures.js";

const disposable = useDisposableHome();
const count = (total: object) => ({
  type: "event_msg",
  payload: { type: "token_count", info: { total_token_usage: total } },
});

describe("Codex rollouts", () => {
  it("counts task turns and shell calls of both call kinds, and takes the last running token total", () => {
    const stats = codexStats([
      { type: "event_msg", payload: { type: "task_started" } },
      { type: "response_item", payload: { type: "function_call", name: "exec_command" } },
      { type: "response_item", payload: { type: "custom_tool_call", name: "exec" } },
      { type: "response_item", payload: { type: "function_call", name: "spawn_agent" } },
      count({ input_tokens: 10, output_tokens: 2 }),
      count({ input_tokens: 30, cached_input_tokens: 20, cache_write_input_tokens: 4, output_tokens: 8 }),
    ]);
    expect(stats).toEqual({
      userTurns: 1,
      commands: 2,
      toolErrors: null,
      skillLoads: null,
      cliSkillLoads: 0,
      harnixErrors: null,
      tokens: { input: 30, output: 8, cacheRead: 20, cacheWrite: 4 },
    });
  });

  it("reads rollout files under CODEX_HOME or ~/.codex/sessions only", () => {
    const { home, write } = disposable();
    write(".codex/sessions/2026/12/01/rollout-a.jsonl", [{ type: "event_msg", payload: { type: "task_started" } }]);
    write(".codex/sessions/2026/12/01/other.jsonl", [{}]);
    const report = readCodex({ home, env: {}, since: undefined });
    expect(report).toMatchObject({ platform: "codex", supported: true, sessions: 1, userTurns: 1, toolErrors: null });
  });
});

describe("Codex argv shell calls", () => {
  it("reads a harnix command given as an argument list or wrapped by a shell", () => {
    const call = (command: string[]) => ({
      type: "response_item",
      payload: { type: "function_call", name: "shell", arguments: JSON.stringify({ command }) },
    });

    expect(
      codexStats([
        call(["harnix", "skill", "harnix-plan", "--raw"]),
        call(["bash", "-lc", "harnix skill harnix-verify --raw"]),
      ]),
    ).toMatchObject({ commands: 2, cliSkillLoads: 2 });
  });
});
