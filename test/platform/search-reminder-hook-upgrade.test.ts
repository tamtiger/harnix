import { createHash } from "node:crypto";
import { access, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { uninstallGlobalIntegrations } from "src/commands/global-uninstall.js";
import { updateGlobalPlatforms } from "src/commands/global-update.js";
import { setupPlatforms } from "src/commands/setup.js";
import { ANTIGRAVITY_GLOBAL_CONTEXT_HOOK } from "src/configurators/antigravity.js";
import { KIRO_GLOBAL_CONTEXT_HOOK } from "src/configurators/kiro.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const temporaryUserHome = useTemporaryUserHomes("harnix-reminder-hook-home-");

/** The hook files of 3.3.7: prompt-time context only, no tool-time entry. */
const platforms = [
  {
    platform: "kiro",
    hook: [".kiro", "hooks", "harnix-context.json"],
    manifest: [".kiro", "harnix", "managed.json"],
    entry: "hooks/harnix-context.json",
    previous: { version: "v1", hooks: [KIRO_GLOBAL_CONTEXT_HOOK.hooks[0]] },
  },
  {
    platform: "antigravity",
    hook: [".gemini", "config", "plugins", "harnix", "hooks.json"],
    manifest: [".gemini", "config", "plugins", "harnix", ".managed.json"],
    entry: "hooks.json",
    previous: { "harnix-context": { PreInvocation: ANTIGRAVITY_GLOBAL_CONTEXT_HOOK["harnix-context"].PreInvocation } },
  },
] as const;

async function installPrevious(target: (typeof platforms)[number], edited: boolean) {
  const home = await temporaryUserHome();
  const options = {
    commandLookup: async () => true,
    environment: { CODEX_HOME: join(home, "codex") },
    homeResolver: async () => home,
    platforms: [target.platform],
  };
  await setupPlatforms(options);
  const hookPath = join(home, ...target.hook);
  const manifestPath = join(home, ...target.manifest);
  const previous = `${JSON.stringify(target.previous, null, 2)}\n`;
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
    entries: Array<{ path: string; generatedHash: string; generatorVersion: string }>;
  };
  const entry = manifest.entries.find((candidate) => candidate.path === target.entry);
  if (entry === undefined) throw new Error("Expected the owned hook entry.");
  entry.generatedHash = createHash("sha256").update(previous).digest("hex");
  entry.generatorVersion = "3.3.7";
  const onDisk = edited ? previous.replace('"timeout": 5', '"timeout": 99') : previous;
  await writeFile(hookPath, onDisk);
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { home, hookPath, onDisk, options };
}

describe.each(platforms)("$platform search reminder hook lifecycle", (target) => {
  it("should_add_the_tool_hook_on_update_and_remove_it_on_uninstall_when_the_old_hook_is_unmodified", async () => {
    const { home, hookPath, options } = await installPrevious(target, false);

    const updated = await updateGlobalPlatforms(options);

    expect(updated.platforms[0]).toMatchObject({ platform: target.platform, readiness: "installed" });
    await expect(readFile(hookPath, "utf8")).resolves.toContain("PostToolUse");
    await uninstallGlobalIntegrations({
      environment: options.environment,
      homeResolver: options.homeResolver,
      platforms: [target.platform],
      yes: true,
    });
    await expect(access(join(home, ...target.hook))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("should_keep_a_user_edited_hook_when_update_finds_it_changed", async () => {
    const { hookPath, onDisk, options } = await installPrevious(target, true);

    const updated = await updateGlobalPlatforms(options);

    expect(updated.platforms[0]).toMatchObject({ platform: target.platform, readiness: "drifted" });
    await expect(readFile(hookPath, "utf8")).resolves.toBe(onDisk);
  });
});
