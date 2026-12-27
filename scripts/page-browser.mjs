/** Opens a local page in an installed Chrome, Edge or Chromium for the page exercises, through a Playwright found on this machine. */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** The project's Playwright first, then the global one; nothing is installed. */
async function loadChromium() {
  const globalRoot = spawnSync("npm root -g", { encoding: "utf8", shell: true, windowsHide: true }).stdout.trim();
  for (const folder of [process.cwd(), globalRoot]) {
    try {
      const entry = createRequire(join(folder, "noop.js")).resolve(
        folder === globalRoot ? join(globalRoot, "playwright") : "playwright",
      );
      const loaded = await import(pathToFileURL(entry).href);
      return loaded.chromium ?? loaded.default.chromium;
    } catch {
      // Try the next place.
    }
  }
  throw new Error("Playwright was not found; install it yourself (npm install --global playwright).");
}

/** Runs `use({ open, requests })`; `open(file)` returns a page and `requests` lists every address that is not a local file. */
export async function withBrowser(use) {
  const chromium = await loadChromium();
  let browser;
  for (const channel of ["chrome", "msedge", undefined]) {
    browser = await chromium.launch(channel === undefined ? {} : { channel }).catch(() => undefined);
    if (browser !== undefined) break;
  }
  if (browser === undefined) throw new Error("No Chrome, Edge or Chromium could be started.");
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    context.setDefaultTimeout(10_000);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const requests = [];
    context.on("request", (request) => {
      if (!/^(?:file|data|about|blob):/u.test(request.url())) requests.push(request.url());
    });
    const open = async (file) => {
      const page = await context.newPage();
      await page.goto(pathToFileURL(file).href);
      return page;
    };
    return await use({ open, requests });
  } finally {
    await browser.close();
  }
}
