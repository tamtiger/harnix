// Command-line browser for internal pages that need a login, driven by Playwright (Chrome or Edge already installed).
//   browser login <URL>            open a visible window, sign in yourself, close it: the session cookies are saved
//   browser text <URL> [--sel=css] [--rows=20] [--max=4000] [--wait=5000]
//   browser shot <URL> --out=file.png [--wait=5000]
//   browser eval <URL> "<JS expression>" [--wait=5000]
//   browser check <URL> --out=dir [--viewport=390x844]... [--until=css]   (see page-check.mjs)
// Common: --show, --profile=<dir inside the working directory>, --no-profile, --browser=chrome|msedge|chromium, --raw.
// Safety: only http and https URLs; no password is ever typed for you; the profile and the saved session live below the
// working directory and must not be committed or shared; results are masked unless --raw (local viewing only).
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { maskSensitive } from "./mask.mjs";
import { checkPage, parseViewports } from "./page-check.mjs";

const VIEWPORT = { width: 1600, height: 900 };
const VALUE_FLAGS = new Set(["sel", "rows", "max", "wait", "out", "profile", "browser", "until"]);
const LIST_FLAGS = new Set(["viewport"]);
const BOOL_FLAGS = new Set(["show", "raw", "no-profile"]);
export const COMMANDS = ["login", "text", "shot", "eval", "check"];

export function parseArgs(argv) {
  const opt = { rows: 20, max: 4000, wait: 5000 };
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const match = /^--([\w-]+)(?:=(.*))?$/u.exec(argv[index]);
    if (match === null) {
      positional.push(argv[index]);
      continue;
    }
    const [, name, inline] = match;
    if (BOOL_FLAGS.has(name)) opt[name] = true;
    else if (VALUE_FLAGS.has(name)) opt[name] = inline ?? argv[++index] ?? "";
    else if (LIST_FLAGS.has(name)) (opt[name] ??= []).push(inline ?? argv[++index] ?? "");
    else throw new Error(`Unknown option --${name}`);
  }
  return { command: positional[0], target: positional[1], rest: positional.slice(2), opt };
}

/** Only http and https: never file:, javascript:, chrome: and the like. */
export function safeUrl(text) {
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new Error("The URL is not valid.");
  }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error(`Only http and https URLs are accepted, got ${url.protocol}`);
  return url.href;
}

/** A path below the working directory, resolved without following the request outside it. */
export function insideCwd(input, cwd = process.cwd()) {
  const resolved = path.resolve(cwd, input);
  const relation = path.relative(cwd, resolved);
  if (relation === ".." || relation.startsWith(`..${path.sep}`) || path.isAbsolute(relation)) {
    throw new Error("The path must stay inside the working directory.");
  }
  // A symlink or junction inside the working directory must not lead out of it: check the nearest existing ancestor.
  let existing = resolved;
  while (!existsSync(existing) && path.dirname(existing) !== existing) existing = path.dirname(existing);
  const realRelation = path.relative(realpathSync(cwd), realpathSync(existing));
  if (realRelation === ".." || realRelation.startsWith(`..${path.sep}`) || path.isAbsolute(realRelation)) {
    throw new Error("The path must stay inside the working directory.");
  }
  return resolved;
}

export const sessionFile = (profileDir) => path.join(profileDir, "session-cookies.json");

/** Keeps session cookies and unexpired ones, with only the fields Playwright needs. */
export function pickSessionCookies(cookies, nowSec = Date.now() / 1000) {
  if (!Array.isArray(cookies)) return [];
  return cookies
    .filter((c) => c && c.name && c.domain && c.path && (c.expires === -1 || c.expires === undefined || c.expires > nowSec))
    .map((c) => ({
      name: c.name,
      value: c.value,
      domain: c.domain,
      path: c.path,
      expires: c.expires ?? -1,
      httpOnly: Boolean(c.httpOnly),
      secure: Boolean(c.secure),
      sameSite: c.sameSite || "Lax",
    }));
}

/** Only cookies of the target host (a parent domain counts), so a session never crosses to another site. */
export function cookiesForHost(cookies, host) {
  if (!Array.isArray(cookies)) return [];
  if (!host) return cookies;
  const wanted = String(host).toLowerCase();
  return cookies.filter((c) => {
    const domain = String(c.domain || "").toLowerCase().replace(/^\./u, "");
    return domain !== "" && (wanted === domain || wanted.endsWith(`.${domain}`));
  });
}

export function saveSession(profileDir, cookies, nowSec = Date.now() / 1000) {
  const keep = pickSessionCookies(cookies, nowSec);
  if (keep.length === 0) return false;
  mkdirSync(profileDir, { recursive: true });
  // The profile holds session cookies: keep it out of Git even when the repository does not ignore it.
  const ignore = path.join(profileDir, ".gitignore");
  if (!existsSync(ignore)) writeFileSync(ignore, "*\n");
  writeFileSync(sessionFile(profileDir), JSON.stringify({ savedAt: new Date(nowSec * 1000).toISOString(), cookies: keep }));
  return true;
}

export function loadSession(profileDir, nowSec = Date.now() / 1000) {
  try {
    return pickSessionCookies(JSON.parse(readFileSync(sessionFile(profileDir), "utf8")).cookies, nowSec);
  } catch {
    return [];
  }
}

/**
 * Playwright is the user's own dependency, never installed here. `harnix tool` looked it up (working directory, then
 * PLAYWRIGHT_MODULE_PATH, NODE_PATH and the npm global folder) and passes the entry in HARNIX_TOOL_DEP_PLAYWRIGHT;
 * without that variable the working directory is searched as before.
 */
export async function loadChromium(cwd = process.cwd(), env = process.env) {
  let resolved = env.HARNIX_TOOL_DEP_PLAYWRIGHT;
  try {
    resolved ||= createRequire(path.join(cwd, "noop.js")).resolve("playwright");
  } catch {
    throw new Error("Playwright is not installed in this project. Install it yourself: npm install --save-dev playwright");
  }
  const loaded = await import(pathToFileURL(resolved).href);
  return loaded.chromium ?? loaded.default?.chromium;
}

export async function launch(opt, headless, target) {
  const chromium = await loadChromium();
  const profileDir = insideCwd(opt.profile || ".browser-profile");
  const channels = opt.browser ? [opt.browser] : ["chrome", "msedge", "chromium"];
  let lastError;
  for (const channel of channels) {
    const options = { headless };
    if (process.env.BROWSER_CHROME && existsSync(process.env.BROWSER_CHROME)) options.executablePath = process.env.BROWSER_CHROME;
    else if (channel !== "chromium") options.channel = channel;
    try {
      if (opt["no-profile"]) {
        const browser = await chromium.launch(options);
        const ctx = await browser.newContext({ viewport: VIEWPORT });
        return { ctx, close: () => browser.close(), profileDir };
      }
      const ctx = await chromium.launchPersistentContext(profileDir, { ...options, viewport: VIEWPORT });
      const host = target ? new URL(target).hostname : undefined;
      const saved = cookiesForHost(loadSession(profileDir), host);
      if (saved.length > 0) await ctx.addCookies(saved).catch(() => undefined);
      return { ctx, close: () => ctx.close(), profileDir };
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`Could not open a browser (${channels.join("/")}): ${String(lastError?.message ?? lastError).split("\n")[0]}`);
}

export async function newPage(ctx) {
  return watchPage(ctx.pages()[0] || (await ctx.newPage()));
}

/** Collects the uncaught errors and the failed responses of a page from now on. */
export function watchPage(page) {
  page.setDefaultTimeout(15000);
  page.__errors = [];
  page.__bad = [];
  page.on("pageerror", (error) => page.__errors.push(String(error.message || error).slice(0, 200)));
  page.on("response", (response) => {
    if (response.status() >= 400 && !/favicon/u.test(response.url())) page.__bad.push(`${response.status()} ${response.url().slice(0, 140)}`);
  });
  return page;
}

export async function open(page, target, wait) {
  await page.goto(safeUrl(target), { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(Number(wait));
}

/** Runs a script file that exports `default async ({ page, ctx, open, args })` in a fresh temporary browser session. */
export async function runPageScript(file, args = [], opt = {}) {
  const fn = (await import(pathToFileURL(insideCwd(file)).href)).default;
  if (typeof fn !== "function") throw new Error("The script must `export default` an async function ({ page, ctx, open, args })");
  const { ctx, close } = await launch({ ...opt, "no-profile": true }, !opt.show);
  try {
    const page = await newPage(ctx);
    const result = await fn({ page, ctx, open: (target, wait = 5000) => open(page, target, wait), args });
    return result === undefined ? { errors: page.__errors, bad: page.__bad } : result;
  } finally {
    await close();
  }
}

const emit = (opt, data) => {
  const result = opt.raw ? data : maskSensitive(data);
  process.stdout.write(`${JSON.stringify({ ok: true, result })}\n`);
};

async function login(opt, target) {
  const { ctx, close, profileDir } = await launch(opt, false, target);
  try {
    const page = await newPage(ctx);
    await page.goto(safeUrl(target), { waitUntil: "domcontentloaded" });
    process.stderr.write("Sign in in the window that just opened, then close it (at most 10 minutes).\n");
    let last = [];
    const timer = setInterval(async () => {
      try {
        const cookies = await ctx.cookies();
        if (cookies.length > 0) last = cookies;
      } catch {
        /* the window is closing */
      }
    }, 1500);
    await Promise.race([new Promise((resolve) => ctx.on("close", resolve)), new Promise((resolve) => setTimeout(resolve, 600000))]);
    clearInterval(timer);
    const saved = saveSession(profileDir, last);
    emit({ raw: true }, { saved, cookies: pickSessionCookies(last).length, session: path.relative(process.cwd(), sessionFile(profileDir)).split(path.sep).join("/") });
  } finally {
    await close().catch(() => undefined);
  }
}

async function withPage(opt, target, action) {
  const { ctx, close } = await launch(opt, !opt.show, target);
  try {
    const page = await newPage(ctx);
    await open(page, target, opt.wait);
    return await action(page);
  } finally {
    await close();
  }
}

const text = (opt, target) =>
  withPage(opt, target, async (page) => {
    const data = await page.evaluate(
      ([selector, rows, max]) => {
        const clean = (value) => value.replace(/\s+/gu, " ").trim();
        const result = { title: document.title, text: clean(document.body?.innerText || "").slice(0, Number(max)) };
        if (selector) {
          const found = [...document.querySelectorAll(selector)];
          result.itemCount = found.length;
          result.items = found.slice(0, Number(rows)).map((element) => clean(element.innerText || element.textContent || "").slice(0, 200));
        }
        return result;
      },
      [opt.sel || "", opt.rows, opt.max],
    );
    emit(opt, { ...data, url: page.url(), errors: page.__errors, bad: page.__bad });
  });

const shot = (opt, target) =>
  withPage(opt, target, async (page) => {
    if (!opt.out) throw new Error("shot needs --out=<file.png> inside the working directory");
    const file = insideCwd(opt.out);
    await page.screenshot({ path: file, fullPage: false });
    emit({ raw: true }, { shot: path.relative(process.cwd(), file).split(path.sep).join("/"), url: page.url() });
  });

const evaluate = (opt, target, expression) =>
  withPage(opt, target, async (page) => {
    if (!expression) throw new Error('eval needs an expression: eval <URL> "<expression>"');
    emit(opt, await page.evaluate(expression));
  });

async function check(opt, target) {
  const { out } = opt;
  if (!out) throw new Error("check needs --out=<directory> inside the working directory");
  insideCwd(out);
  parseViewports(opt.viewport);
  const url = safeUrl(target);
  // A saved login is used when there is one; otherwise nothing is left behind in the project.
  const session = opt.profile || existsSync(".browser-profile") ? opt : { ...opt, "no-profile": true };
  const { ctx, close } = await launch(session, !opt.show, target);
  try {
    const resolveOut = (name) => insideCwd(path.join(out, name));
    const { ok, ...result } = await checkPage({ ctx, preparePage: watchPage, url, opt, resolveOut });
    process.stdout.write(`${JSON.stringify({ ok, result: opt.raw ? result : maskSensitive(result) })}\n`);
    if (!ok) process.exitCode = 1;
  } finally {
    await close();
  }
}

export async function main(argv) {
  const { command, target, rest, opt } = parseArgs(argv);
  if (!COMMANDS.includes(command) || !target) throw new Error(`Usage: browser ${COMMANDS.join("|")} <URL>`);
  if (command === "login") await login(opt, target);
  else if (command === "text") await text(opt, target);
  else if (command === "shot") await shot(opt, target);
  else if (command === "check") await check(opt, target);
  else await evaluate(opt, target, rest[0]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    () => undefined,
    (error) => {
      process.stdout.write(`${JSON.stringify({ ok: false, error: String(error?.message ?? error).split("\n")[0].slice(0, 300) })}\n`);
      process.exitCode = 1;
    },
  );
}
