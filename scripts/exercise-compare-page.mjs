/* global document -- the callbacks of evaluate() run in the page */
/**
 * Runs `harnix tool compare-page` of the built CLI and uses the page in a real browser: two mock-ups and a picture are
 * shown, one is chosen, the choice is copied and pasted back, and a hostile mock-up neither changes the page around it
 * nor reaches a local server that counts requests. The control case takes the sandbox and the policy away and must see
 * both happen. `--shots <dir>` also saves screenshots. Needs `pnpm build`, Playwright and an installed browser.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";
import { withBrowser } from "./page-browser.mjs";

const NAMES = ['Gọn & "nhẹ"', "Hai cột", "Ảnh chụp"];

const mockup = (color, text, more = "") => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;font:18px system-ui;background:${color}}.box{max-width:420px;margin:12vh auto;padding:32px;background:#fff;border-radius:12px}
input,button{display:block;width:100%;box-sizing:border-box;padding:12px;margin:12px 0;font:inherit}
@media (max-width:600px){.box{margin:0;min-height:100vh;border-radius:0}}</style>${more}</head>
<body><div class="box"><h1>${text}</h1><input placeholder="Email"><input placeholder="Mật khẩu"><button>Đăng nhập</button></div></body></html>`;

const hostile = (server) => `
<link rel="stylesheet" href="${server}/style.css"><link rel="preconnect" href="${server}">
<meta http-equiv="refresh" content="0;url=${server}/refresh">
<style>@import url("${server}/import.css");body{background-image:url(${server}/bg.png)}</style>
<script>try{parent.document.title='owned'}catch(e){}fetch('${server}/fetch')</script>
<img src="${server}/pixel.png" onerror="parent.document.title='owned'">
<iframe src="${server}/frame"></iframe>`;

/** Counts connections as well as requests: `preconnect` opens one without asking for anything. */
async function countingServer() {
  const seen = { requests: 0, connections: 0 };
  const server = createServer((_request, response) => {
    seen.requests += 1;
    response.end("");
  });
  server.on("connection", () => (seen.connections += 1));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const close = () => {
    server.closeAllConnections();
    server.close();
  };
  return { seen, url: `http://127.0.0.1:${server.address().port}`, close };
}

async function usePage({ open }, file, shots, step) {
  const page = await open(file);
  await page.waitForTimeout(500);
  const shot = async (name) => {
    if (shots !== undefined) await page.screenshot({ path: join(shots, name) });
  };
  step("the page around a hostile mock-up keeps its title", (await page.title()) === "Trang đăng nhập");
  const widths = () =>
    page.evaluate(() =>
      [...document.querySelectorAll(".stage")].map((stage) => Math.round(stage.getBoundingClientRect().left)),
    );
  step("options stand side by side", new Set(await widths()).size === 3);
  const texts = await Promise.all(
    [0, 1].map((index) => page.frameLocator("iframe").nth(index).locator("h1").innerText()),
  );
  step("both mock-ups are shown", texts.join("|") === "Đăng nhập gọn|Đăng nhập hai cột");
  const picture = await page.evaluate(() => document.querySelector(".stage img").naturalWidth);
  step("the picture is shown", picture > 0);
  await shot("compare-desktop.png");

  const inner = () =>
    page
      .frameLocator("iframe")
      .first()
      .locator("html")
      .evaluate((element) => element.clientWidth);
  step("desktop width", (await inner()) > 1400);
  await page.locator("[data-size=phone]").click();
  step("phone width", (await inner()) <= 390);
  await shot("compare-phone.png");
  await page.locator(".single").nth(1).click();
  step("one option alone", (await page.locator(".option:visible").count()) === 1);
  await page.locator(".single").nth(1).click();

  step("copy waits for a choice", await page.locator("#copy").isDisabled());
  await page.getByLabel(NAMES[0], { exact: true }).check();
  await page.locator("#note").fill("Đổi nút sang màu xanh\nbỏ ô ghi nhớ");
  await page.locator("#copy").click();
  await page.locator("#copy-status").filter({ hasText: "Đã sao chép" }).waitFor();
  await page.locator("#note").fill("");
  await page.locator("#note").press("ControlOrMeta+V");
  const pasted = (await page.locator("#note").inputValue()).replaceAll("\r\n", "\n");
  const expected = `Trang đăng nhập\nTôi chọn: ${NAMES[0]}\nGhi chú: Đổi nút sang màu xanh\nbỏ ô ghi nhớ\n`;
  step("pasted choice is exact", pasted === expected);
  await page.setViewportSize({ width: 390, height: 800 });
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  step("fits a phone", sideways <= 0);
}

const root = fileURLToPath(new URL("..", import.meta.url));
assertBuilt(root);
const shotsAt = process.argv.indexOf("--shots");
const shots = shotsAt < 0 ? undefined : process.argv[shotsAt + 1];
const steps = [];
const step = (name, held) => steps.push({ name, held });
const work = realpathSync(mkdtempSync(join(tmpdir(), "harnix-compare-page-")));
const server = await countingServer();
try {
  mkdirSync(join(work, ".harnix"));
  writeFileSync(join(work, ".harnix", "config.yaml"), "schemaVersion: 1\nlanguages: []\ntechnologies: []\n");
  writeFileSync(join(work, "a.html"), mockup("#dfe9f5", "Đăng nhập gọn", hostile(server.url)));
  writeFileSync(join(work, "b.html"), mockup("#f3e6d8", "Đăng nhập hai cột"));
  await withBrowser(async (browser) => {
    const source = await browser.open(join(work, "b.html"));
    await source.screenshot({ path: join(work, "c.png") });
    const args = [
      ["a.html", NAMES[0]],
      ["b.html", NAMES[1]],
      ["c.png", NAMES[2]],
    ].flatMap(([file, name]) => ["--option", `${name}=${file}`]);
    const run = spawnSync(
      process.execPath,
      [join(root, "dist", "cli.js"), "tool", "compare-page", "--title", "Trang đăng nhập", ...args],
      { cwd: work, encoding: "utf8", windowsHide: true },
    );
    if (run.status !== 0) throw new Error(`compare-page failed: ${run.stderr}`);
    const output = JSON.parse(run.stdout);
    step(
      "names what will not show",
      output.blockedCount >= 6 && output.blocked.every((item) => item.option === NAMES[0]),
    );
    const file = join(work, output.path);
    await usePage(browser, file, shots, step);
    step("a hostile mock-up reaches no server", server.seen.requests === 0 && server.seen.connections === 0);

    const bare = readFileSync(file, "utf8")
      .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/u, "")
      .replaceAll('sandbox=""', "")
      .replaceAll("&lt;meta data-link", "&lt;link")
      .replaceAll("&lt;div data-iframe", "&lt;iframe");
    writeFileSync(join(dirname(file), "control.html"), bare);
    const control = await browser.open(join(dirname(file), "control.html"));
    await control.waitForTimeout(700);
    const owned = (await control.title()) === "owned";
    step("control: without the sandbox and the policy both happen", owned && server.seen.requests > 0);
  });
} finally {
  server.close();
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
const failed = steps.filter((item) => !item.held).map((item) => item.name);
process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, steps: steps.length }, null, 2)}\n`);
if (failed.length > 0) process.exitCode = 1;
