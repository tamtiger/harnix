import { describe, expect, it } from "vitest";

import { SENTINEL_PROMPT, useDisposableHome } from "test/support/session-fixtures.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const disposable = useDisposableHome();

describe("harnix tool session-report", () => {
  it("reports every platform Harnix supports, with supported:false and a reason where nothing can be read", async () => {
    const ws = workspace();
    const { home, write } = disposable();
    write(".claude/projects/p/s.jsonl", [{ type: "user", message: { content: SENTINEL_PROMPT } }]);
    const { output, exitCode } = await ws.run(["session-report"], { home, env: {} });
    const platforms = output.platforms as {
      platform: string;
      supported: boolean;
      reason?: string;
      sessions?: number;
    }[];
    expect(exitCode).toBe(0);
    expect(platforms.map((entry) => entry.platform)).toEqual([
      "claude",
      "codex",
      "kiro",
      "antigravity",
      "opencode",
      "cursor",
    ]);
    expect(platforms.find((entry) => entry.platform === "claude")).toMatchObject({ supported: true, sessions: 1 });
    expect(platforms.find((entry) => entry.platform === "cursor")).toMatchObject({ supported: false });
    expect((output.supported as string[]).includes("cursor")).toBe(false);
  });

  it("never prints a prompt, a message, a command or a machine path", async () => {
    const ws = workspace();
    const { home, write } = disposable();
    write(".claude/projects/p/s.jsonl", [
      { type: "user", message: { content: SENTINEL_PROMPT }, cwd: home },
      {
        type: "assistant",
        message: {
          id: "m",
          content: [{ type: "tool_use", name: "Bash", input: { command: `rm ${SENTINEL_PROMPT}` } }],
        },
      },
    ]);
    const text = JSON.stringify((await ws.run(["session-report"], { home, env: {} })).output);
    expect(text).not.toContain(SENTINEL_PROMPT);
    expect(text).not.toContain(home);
    expect(text).not.toContain(home.replace(/\\/gu, "/"));
  });

  it("filters by platform and by --since, and validates both", async () => {
    const ws = workspace();
    const { home, write } = disposable();
    write(".claude/projects/p/old.jsonl", [{ type: "user", message: { content: "a" } }], new Date("2020-01-01"));
    write(".claude/projects/p/new.jsonl", [{ type: "user", message: { content: "b" } }], new Date("2026-06-01"));
    const only = await ws.run(["session-report", "--platform", "claude", "--since", "2025-01-01"], { home, env: {} });
    expect(only.output.platforms).toHaveLength(1);
    expect(only.output.platforms).toMatchObject([{ platform: "claude", sessions: 1 }]);
    await expect(ws.run(["session-report", "--platform", "gemini"])).rejects.toThrow(
      /Unknown platform gemini[\s\S]*claude\|codex/u,
    );
    await expect(ws.run(["session-report", "--since", "yesterday"])).rejects.toThrow(/--since must be a date/u);
  });
});
