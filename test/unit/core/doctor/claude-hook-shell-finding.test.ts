import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { configuratorPlans, setupPlatforms } from "src/commands/setup.js";
import { claudeHookShellFormLabels } from "src/core/doctor/claude-hook-shell-finding.js";
import { globalTargets } from "src/core/global/targets.js";
import { resolveSelectedUserPlatformRoots } from "src/core/platform/user-paths.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const temporaryUserHome = useTemporaryUserHomes("harnix-claude-shell-finding-");
const UPDATED = ["settings.json#claude-global-context-hook", "settings.json#claude-global-pretool-hook"];

async function claudeTarget(home: string, platform: NodeJS.Platform) {
  const environment = { CODEX_HOME: join(home, "codex-home") };
  const roots = await resolveSelectedUserPlatformRoots(["claude"], { homeResolver: async () => home, environment });
  const plans = configuratorPlans(platform);
  const [target] = globalTargets(["claude"], roots);
  if (target === undefined) throw new Error("No claude target.");
  return { ...target, desired: plans.desired(target.planKey), memberMatchers: plans.memberMatchers(target.planKey) };
}

describe("claudeHookShellFormLabels", () => {
  it("returns the labels whose only difference is the missing shell field", async () => {
    const home = await temporaryUserHome();
    await setupPlatforms({
      commandLookup: async () => true,
      environment: { CODEX_HOME: join(home, "codex-home") },
      homeResolver: async () => home,
      platforms: ["claude"],
      hookPlatform: "linux",
    });

    expect(await claudeHookShellFormLabels(await claudeTarget(home, "win32"), UPDATED)).toEqual(UPDATED);
    expect(await claudeHookShellFormLabels(await claudeTarget(home, "linux"), UPDATED)).toEqual([]);
    expect(await claudeHookShellFormLabels(await claudeTarget(home, "win32"), [])).toEqual([]);
  });

  it("leaves a hook the user changed beyond the shell field, and an unreadable settings file, as they were", async () => {
    const home = await temporaryUserHome();
    await setupPlatforms({
      commandLookup: async () => true,
      environment: { CODEX_HOME: join(home, "codex-home") },
      homeResolver: async () => home,
      platforms: ["claude"],
      hookPlatform: "linux",
    });
    const path = join(home, ".claude", "settings.json");
    const original = await readFile(path, "utf8");
    await writeFile(path, original.replaceAll('"timeout": 5', '"timeout": 30'));

    expect(await claudeHookShellFormLabels(await claudeTarget(home, "win32"), UPDATED)).toEqual([]);

    await writeFile(path, "not json");
    expect(await claudeHookShellFormLabels(await claudeTarget(home, "win32"), UPDATED)).toEqual([]);
  });
});
