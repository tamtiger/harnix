import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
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

describe("browser definition", () => {
  it("flags invisible characters in what it reads from a page", () => {
    expect(BROWSER_TOOL.flagHiddenCharacters).toBe(true);
  });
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

const script = fileURLToPath(new URL("../../../../src/tools-scripts/browser.mjs", import.meta.url));
const { parseViewports } = (await import(
  new URL("../../../../src/tools-scripts/page-check.mjs", import.meta.url).href
)) as { parseViewports(values?: string[]): { name: string; width: number; height: number }[] };

/** Stands in for Playwright: it answers what FAKE says the page does and logs how it was opened. */
const FAKE_PLAYWRIGHT = `
import { appendFileSync, writeFileSync } from "node:fs";
const fake = JSON.parse(process.env.FAKE);
const log = (line) => appendFileSync("calls.log", line + "\\n");
const newPage = async () => {
  const handlers = {};
  let size;
  return {
    setDefaultTimeout() {}, on: (event, run) => { handlers[event] = run; },
    setViewportSize: async (value) => { size = value; },
    goto: async (url) => {
      log("goto " + url + " " + size.width);
      if (fake.error && size.width < 500) handlers.pageerror(new Error(fake.error));
      if (fake.status) handlers.response({ status: () => fake.status, url: () => url + "missing.css?token=abc123secret" });
    },
    waitForLoadState: async () => { log("idle"); if (fake.busy) throw new Error("never idle"); },
    locator: (css) => ({ first: () => ({ waitFor: async ({ timeout }) => {
      log("until " + css + " " + timeout);
      if (fake.until) throw Object.assign(new Error("late"), { name: fake.until });
    } }) }),
    screenshot: async ({ path }) => writeFileSync(path, "png"),
    evaluate: async () => ({ brokenImages: fake.images ?? [], overflow: (size.width < 500 && fake.overflow) || null }),
    close: async () => log("closed"),
  };
};
export const chromium = {
  launch: async () => ({ newContext: async () => ({ pages: () => [], newPage }), close: async () => log("browser closed") }),
  launchPersistentContext: async () => { log("persistent"); return { pages: () => [], newPage, close: async () => undefined }; },
};
`;

interface PageResult {
  ok: boolean;
  error?: string;
  result: { viewports: Record<string, unknown>[]; ifUserWantsToComment: string };
}

async function check(fake: object, args: string[] = ["--out", "shots"], prepare: (cwd: string) => void = () => {}) {
  const cwd = temp();
  prepare(cwd);
  writeFileSync(join(cwd, "playwright.mjs"), FAKE_PLAYWRIGHT);
  writeFileSync(join(cwd, "calls.log"), "");
  const run = await runToolProcess(process.execPath, [script, "check", "http://localhost:1/", ...args], {
    cwd,
    env: { HARNIX_TOOL_DEP_PLAYWRIGHT: join(cwd, "playwright.mjs"), FAKE: JSON.stringify(fake) },
  });
  const calls = readFileSync(join(cwd, "calls.log"), "utf8").trim().split("\n");
  return { cwd, calls, exitCode: run.exitCode, output: JSON.parse(run.output) as PageResult };
}

describe("harnix tool browser check", () => {
  it("opens a clean page at the three default sizes and saves one screenshot of each", async () => {
    const { cwd, calls, exitCode, output } = await check({ busy: true });
    expect(exitCode).toBe(0);
    expect(output.ok).toBe(true);
    expect(output.result.viewports).toEqual(
      ["1440x900", "1366x768", "390x844"].map((viewport) => ({ viewport, ok: true, shot: `shots/${viewport}.png` })),
    );
    expect(output.result.ifUserWantsToComment).toBe(
      'harnix tool review-page --no-diff --image "shots/1440x900.png" --image "shots/1366x768.png" --image "shots/390x844.png"',
    );
    expect(readdirSync(join(cwd, "shots")).sort()).toEqual(["1366x768.png", "1440x900.png", "390x844.png"]);
    expect(calls.filter((call) => call.startsWith("goto")).map((call) => call.split(" ")[2])).toEqual([
      "1440",
      "1366",
      "390",
    ]);
    expect(calls.at(-1)).toBe("browser closed");
    expect(calls).not.toContain("persistent");
  });

  it("names the size and the cause of each problem, with secrets masked", async () => {
    const { exitCode, output } = await check({
      error: "cart is undefined",
      status: 404,
      images: [{ element: "img#logo", src: "http://localhost:1/logo.png" }],
      overflow: { pageWidth: 620, windowWidth: 390, elements: [{ element: "table.wide", right: 620 }] },
    });
    expect(exitCode).toBe(1);
    expect(output.ok).toBe(false);
    const [desktop, , phone] = output.result.viewports;
    expect(desktop).toMatchObject({ ok: false, brokenImages: [{ element: "img#logo" }] });
    expect(desktop).not.toHaveProperty("overflow");
    expect(desktop).not.toHaveProperty("errors");
    expect(phone).toMatchObject({
      viewport: "390x844",
      errors: ["cart is undefined"],
      overflow: { elements: [{ element: "table.wide" }] },
    });
    expect(JSON.stringify(phone!.bad)).toMatch(/404 .*missing\.css/u);
    expect(JSON.stringify(output)).not.toContain("abc123secret");
  });

  it("takes other sizes, and refuses a wrong one with an example before opening anything", async () => {
    const { calls, output } = await check({}, ["--out=shots", "--viewport=800x600", "--viewport", "320x640"]);
    expect(output.result.viewports.map((entry) => entry.viewport)).toEqual(["800x600", "320x640"]);
    expect(calls.join()).toContain("320");
    const wrong = await check({}, ["--out", "shots", "--viewport", "mobile"]);
    expect(wrong).toMatchObject({ exitCode: 1, calls: [""] });
    expect(wrong.output.error).toContain("--viewport 390x844");
    for (const bad of ["100x900", "5000x900", "390", "390x844x2"]) expect(() => parseViewports([bad])).toThrow(/size/u);
    expect(() => parseViewports(Array.from({ length: 9 }, (_, index) => `${300 + index}x600`))).toThrow(/at most 8/u);
  });

  it("waits for --until, and on a timeout fails but still saves the screenshot", async () => {
    const found = await check({}, ["--out", "shots", "--until", "#app"]);
    expect(found.exitCode).toBe(0);
    expect(found.calls).toContain("until #app 15000");
    expect(found.calls).not.toContain("idle");
    const late = await check({ until: "TimeoutError" }, ["--out", "shots", "--until", "#app", "--wait", "200"]);
    expect(late.exitCode).toBe(1);
    expect(late.output.result.viewports[0]!.until).toContain("not visible after 200 ms");
    expect(readdirSync(join(late.cwd, "shots"))).toHaveLength(3);
    const invalid = await check({ until: "SyntaxError" }, ["--out", "shots", "--until", "#["]);
    expect(invalid.output).toMatchObject({ ok: false, error: "late" });
  });

  it("writes only below the working directory, and uses a saved login only when there is one", async () => {
    const outside = await check({}, ["--out", "../shots"]);
    expect(outside.output.error).toContain("inside the working directory");
    expect(outside.calls).toEqual([""]);
    expect(existsSync(join(outside.cwd, "..", "shots"))).toBe(false);
    expect((await check({}, [])).output.error).toContain("--out");
    const saved = await check({}, undefined, (cwd) => mkdirSync(join(cwd, ".browser-profile")));
    expect(saved.calls).toContain("persistent");
  });
});
