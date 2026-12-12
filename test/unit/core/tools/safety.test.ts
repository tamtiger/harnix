import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { resolveInsideCwd } from "src/core/tools/safety.js";

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
const temp = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "harnix-tool-safe-"));
  dirs.push(dir);
  return dir;
};

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? sources(path) : path.endsWith(".ts") ? [path] : [];
  });
}

describe("tool path safety", () => {
  it("accepts a file inside the working directory, existing or not", () => {
    const cwd = temp();
    writeFileSync(join(cwd, "a.txt"), "x");
    expect(resolveInsideCwd(cwd, "a.txt")).toBe(join(cwd, "a.txt"));
    expect(resolveInsideCwd(cwd, "sub/new.txt")).toBe(join(cwd, "sub", "new.txt"));
  });

  it("rejects traversal and an absolute path outside, without echoing an absolute path", () => {
    const cwd = temp();
    const other = temp();
    for (const input of ["../x", "a/../../x", other, ""]) {
      expect(() => resolveInsideCwd(cwd, input)).toThrow(/outside the working directory|empty or invalid/u);
    }
    try {
      resolveInsideCwd(cwd, other);
    } catch (error) {
      expect((error as Error).message).not.toContain(tmpdir());
    }
  });

  it("rejects a symlink or junction that points outside", () => {
    const cwd = temp();
    const other = temp();
    writeFileSync(join(other, "secret.txt"), "s");
    symlinkSync(other, join(cwd, "link"), process.platform === "win32" ? "junction" : "dir");
    expect(() => resolveInsideCwd(cwd, "link/secret.txt")).toThrow(/outside the working directory/u);
    mkdirSync(join(cwd, "real"));
    expect(resolveInsideCwd(cwd, "real")).toBe(join(cwd, "real"));
  });

  it("keeps child_process, net and fetch out of src/core/tools", () => {
    for (const file of sources(join(process.cwd(), "src", "core", "tools"))) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/node:child_process|from "child_process"|node:net|from "net"|\bfetch\s*\(/u);
    }
  });
});
