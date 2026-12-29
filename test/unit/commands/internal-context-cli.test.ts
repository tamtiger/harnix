import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { parseOptionalHookInput, runInternalContextCommand } from "src/commands/internal-context-cli.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-context-cli-");

afterEach(() => vi.restoreAllMocks());

function captureStdout(): { writes: () => string[] } {
  const spy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  return { writes: () => spy.mock.calls.map((call) => String(call[0])) };
}

describe("parseOptionalHookInput", () => {
  it("returns undefined for missing or blank input", () => {
    expect(parseOptionalHookInput(undefined)).toBeUndefined();
    expect(parseOptionalHookInput("")).toBeUndefined();
    expect(parseOptionalHookInput("  \n\t ")).toBeUndefined();
  });

  it("parses well-formed JSON of any shape", () => {
    expect(parseOptionalHookInput('{"cwd":"/work","hook_event_name":"UserPromptSubmit"}')).toEqual({
      cwd: "/work",
      hook_event_name: "UserPromptSubmit",
    });
    expect(parseOptionalHookInput("[1,2]")).toEqual([1, 2]);
    expect(parseOptionalHookInput(" 42 ")).toBe(42);
  });

  it("treats malformed JSON as absent input instead of throwing", () => {
    expect(parseOptionalHookInput("{not-json")).toBeUndefined();
    expect(parseOptionalHookInput('{"cwd":')).toBeUndefined();
  });
});

describe("runInternalContextCommand", () => {
  it("is an output-free no-op outside an initialized project", async () => {
    const uninitialized = await temporaryRepository();
    const stdout = captureStdout();

    await runInternalContextCommand({ platform: "codex", fallbackCwd: uninitialized });
    await runInternalContextCommand({
      platform: "kiro",
      hookInput: '{"cwd":"' + "x".repeat(10) + '"}',
      fallbackCwd: uninitialized,
    });

    expect(stdout.writes()).toEqual([]);
  });

  it("writes exactly one newline-terminated document for an initialized project", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const stdout = captureStdout();

    await runInternalContextCommand({ platform: "codex", fallbackCwd: root });

    const writes = stdout.writes();
    expect(writes).toHaveLength(1);
    expect(writes[0]!.endsWith("\n")).toBe(true);
    expect(writes[0]!.trim().length).toBeGreaterThan(0);
  });

  it("falls back to the given cwd when the hook input is malformed JSON", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const stdout = captureStdout();

    await runInternalContextCommand({ platform: "codex", hookInput: "{not-json", fallbackCwd: root });
    const fromMalformed = stdout.writes();
    await runInternalContextCommand({ platform: "codex", fallbackCwd: root });

    expect(fromMalformed).toHaveLength(1);
    expect(stdout.writes()).toEqual([fromMalformed[0], fromMalformed[0]]);
  });

  it("defaults the fallback cwd to the current directory", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const original = process.cwd();
    const stdout = captureStdout();
    process.chdir(root);
    try {
      await runInternalContextCommand({ platform: "codex" });
    } finally {
      process.chdir(original);
    }

    expect(stdout.writes()).toHaveLength(1);
  });
});

function preToolUse(cwd: string, pattern: string, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    cwd,
    hook_event_name: "PreToolUse",
    session_id: "session-1",
    tool_input: { pattern },
    tool_name: "Grep",
    ...extra,
  });
}

describe("runInternalContextCommand for PreToolUse", () => {
  it("writes one reminder document for a symbol search in an initialized project", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const stdout = captureStdout();

    await runInternalContextCommand({
      platform: "claude",
      hookInput: preToolUse(root, "holds_stock"),
      fallbackCwd: root,
    });

    const writes = stdout.writes();
    expect(writes).toHaveLength(1);
    const output = JSON.parse(writes[0]!) as {
      hookSpecificOutput: { hookEventName: string; additionalContext: string };
    };
    expect(output.hookSpecificOutput.hookEventName).toBe("PreToolUse");
    expect(output.hookSpecificOutput.additionalContext).toContain("--refs holds_stock");
  });

  it("prints the delegation preamble for a subagent tool in an initialized project and nothing outside", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const uninitialized = await temporaryRepository();
    const stdout = captureStdout();

    await runInternalContextCommand({
      platform: "claude",
      hookInput: JSON.stringify({
        cwd: root,
        hook_event_name: "PreToolUse",
        tool_input: { description: "scan", prompt: "go" },
        tool_name: "Task",
      }),
      fallbackCwd: root,
    });
    await runInternalContextCommand({
      platform: "claude",
      hookInput: JSON.stringify({ cwd: uninitialized, hook_event_name: "PreToolUse", tool_name: "Task" }),
      fallbackCwd: uninitialized,
    });

    const writes = stdout.writes();
    expect(writes).toHaveLength(1);
    expect(writes[0]).toContain("harnix repo-map");
    expect(writes[0]).toContain("file:line");
  });

  it("is silent for a text search, another tool, or a non-Claude platform", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const stdout = captureStdout();

    await runInternalContextCommand({
      platform: "claude",
      hookInput: preToolUse(root, "two words"),
      fallbackCwd: root,
    });
    await runInternalContextCommand({
      platform: "claude",
      hookInput: preToolUse(root, "holds_stock", { tool_name: "Read" }),
      fallbackCwd: root,
    });
    await runInternalContextCommand({
      platform: "codex",
      hookInput: preToolUse(root, "holds_stock"),
      fallbackCwd: root,
    });

    expect(stdout.writes()).toEqual([]);
  });

  it("is an output-free no-op outside an initialized project", async () => {
    const uninitialized = await temporaryRepository();
    const stdout = captureStdout();

    await runInternalContextCommand({
      platform: "claude",
      hookInput: preToolUse(uninitialized, "holds_stock"),
      fallbackCwd: uninitialized,
    });

    expect(stdout.writes()).toEqual([]);
  });

  it("writes nothing to the project: no session cache slot, no tmp directory", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const stdout = captureStdout();

    await runInternalContextCommand({
      platform: "claude",
      hookInput: preToolUse(root, "holds_stock"),
      fallbackCwd: root,
    });
    await runInternalContextCommand({
      platform: "claude",
      hookInput: preToolUse(root, "holds_stock"),
      fallbackCwd: root,
    });

    expect(stdout.writes()).toHaveLength(2);
    expect(existsSync(join(root, ".harnix", "tmp", "context-cache"))).toBe(false);
  });

  it("keeps UserPromptSubmit behavior: context text, never the reminder JSON", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const stdout = captureStdout();

    await runInternalContextCommand({
      platform: "claude",
      hookInput: JSON.stringify({ cwd: root, hook_event_name: "UserPromptSubmit" }),
      fallbackCwd: root,
    });

    const writes = stdout.writes();
    expect(writes).toHaveLength(1);
    expect(writes[0]).toContain("repo-map");
    expect(writes[0]).not.toContain("hookSpecificOutput");
  });
});

describe("PreToolUse reminders shown once per session", () => {
  const event = (cwd: string, tool: object, session: string | undefined = "session-1"): string =>
    JSON.stringify({ cwd, hook_event_name: "PreToolUse", ...(session && { session_id: session }), ...tool });
  const pipe = { tool_name: "Bash", tool_input: { command: "npm test | tail -5" } };
  const agent = { tool_name: "Task", tool_input: { prompt: "go" } };

  it("shows each kind once in a session, again in another one, and always repeats a symbol hint", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const stdout = captureStdout();
    const send = async (hookInput: string): Promise<number> => {
      const before = stdout.writes().length;
      await runInternalContextCommand({ platform: "claude", hookInput, fallbackCwd: root });
      return stdout.writes().length - before;
    };

    expect(await send(event(root, pipe))).toBe(1);
    expect(await send(event(root, pipe))).toBe(0);
    expect(await send(event(root, agent))).toBe(1);
    expect(await send(event(root, agent))).toBe(0);
    expect(await send(event(root, pipe, "session-2"))).toBe(1);
    expect(await send(preToolUse(root, "holds_stock"))).toBe(1);
    expect(await send(preToolUse(root, "holds_stock"))).toBe(1);
    expect(existsSync(join(root, ".harnix", "tmp", "context-cache"))).toBe(false);
  });

  it("repeats the reminder without a session id and when the slot cannot be written", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const stdout = captureStdout();
    const send = (hookInput: string) => runInternalContextCommand({ platform: "claude", hookInput, fallbackCwd: root });

    await send(event(root, agent, ""));
    await send(event(root, agent, ""));
    await mkdir(join(root, ".harnix", "tmp"), { recursive: true });
    await writeFile(join(root, ".harnix", "tmp", "hint-cache"), "a file, not a folder");
    await send(event(root, agent));
    await send(event(root, agent));
    expect(stdout.writes()).toHaveLength(4);
  });
});

describe("repo-map reminder after a symbol search (PostToolUse)", () => {
  const kiro = (cwd: string, command: string, extra: Record<string, unknown> = {}): string =>
    JSON.stringify({
      cwd,
      hook_event_name: "PostToolUse",
      session_id: "session-1",
      tool_name: "execute_pwsh",
      tool_input: { command },
      ...extra,
    });
  const antigravity = (cwd: string, command: string, extra: Record<string, unknown> = {}): string =>
    JSON.stringify({
      cwd,
      hookEventName: "PostToolUse",
      conversationId: "conversation-1",
      workspacePaths: [cwd],
      toolCall: { name: "run_command", args: { CommandLine: command } },
      ...extra,
    });
  const later = (cwd: string, extra: Record<string, unknown> = {}): string =>
    JSON.stringify({
      cwd,
      hookEventName: "PreInvocation",
      conversationId: "conversation-1",
      workspacePaths: [cwd],
      invocationNum: 1,
      ...extra,
    });

  async function project(): Promise<string> {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    return root;
  }

  function sender(stdout: { writes: () => string[] }) {
    return async (platform: "kiro" | "antigravity" | "codex" | "claude", cwd: string, hookInput: string) => {
      const before = stdout.writes().length;
      await runInternalContextCommand({ platform, hookInput, fallbackCwd: cwd });
      return stdout.writes().slice(before).join("");
    };
  }

  it.each([
    ["execute_pwsh", { command: "git grep -n holds_stock" }],
    ["execute_bash", { command: "grep -rn holds_stock src" }],
    ["grep_search", { query: "holds_stock" }],
  ])("tells a Kiro agent once per session after %s", async (tool, input) => {
    const root = await project();
    const send = sender(captureStdout());
    const event = kiro(root, "", { tool_name: tool, tool_input: input });

    const first = JSON.parse(await send("kiro", root, event)) as {
      hookSpecificOutput: { hookEventName: string; additionalContext: string };
    };
    expect(first.hookSpecificOutput.hookEventName).toBe("PostToolUse");
    expect(first.hookSpecificOutput.additionalContext).toContain("harnix repo-map --refs <symbol>");
    expect(await send("kiro", root, event)).toBe("");
    expect(await send("kiro", root, kiro(root, "git grep other_symbol", { session_id: "session-2" }))).not.toBe("");
  });

  it("hands an Antigravity search to the next model call, once per conversation", async () => {
    const root = await project();
    const send = sender(captureStdout());

    expect(await send("antigravity", root, later(root))).toBe('{"injectSteps":[]}\n');
    expect(await send("antigravity", root, antigravity(root, "git grep -n holds_stock"))).toBe("");
    const injected = await send("antigravity", root, later(root));
    expect(injected).toContain("ephemeralMessage");
    expect(injected).toContain("harnix repo-map --refs <symbol>");
    expect(injected).not.toContain("holds_stock");
    expect(await send("antigravity", root, later(root))).toBe('{"injectSteps":[]}\n');
    await send("antigravity", root, antigravity(root, "git grep -n holds_stock"));
    expect(await send("antigravity", root, later(root))).toBe('{"injectSteps":[]}\n');
  });

  it("stays silent for a text search, another platform, no session id or a slot it cannot write", async () => {
    const root = await project();
    const send = sender(captureStdout());

    expect(await send("kiro", root, kiro(root, "git grep 'two words'"))).toBe("");
    expect(await send("kiro", root, kiro(root, "echo hello"))).toBe("");
    expect(await send("kiro", root, kiro(root, "git grep holds_stock", { session_id: "" }))).toBe("");
    expect(await send("kiro", root, kiro(root, "git grep holds_stock", { tool_input: 5 }))).toBe("");
    expect(await send("codex", root, kiro(root, "git grep holds_stock"))).toBe("");
    expect(await send("claude", root, kiro(root, "git grep holds_stock"))).toBe("");
    expect(existsSync(join(root, ".harnix", "tmp", "hint-cache"))).toBe(false);
    await mkdir(join(root, ".harnix", "tmp"), { recursive: true });
    await writeFile(join(root, ".harnix", "tmp", "hint-cache"), "a file, not a folder");
    expect(await send("kiro", root, kiro(root, "git grep holds_stock"))).toBe("");
    expect(await send("antigravity", root, antigravity(root, "git grep holds_stock"))).toBe("");
  });

  it("stays silent outside an initialized project and stores nothing of the command", async () => {
    const uninitialized = await temporaryRepository();
    const root = await project();
    const send = sender(captureStdout());

    expect(await send("kiro", uninitialized, kiro(uninitialized, "git grep holds_stock"))).toBe("");
    expect(existsSync(join(uninitialized, ".harnix"))).toBe(false);
    await send("antigravity", root, antigravity(root, "git grep holds_stock"));
    const cache = join(root, ".harnix", "tmp", "hint-cache");
    const [slot] = await readdir(cache);
    expect(await readFile(join(cache, slot!), "utf8")).toBe('{"state":"pending"}');
  });
});
