import { describe, expect, it } from "vitest";

import { antigravityStats, readAntigravity } from "src/core/tools/session/antigravity.js";
import { useDisposableHome } from "test/support/session-fixtures.js";

const disposable = useDisposableHome();

describe("Antigravity CLI transcripts", () => {
  it("counts user input, run_command and skill_ calls, model error records and sums tokens", () => {
    const stats = antigravityStats([
      { type: "USER_INPUT", source: "USER_EXPLICIT" },
      {
        type: "PLANNER_RESPONSE",
        source: "MODEL",
        input_tokens: 10,
        output_tokens: 3,
        cache_read_tokens: 5,
        tool_calls: [{ name: "run_command" }, { name: "skill_harnix-plan" }, { name: "view_file" }],
      },
      { type: "PLANNER_RESPONSE", source: "MODEL", input_tokens: 1, output_tokens: 1, tool_calls: [] },
      { type: "GENERIC", source: "MODEL", status: "ERROR" },
      { type: "GENERIC", source: "MODEL", error: "x" },
      { type: "ERROR_MESSAGE", source: "SYSTEM", status: "DONE" },
    ]);
    expect(stats).toEqual({
      userTurns: 1,
      commands: 1,
      toolErrors: 2,
      skillLoads: 1,
      tokens: { input: 11, output: 4, cacheRead: 5, cacheWrite: 0 },
    });
  });

  it("reads transcript_full.jsonl below the brain directory", () => {
    const { home, write } = disposable();
    write(".gemini/antigravity-cli/brain/abc/.system_generated/logs/transcript_full.jsonl", [{ type: "USER_INPUT" }]);
    expect(readAntigravity({ home, env: {}, since: undefined })).toMatchObject({
      platform: "antigravity",
      sessions: 1,
      userTurns: 1,
    });
  });
});
