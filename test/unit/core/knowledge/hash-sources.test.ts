import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { hashSource } from "src/core/knowledge/hash-sources.js";

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function workspace(): string {
  const root = mkdtempSync(join(tmpdir(), "harnix-knowledge-hash-"));
  directories.push(root);
  return root;
}

describe("hashSource", () => {
  it("hashes the content and reads CRLF as LF", async () => {
    const root = workspace();
    writeFileSync(join(root, "lf.txt"), "one\ntwo\n");
    writeFileSync(join(root, "crlf.txt"), "one\r\ntwo\r\n");
    const lf = await hashSource(root, "lf.txt");
    expect(lf).toMatch(/^[0-9a-f]{64}$/u);
    expect(await hashSource(root, "crlf.txt")).toBe(lf);
  });

  it("changes when the content changes", async () => {
    const root = workspace();
    writeFileSync(join(root, "a.ts"), "x");
    const before = await hashSource(root, "a.ts");
    writeFileSync(join(root, "a.ts"), "y");
    expect(await hashSource(root, "a.ts")).not.toBe(before);
  });

  it("returns undefined for a missing file and for a directory", async () => {
    const root = workspace();
    mkdirSync(join(root, "dir"));
    expect(await hashSource(root, "nope.ts")).toBeUndefined();
    expect(await hashSource(root, "dir")).toBeUndefined();
  });

  it("returns undefined for a file larger than the read limit", async () => {
    const root = workspace();
    writeFileSync(join(root, "big.txt"), "x".repeat(2 * 1024 * 1024 + 1));
    expect(await hashSource(root, "big.txt")).toBeUndefined();
  });

  it("refuses a path that leaves the root through a link", async () => {
    const root = workspace();
    const outside = workspace();
    writeFileSync(join(outside, "secret.txt"), "secret");
    try {
      symlinkSync(outside, join(root, "link"), "junction");
    } catch {
      return;
    }
    expect(await hashSource(root, "link/secret.txt")).toBeUndefined();
  });
});
