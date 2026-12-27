import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { HOOK_SEEN_INTERVAL_MS, readHooksSeen, recordHookSeen } from "src/core/context/hook-seen.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories();
const START = Date.parse("2026-12-28T00:00:00.000Z");
const slot = (root: string, platform = "claude") => join(root, ".harnix", "tmp", "hook-seen", `${platform}.json`);

async function project(): Promise<string> {
  const root = await temporaryRepository();
  await initializeUtcProject(root);
  return root;
}

describe("hook last seen", () => {
  it("lists the platforms with a hook, null until each one ran", async () => {
    const root = await project();
    expect(await readHooksSeen(root)).toEqual([
      { platform: "kiro", lastSeen: null },
      { platform: "antigravity", lastSeen: null },
      { platform: "codex", lastSeen: null },
      { platform: "claude", lastSeen: null },
    ]);

    await recordHookSeen(root, "claude", START);

    expect((await readHooksSeen(root)).filter((hook) => hook.lastSeen !== null)).toEqual([
      { platform: "claude", lastSeen: "2026-12-28T00:00:00.000+00:00" },
    ]);
  });

  it("writes at most once an hour, and again when the recorded time lies in the future", async () => {
    const root = await project();
    const seen = async () => (await readHooksSeen(root)).find((hook) => hook.platform === "claude")?.lastSeen;
    await recordHookSeen(root, "claude", START);
    await recordHookSeen(root, "claude", START + HOOK_SEEN_INTERVAL_MS - 1);
    expect(await seen()).toBe("2026-12-28T00:00:00.000+00:00");
    await recordHookSeen(root, "claude", START + HOOK_SEEN_INTERVAL_MS);
    expect(await seen()).toBe("2026-12-28T01:00:00.000+00:00");
    await recordHookSeen(root, "claude", START - 1);
    expect(await seen()).toBe("2026-12-27T23:59:59.999+00:00");
  });

  it.each(["not json", "{}", "null", '{"lastSeen":5}', '{"lastSeen":"<b>soon</b>"}'])(
    "reads a broken record as never seen and replaces it: %s",
    async (text) => {
      const root = await project();
      await mkdir(join(root, ".harnix", "tmp", "hook-seen"), { recursive: true });
      await writeFile(slot(root), text);
      expect((await readHooksSeen(root)).every((hook) => hook.lastSeen === null)).toBe(true);
      await recordHookSeen(root, "claude", START);
      expect(JSON.parse(await readFile(slot(root), "utf8"))).toEqual({ lastSeen: "2026-12-28T00:00:00.000+00:00" });
    },
  );

  it("never throws when the record cannot be written", async () => {
    const root = await project();
    await mkdir(join(root, ".harnix", "tmp"), { recursive: true });
    await writeFile(join(root, ".harnix", "tmp", "hook-seen"), "a file where the folder should be");

    await expect(recordHookSeen(root, "claude", START)).resolves.toBeUndefined();
    expect((await readHooksSeen(root)).every((hook) => hook.lastSeen === null)).toBe(true);
  });

  it("creates nothing in a folder that is not a project", async () => {
    const root = await temporaryRepository();
    await recordHookSeen(root, "claude", START);
    expect(existsSync(join(root, ".harnix"))).toBe(false);
  });
});
