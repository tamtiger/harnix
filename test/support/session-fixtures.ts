import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach } from "vitest";

/** A disposable user home for transcript readers; every file written here is removed after the test. */
export function useDisposableHome(): () => {
  home: string;
  write: (path: string, lines: unknown[], mtime?: Date) => string;
} {
  const homes: string[] = [];
  afterEach(() => {
    for (const home of homes.splice(0)) rmSync(home, { recursive: true, force: true });
  });
  return () => {
    const home = mkdtempSync(join(tmpdir(), "harnix-session-home-"));
    homes.push(home);
    return {
      home,
      write: (path, lines, mtime) => {
        const file = join(home, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, `${lines.map((line) => JSON.stringify(line)).join("\n")}\n`);
        if (mtime !== undefined) utimesSync(file, mtime, mtime);
        return file;
      },
    };
  };
}

/** A prompt and a path that must never reach a report. */
export const SENTINEL_PROMPT = "SENTINEL-PROMPT-TEXT-do-not-leak";
