import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { addTokens, findFiles, jsonLines, sumStats, type SessionStats } from "src/core/tools/session/types.js";
import { useDisposableHome } from "test/support/session-fixtures.js";

const disposable = useDisposableHome();
const stats = (over: Partial<SessionStats>): SessionStats => ({
  userTurns: 1,
  commands: 2,
  toolErrors: 0,
  skillLoads: 0,
  cliSkillLoads: 0,
  harnixErrors: 0,
  tokens: null,
  ...over,
});

describe("session reader helpers", () => {
  it("skips broken lines and non-object values in JSON Lines", () => {
    expect(jsonLines('{"a":1}\nnot json\n[1]\n"x"\n\n{"b":2}')).toEqual([{ a: 1 }, { b: 2 }]);
  });

  it("adds tokens and keeps a metric null only when no session recorded it", () => {
    expect(
      addTokens(
        { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 },
        { input: 10, output: 20, cacheRead: 30, cacheWrite: 40 },
      ),
    ).toEqual({
      input: 11,
      output: 22,
      cacheRead: 33,
      cacheWrite: 44,
    });
    const total = sumStats([
      stats({ toolErrors: null }),
      stats({ toolErrors: 3, tokens: { input: 5, output: 1, cacheRead: 0, cacheWrite: 0 } }),
    ]);
    expect(total).toMatchObject({ userTurns: 2, commands: 4, toolErrors: 3, skillLoads: 0, tokens: { input: 5 } });
    expect(sumStats([stats({ toolErrors: null }), stats({ toolErrors: null })]).toolErrors).toBeNull();
  });

  it("finds files newest first, honors --since, skips symlinks and answers a missing root as empty", () => {
    const { home, write } = disposable();
    const old = write("r/old.jsonl", [{}], new Date("2020-01-01"));
    const fresh = write("r/sub/fresh.jsonl", [{}], new Date("2026-06-01"));
    write("r/skip.txt", [{}]);
    mkdirSync(join(home, "outside"));
    writeFileSync(join(home, "outside", "linked.jsonl"), "{}");
    try {
      symlinkSync(join(home, "outside"), join(home, "r", "link"), process.platform === "win32" ? "junction" : "dir");
    } catch {
      /* a platform that cannot link: the other assertions still hold */
    }
    const accept = (_path: string, name: string): boolean => name.endsWith(".jsonl");
    expect(findFiles(join(home, "r"), accept, undefined)).toEqual([fresh, old]);
    expect(findFiles(join(home, "r"), accept, new Date("2025-01-01"))).toEqual([fresh]);
    expect(findFiles(join(home, "missing"), accept, undefined)).toEqual([]);
  });
});
