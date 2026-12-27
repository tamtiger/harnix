import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { appendMarks, assertNote, isRef, readMarks, type LeftoverMark } from "src/core/leftovers/marks.js";
import { TEST_TIMEZONE, at, createTestProject } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-leftover-marks-");
const REF = "20260929-090000-example/r-1";
const OTHER = "20260929-090000-example/r-2";

async function project(): Promise<string> {
  const root = await temporaryRepository();
  await createTestProject(root);
  return join(root, ".harnix");
}
const fileOf = (harnixRoot: string, developer = "tam"): string =>
  join(harnixRoot, "workspace", developer, "leftovers.jsonl");
const write = (harnixRoot: string, action: "done" | "reopen", refs: string[], minute: number, developer = "tam") =>
  appendMarks({
    harnixRoot,
    developer,
    timezone: TEST_TIMEZONE,
    now: Date.parse(at(minute)),
    action,
    refs,
    ...(action === "done" ? { note: "đã chạy thật" } : {}),
  });
const line = (overrides: { [Key in keyof LeftoverMark]?: LeftoverMark[Key] | undefined }): string =>
  JSON.stringify({
    schemaVersion: 1,
    generator: "harnix",
    id: "mark-1",
    ref: REF,
    action: "done",
    note: "đã xong",
    recordedAt: at(1),
    ...overrides,
  });
async function writeLines(harnixRoot: string, developer: string, lines: string[]): Promise<void> {
  await mkdir(join(harnixRoot, "workspace", developer), { recursive: true });
  await writeFile(fileOf(harnixRoot, developer), lines.join("\n"));
}

describe("leftover marks", () => {
  it("only appends, and the latest line of a ref counts", async () => {
    const root = await project();
    await expect(write(root, "done", [REF, OTHER], 1)).resolves.toEqual({ changed: [REF, OTHER], unchanged: [] });
    const first = await readFile(fileOf(root), "utf8");
    await write(root, "reopen", [REF], 2);

    expect((await readFile(fileOf(root), "utf8")).startsWith(first)).toBe(true);
    const { latest, skippedLines } = await readMarks(root);
    expect([latest.get(REF)?.action, latest.get(OTHER)?.action, skippedLines]).toEqual(["reopen", "done", 0]);
    expect(latest.get(OTHER)).toMatchObject({ note: "đã chạy thật", recordedAt: at(1) });
    expect(latest.get(REF)).not.toHaveProperty("note");
  });

  it("writes nothing for a ref that is already in the asked state", async () => {
    const root = await project();
    await write(root, "done", [REF], 1);
    const before = await readFile(fileOf(root), "utf8");

    await expect(write(root, "done", [REF], 2)).resolves.toEqual({ changed: [], unchanged: [REF] });
    await expect(write(root, "reopen", [OTHER], 2)).resolves.toEqual({ changed: [], unchanged: [OTHER] });
    expect(await readFile(fileOf(root), "utf8")).toBe(before);
  });

  it("joins the marks of all developers, and reopen wins at the same instant in either order", async () => {
    const root = await project();
    await writeLines(root, "an", [line({ action: "reopen" }), line({ ref: OTHER })]);
    await writeLines(root, "binh", [line({}), line({ ref: OTHER, action: "reopen", recordedAt: at(0) })]);

    const { latest } = await readMarks(root);
    expect([latest.get(REF)?.action, latest.get(OTHER)?.action]).toEqual(["reopen", "done"]);
  });

  it("still replaces a mark written by a clock that runs ahead", async () => {
    const root = await project();
    await write(root, "done", [REF], 50, "an");
    await write(root, "reopen", [REF], 1);

    expect((await readMarks(root)).latest.get(REF)?.action).toBe("reopen");
  });

  it("counts broken lines, keeps the good ones and never glues a new line to a cut one", async () => {
    const root = await project();
    const broken = ["{ cut", line({ note: undefined }), line({ recordedAt: "soon" }), line({ ref: "x" }), "null"];
    await writeLines(root, "tam", [...broken, line({ ref: OTHER }), '{"schemaVersion":1,']);
    await write(root, "done", [REF], 5);

    const { latest, skippedLines } = await readMarks(root);
    expect(skippedLines).toBe(6);
    expect([...latest.keys()].sort()).toEqual([REF, OTHER]);
  });

  it("counts a mark file it cannot read and has no marks without a workspace folder", async () => {
    const root = await project();
    await mkdir(fileOf(root, "broken"), { recursive: true });

    await expect(readMarks(root)).resolves.toMatchObject({ skippedFiles: 1 });
    await expect(readMarks(join(root, "tasks"))).resolves.toMatchObject({ skippedFiles: 0, skippedLines: 0 });
  });

  it("keeps every line when two calls write at once", async () => {
    const root = await project();
    await Promise.all([write(root, "done", [REF], 1), write(root, "done", [OTHER], 1)]);

    expect((await readMarks(root)).latest.size).toBe(2);
  });
});

describe("mark input", () => {
  it("accepts only a task id and an item id as a ref", () => {
    expect([REF, "20260929-090000-example", "../x/r-1", `${REF}\n`, ""].map(isRef)).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  it("wants a note of 3 to 500 characters without a secret or a machine path", () => {
    expect(assertNote("  xong ")).toBe("xong");
    for (const note of [undefined, "ok", "x".repeat(501)]) expect(() => assertNote(note)).toThrow(/--note/u);
    expect(() => assertNote("password=hunter2hunter2")).toThrow(/secret/u);
    expect(() => assertNote("xem C:\\Users\\someone\\app\\log.txt")).toThrow(/machine path/u);
  });
});
