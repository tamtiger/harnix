import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { SEARCH_REMINDER, claimSearchReminder, takePendingSearchReminder } from "src/core/context/search-reminder.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-search-reminder-");

const take = (r: { root: string; platform: "kiro" | "antigravity"; conversation: string }) =>
  takePendingSearchReminder(r.root, r.platform, r.conversation);

async function reminder(conversation = "c1", platform: "kiro" | "antigravity" = "kiro") {
  const root = await temporaryRepository();
  await mkdir(join(root, ".harnix"), { recursive: true });
  return { root, platform, conversation };
}

describe("search reminder slot", () => {
  it("is claimed once per conversation and platform, also by parallel calls", async () => {
    const first = await reminder();

    const claims = await Promise.all([claimSearchReminder(first, "sent"), claimSearchReminder(first, "sent")]);

    expect(claims.filter(Boolean)).toHaveLength(1);
    expect(await claimSearchReminder({ ...first, conversation: "c2" }, "sent")).toBe(true);
    expect(await claimSearchReminder({ ...first, platform: "antigravity" }, "pending")).toBe(true);
  });

  it("gives a pending reminder exactly once and nothing for a sent or missing one", async () => {
    const pending = await reminder("c1", "antigravity");
    await claimSearchReminder(pending, "pending");
    await claimSearchReminder({ ...pending, conversation: "shown" }, "sent");

    expect(await take(pending)).toBe(SEARCH_REMINDER);
    expect(await take(pending)).toBe("");
    expect(SEARCH_REMINDER).toContain("harnix repo-map --refs <symbol>");
    expect(await take({ ...pending, conversation: "shown" })).toBe("");
    expect(await take({ ...pending, conversation: "never" })).toBe("");
    expect(await takePendingSearchReminder(pending.root, "antigravity", undefined)).toBe("");
  });

  it("fails closed when the slot cannot be written", async () => {
    const broken = await reminder();
    await mkdir(join(broken.root, ".harnix", "tmp"), { recursive: true });
    await writeFile(join(broken.root, ".harnix", "tmp", "hint-cache"), "a file, not a folder");

    expect(await claimSearchReminder(broken, "sent")).toBe(false);
    expect(await take(broken)).toBe("");
  });
});
