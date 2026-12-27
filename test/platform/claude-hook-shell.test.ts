import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { diagnoseGlobalIntegrations } from "src/commands/global-doctor.js";
import { uninstallGlobalIntegrations } from "src/commands/global-uninstall.js";
import { updateGlobalPlatforms } from "src/commands/global-update.js";
import { setupPlatforms } from "src/commands/setup.js";
import {
  CLAUDE_GLOBAL_CONTEXT_COMMAND,
  CLAUDE_GLOBAL_HOOK_SELECTOR,
  CLAUDE_GLOBAL_PRETOOL_SELECTOR,
  claudeGlobalContextHookGroupFor,
  claudeGlobalDesiredFiles,
  claudeGlobalPretoolHookGroupFor,
  matchesClaudeGlobalContextHookGroup,
  matchesClaudeGlobalPretoolHookGroup,
} from "src/configurators/claude.js";
import { DOCTOR_FINDING_CODES } from "src/core/doctor/finding-codes.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const temporaryUserHome = useTemporaryUserHomes("harnix-claude-hook-shell-");

const common = (home: string) => ({
  commandLookup: async () => true,
  environment: { CODEX_HOME: join(home, "codex-home") },
  homeResolver: async () => home,
});

async function settingsOf(home: string): Promise<{ hooks: Record<string, unknown[]>; theme?: string }> {
  return JSON.parse(await readFile(join(home, ".claude", "settings.json"), "utf8")) as {
    hooks: Record<string, unknown[]>;
    theme?: string;
  };
}

describe("claude hook shell form", () => {
  it("names PowerShell on win32 only and keeps the other platforms byte for byte", () => {
    for (const platform of ["linux", "darwin"] as const) {
      expect(claudeGlobalContextHookGroupFor(platform)).toEqual({
        hooks: [{ command: CLAUDE_GLOBAL_CONTEXT_COMMAND, timeout: 5, type: "command" }],
      });
      expect(JSON.stringify(claudeGlobalDesiredFiles(platform))).not.toContain("powershell");
    }
    expect(claudeGlobalContextHookGroupFor("win32")).toEqual({
      hooks: [{ command: CLAUDE_GLOBAL_CONTEXT_COMMAND, shell: "powershell", timeout: 5, type: "command" }],
    });
    expect(claudeGlobalPretoolHookGroupFor("win32")).toMatchObject({
      hooks: [{ shell: "powershell" }],
      matcher: "Grep|Bash|PowerShell|Task|Agent",
    });
  });

  it("recognises the group in both forms", () => {
    for (const platform of ["linux", "win32"] as const) {
      expect(
        matchesClaudeGlobalContextHookGroup(claudeGlobalContextHookGroupFor(platform), CLAUDE_GLOBAL_HOOK_SELECTOR),
      ).toBe(true);
      expect(
        matchesClaudeGlobalPretoolHookGroup(claudeGlobalPretoolHookGroupFor(platform), CLAUDE_GLOBAL_PRETOOL_SELECTOR),
      ).toBe(true);
    }
  });

  it("upgrades an installed older hook in place on update, keeps user hooks and removes either form on uninstall", async () => {
    const home = await temporaryUserHome();
    await mkdir(join(home, ".claude"), { recursive: true });
    await writeFile(
      join(home, ".claude", "settings.json"),
      `${JSON.stringify({ hooks: { UserPromptSubmit: [{ hooks: [{ type: "command", command: "my-own-hook" }] }] }, theme: "dark" }, null, 2)}\n`,
    );
    await setupPlatforms({ ...common(home), platforms: ["claude"], hookPlatform: "linux" });
    expect(JSON.stringify(await settingsOf(home))).not.toContain("powershell");

    await updateGlobalPlatforms({ ...common(home), platforms: ["claude"], hookPlatform: "win32" });

    const upgraded = await settingsOf(home);
    expect(upgraded.theme).toBe("dark");
    expect(upgraded.hooks.UserPromptSubmit).toHaveLength(2);
    expect(upgraded.hooks.UserPromptSubmit?.[0]).toEqual({ hooks: [{ type: "command", command: "my-own-hook" }] });
    expect(upgraded.hooks.UserPromptSubmit?.[1]).toEqual(claudeGlobalContextHookGroupFor("win32"));
    expect(upgraded.hooks.PreToolUse).toEqual([claudeGlobalPretoolHookGroupFor("win32")]);

    await uninstallGlobalIntegrations({ ...common(home), platforms: ["claude"], yes: true });
    const after = await settingsOf(home);
    expect(after.hooks.UserPromptSubmit).toEqual([{ hooks: [{ type: "command", command: "my-own-hook" }] }]);
    expect(JSON.stringify(after)).not.toContain(CLAUDE_GLOBAL_CONTEXT_COMMAND);
  });

  it("doctor accepts both forms, reports the older one on win32 as a fixable info and clears it after the update", async () => {
    const home = await temporaryUserHome();
    await setupPlatforms({ ...common(home), platforms: ["claude"], hookPlatform: "linux" });
    const diagnose = async (hookPlatform: NodeJS.Platform) =>
      (await diagnoseGlobalIntegrations({ ...common(home), platforms: ["claude"], hookPlatform }))[0];

    const linux = await diagnose("linux");
    expect(linux?.findings).toEqual([]);

    const older = await diagnose("win32");
    expect(older?.findings).toEqual([
      expect.objectContaining({ code: "claude-hook-shell-form", severity: "info", fixable: true }),
      expect.objectContaining({ code: "claude-hook-shell-form", severity: "info", fixable: true }),
      expect.objectContaining({ code: "claude-hook-shell-form", severity: "info", fixable: true }),
    ]);
    expect(older?.findings.some((entry) => entry.severity !== "info")).toBe(false);
    expect(older?.status).not.toBe("drifted");

    await updateGlobalPlatforms({ ...common(home), platforms: ["claude"], hookPlatform: "win32" });
    expect((await diagnose("win32"))?.findings).toEqual([]);
    expect(DOCTOR_FINDING_CODES).toContain("claude-hook-shell-form");
  });
});
