import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { applyPlans, buildPlans, captureSnapshot } from "src/core/global/transaction.js";
import { GlobalManagedTransactionError, type TargetState } from "src/core/global/types.js";
import { encodeForeign, FOREIGN_ENCODINGS } from "test/support/encodings.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const temporaryUserHome = useTemporaryUserHomes("harnix-transaction-");

describe("global managed transactions", () => {
  it("plans only changed targets and puts the manifest last", async () => {
    const home = await temporaryUserHome();
    await writeFile(join(home, "a.md"), "old");
    const changed: TargetState = {
      relativePath: "a.md",
      absolutePath: join(home, "a.md"),
      original: "old",
      current: "new",
    };
    const same: TargetState = {
      relativePath: "b.md",
      absolutePath: join(home, "b.md"),
      original: undefined,
      current: undefined,
    };

    const plans = await buildPlans(
      new Map([
        ["a.md", changed],
        ["b.md", same],
      ]),
      join(home, "managed.json"),
      "{}\n",
      "managed.json",
      undefined,
    );

    expect(plans.map((plan) => plan.label)).toEqual(["a.md", "managed.json"]);
  });

  it("rolls back earlier writes when a later write fails", async () => {
    const home = await temporaryUserHome();
    const first = join(home, "first.md");
    const second = join(home, "second.md");
    await writeFile(first, "one");
    await writeFile(second, "two");
    const plans = [
      { path: first, label: "first.md", output: "ONE", snapshot: await captureSnapshot(first) },
      { path: second, label: "second.md", output: "TWO", snapshot: await captureSnapshot(second) },
    ];
    const writer = async (path: string, content: string): Promise<void> => {
      if (path === second) throw new Error("disk full");
      await writeFile(path, content);
    };

    await expect(applyPlans(plans, writer, () => Promise.resolve())).rejects.toBeInstanceOf(
      GlobalManagedTransactionError,
    );

    expect(await readFile(first, "utf8")).toBe("one");
    expect(await readFile(second, "utf8")).toBe("two");
  });

  it("restores the exact bytes, BOM included, when a later write fails", async () => {
    const home = await temporaryUserHome();
    const first = join(home, "first.md");
    const second = join(home, "second.md");
    const original = Buffer.from("\ufeffXin chào\r\n", "utf8");
    await writeFile(first, original);
    await writeFile(second, "two");
    const plans = [
      { path: first, label: "first.md", output: "ONE", snapshot: await captureSnapshot(first) },
      { path: second, label: "second.md", output: "TWO", snapshot: await captureSnapshot(second) },
    ];
    const writer = async (path: string, content: string): Promise<void> => {
      if (path === second) throw new Error("disk full");
      await writeFile(path, content);
    };

    await expect(applyPlans(plans, writer, () => Promise.resolve())).rejects.toMatchObject({
      rollback: { restored: ["first.md"], partial: [] },
    });

    expect((await readFile(first)).equals(original)).toBe(true);
  });

  it.each(FOREIGN_ENCODINGS)("never snapshots a %s file as text", async (encoding) => {
    const path = join(await temporaryUserHome(), "a.md");
    await writeFile(path, encodeForeign("one\n", encoding));

    await expect(captureSnapshot(path)).rejects.toThrow("UTF-8");
  });

  it("reports a file that turned unreadable during the transaction as partial and leaves its bytes", async () => {
    const home = await temporaryUserHome();
    const first = join(home, "first.md");
    const second = join(home, "second.md");
    await writeFile(first, "one");
    await writeFile(second, "two");
    const foreign = encodeForeign("someone else\n", "utf16-bom");
    const plans = [
      { path: first, label: "first.md", output: "ONE", snapshot: await captureSnapshot(first) },
      { path: second, label: "second.md", output: "TWO", snapshot: await captureSnapshot(second) },
    ];
    const writer = async (path: string, content: string): Promise<void> => {
      if (path === first) return writeFile(path, content);
      await writeFile(first, foreign);
      throw new Error("disk full");
    };

    await expect(applyPlans(plans, writer, () => Promise.resolve())).rejects.toMatchObject({
      rollback: { partial: ["first.md"] },
    });

    expect((await readFile(first)).equals(foreign)).toBe(true);
  });

  it("refuses to apply when a target changed after planning", async () => {
    const home = await temporaryUserHome();
    const path = join(home, "a.md");
    await writeFile(path, "one");
    const plan = { path, label: "a.md", output: "ONE", snapshot: await captureSnapshot(path) };
    await writeFile(path, "changed by someone else");

    await expect(applyPlans([plan], writeFile, () => Promise.resolve())).rejects.toBeInstanceOf(
      GlobalManagedTransactionError,
    );
    expect(await readFile(path, "utf8")).toBe("changed by someone else");
  });
});
