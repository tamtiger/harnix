import { Readable } from "node:stream";
import { afterEach, describe, expect, it, vi } from "vitest";

import { canonicalInternalContextPlatform, runEntrypoint } from "src/cli.js";
import { initializeProject } from "src/commands/init.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

describe("CLI internal-context fast path", () => {
  it("should_select_only_the_canonical_hook_command_shape", () => {
    expect(canonicalInternalContextPlatform(["node", "harnix", "context", "--platform", "antigravity"])).toBe(
      "antigravity",
    );
    expect(canonicalInternalContextPlatform(["node", "harnix", "context", "--platform", "kiro"])).toBe("kiro");
    expect(canonicalInternalContextPlatform(["node", "harnix", "context", "--platform", "codex"])).toBe("codex");
    expect(canonicalInternalContextPlatform(["node", "harnix", "context", "--platform", "claude"])).toBe("claude");
  });

  it("should_keep_noncanonical_or_invalid_commands_on_the_regular_cli_path", () => {
    expect(canonicalInternalContextPlatform(["node", "harnix", "context", "--platform=antigravity"])).toBeUndefined();
    expect(canonicalInternalContextPlatform(["node", "harnix", "context", "--platform", "unknown"])).toBeUndefined();
    expect(
      canonicalInternalContextPlatform(["node", "harnix", "context", "--platform", "antigravity", "--extra"]),
    ).toBeUndefined();
    expect(
      canonicalInternalContextPlatform(["node", "harnix", "internal", "context", "--platform", "antigravity"]),
    ).toBeUndefined();
  });
});

describe("CLI internal-context hook input", () => {
  const temporaryRepository = useTemporaryRepositories("harnix-cli-hook-");

  afterEach(() => vi.restoreAllMocks());

  it("should_read_a_tool_event_whose_output_is_far_larger_than_the_workflow_input_limit", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const event = JSON.stringify({
      cwd: root,
      hook_event_name: "PostToolUse",
      session_id: "session-1",
      tool_name: "execute_pwsh",
      tool_input: { command: "git grep -n holds_stock" },
      tool_response: "x".repeat(200_000),
    });
    const write = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const stdin = Object.getOwnPropertyDescriptor(process, "stdin")!;
    Object.defineProperty(process, "stdin", { configurable: true, value: Readable.from([Buffer.from(event)]) });
    try {
      await runEntrypoint(["node", "harnix", "context", "--platform", "kiro"]);
    } finally {
      Object.defineProperty(process, "stdin", stdin);
    }

    expect(write.mock.calls.map((call) => String(call[0])).join("")).toContain("harnix repo-map --refs <symbol>");
  });
});
