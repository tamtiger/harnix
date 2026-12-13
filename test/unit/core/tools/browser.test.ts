import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { BROWSER_TOOL } from "src/core/tools/browser.js";
import { E2E_ALL_TOOL } from "src/core/tools/e2e-all.js";
import { runScriptTool } from "src/core/tools/script-runner.js";
import { runToolProcess } from "src/utils/tool-process.js";

interface Cookie {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires?: number;
}
type Mod = {
  parseArgs(argv: string[]): { command: string; target: string; rest: string[]; opt: Record<string, unknown> };
  safeUrl(text: string): string;
  insideCwd(input: string, cwd: string): string;
  pickSessionCookies(cookies: Cookie[], now: number): Cookie[];
  cookiesForHost(cookies: Cookie[], host: string): Cookie[];
  saveSession(dir: string, cookies: Cookie[], now: number): boolean;
  loadSession(dir: string, now: number): Cookie[];
  loadChromium(cwd: string, env?: Record<string, string>): Promise<unknown>;
};
const browser = (await import(new URL("../../../../src/tools-scripts/browser.mjs", import.meta.url).href)) as Mod;
const mask = (await import(new URL("../../../../src/tools-scripts/mask.mjs", import.meta.url).href)) as {
  maskSensitive(value: unknown): unknown;
};

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
const temp = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "harnix-browser-"));
  dirs.push(dir);
  return dir;
};
const cookie = (over: Partial<Cookie> = {}): Cookie => ({
  name: "sid",
  value: "v",
  domain: ".example.test",
  path: "/",
  expires: -1,
  ...over,
});

describe("browser tool script", () => {
  it("parses both --k=v and --k v and rejects an unknown option", () => {
    expect(browser.parseArgs(["text", "https://x.test", "--sel=h1", "--rows", "3", "--raw"])).toMatchObject({
      command: "text",
      target: "https://x.test",
      opt: { sel: "h1", rows: "3", raw: true },
    });
    expect(() => browser.parseArgs(["text", "u", "--nope"])).toThrow(/Unknown option --nope/u);
  });

  it("accepts only http and https URLs", () => {
    expect(browser.safeUrl("https://a.test/x")).toBe("https://a.test/x");
    for (const bad of ["file:///etc/passwd", "javascript:alert(1)", "chrome://settings", "not a url"]) {
      expect(() => browser.safeUrl(bad)).toThrow(/http|valid/u);
    }
  });

  it("keeps a profile or output path inside the working directory", () => {
    const cwd = temp();
    expect(browser.insideCwd("a/b.png", cwd)).toBe(join(cwd, "a", "b.png"));
    expect(() => browser.insideCwd("../x", cwd)).toThrow(/inside the working directory/u);
    expect(() => browser.insideCwd(join(temp(), "x"), cwd)).toThrow(/inside the working directory/u);
  });

  it("saves only live session cookies of the target host and loads them back", () => {
    const dir = join(temp(), "profile");
    const now = 1_000_000;
    const list = [
      cookie(),
      cookie({ name: "old", expires: now - 5 }),
      cookie({ name: "other", domain: "evil.test" }),
      { name: "bad" } as Cookie,
    ];
    expect(browser.pickSessionCookies(list, now).map((c) => c.name)).toEqual(["sid", "other"]);
    expect(browser.cookiesForHost(list, "app.example.test").map((c) => c.name)).toEqual(["sid", "old"]);
    expect(browser.saveSession(dir, [], now)).toBe(false);
    expect(browser.saveSession(dir, list, now)).toBe(true);
    expect(JSON.parse(readFileSync(join(dir, "session-cookies.json"), "utf8")).cookies).toHaveLength(2);
    expect(browser.loadSession(dir, now).map((c) => c.name)).toEqual(["sid", "other"]);
    expect(browser.loadSession(join(dir, "missing"), now)).toEqual([]);
    expect(readFileSync(join(dir, ".gitignore"), "utf8")).toBe("*\n");
  });

  it("refuses a link inside the working directory that leads outside it", () => {
    const cwd = temp();
    const outside = temp();
    try {
      symlinkSync(outside, join(cwd, "link"), process.platform === "win32" ? "junction" : "dir");
    } catch {
      return; // a platform or account that cannot create links
    }
    expect(() => browser.insideCwd("link/profile", cwd)).toThrow(/inside the working directory/u);
  });

  it("masks sensitive keys and patterns in a result, not business data", () => {
    const masked = JSON.stringify(
      mask.maskSensitive({
        title: "Orders",
        password: "p",
        nested: { Email: "a@b.test", count: 3 },
        text: "Bearer abcdefghijklmnop1234 and call 0912345678",
      }),
    );
    expect(masked).toContain("Orders");
    expect(masked).toContain('"count":3');
    expect(masked).not.toMatch(/a@b\.test|abcdefghijklmnop1234|0912345678|"p"/u);
  });

  it("says Playwright is missing, with the install command the user runs, instead of crashing", async () => {
    await expect(browser.loadChromium(temp())).rejects.toThrow(/npm install --save-dev playwright/u);
  });

  it("loads Playwright from HARNIX_TOOL_DEP_PLAYWRIGHT when the variable is set, from the working directory otherwise", async () => {
    const dir = temp();
    const entry = join(dir, "fake-playwright.mjs");
    writeFileSync(entry, "export const chromium = { tag: 'from-env' };");
    await expect(browser.loadChromium(temp(), { HARNIX_TOOL_DEP_PLAYWRIGHT: entry })).resolves.toEqual({
      tag: "from-env",
    });
    await expect(browser.loadChromium(temp(), {})).rejects.toThrow(/npm install --save-dev playwright/u);
  });

  it("declares playwright as its requirement and answers a missing one before any script runs", async () => {
    expect([BROWSER_TOOL.requires, E2E_ALL_TOOL.requires]).toEqual([["playwright"], ["playwright"]]);
    const cwd = temp();
    mkdirSync(join(cwd, "tools"));
    const context = {
      cwd,
      toolsDir: join(cwd, "tools"),
      parsed: { options: {}, positionals: [], rest: [] },
      runProcess: (exe: string, args: readonly string[], options: Parameters<typeof runToolProcess>[2]) =>
        runToolProcess(exe, args, options),
      startProcess: () => {
        throw new Error("none");
      },
      probePort: () => Promise.resolve(false),
      platform: process.platform,
      home: ".",
      env: {},
      readStdin: () => Promise.resolve(""),
    };
    await expect(runScriptTool(BROWSER_TOOL, ["text", "https://x.test"], context)).rejects.toThrow(
      /npm install --save-dev playwright/u,
    );
  });
});
