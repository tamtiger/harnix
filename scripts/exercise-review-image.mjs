/* global document -- the callbacks of evaluate() run in the page */
/**
 * Builds the CLI, writes a review page with a screenshot on a disposable project and uses it in a real browser: it pins
 * two comments with the mouse and one with the keyboard, copies, pastes back and compares the text, edits and deletes a
 * pin, reloads, and replaces the screenshot. `--shots <dir>` also saves screenshots.
 * Needs Playwright and an installed browser; without them it fails instead of passing. Exit 0 when every step holds.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { withBrowser } from "./page-browser.mjs";

const IMAGE = "ảnh/trang chủ.png";
const root = fileURLToPath(new URL("..", import.meta.url));

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: "utf8", windowsHide: true, ...options });
  if (result.status !== 0) throw new Error(`${args.slice(0, 3).join(" ")} failed: ${String(result.stderr)}`);
  return result.stdout;
}

const screenshot = async (open, project, name, text) => {
  const source = join(project, "nguồn.html");
  writeFileSync(source, `<meta charset="utf-8"><body style="margin:40px;font:32px sans-serif"><h1>${text}</h1>`);
  const page = await open(source);
  await page.screenshot({ path: join(project, name) });
  await page.close();
};

async function usePage(browser, { project, review, shots }, step) {
  const page = await browser.open(review());
  const frame = page.locator(`[data-image="${IMAGE}"]`);
  const size = await frame.boundingBox();
  step("the picture is shown", await frame.locator("img").evaluate((image) => image.naturalWidth === 1440));

  const write = async (text) => {
    await page.locator("#composer-text").fill(text);
    await page.locator("#composer button[type=submit]").click();
  };
  const click = (x, y) => frame.click({ position: { x: size.width * x, y: size.height * y } });
  await click(0.25, 0.5);
  step("a pin is drawn before it is saved", (await frame.locator(".pin").count()) === 1);
  await page.locator("#composer-cancel").click();
  step("cancel takes the pin away", (await frame.locator(".pin").count()) === 0);
  await click(0.25, 0.5);
  await write("Tiêu đề quá to, <b>đậm</b> quá.");
  await click(0.75, 0.2);
  await write("Thiếu nút Đăng nhập ở đây.\nMàu xanh.");
  await frame.focus();
  await frame.press("ArrowRight");
  await frame.press("Shift+ArrowDown");
  await frame.press("Enter");
  await write("Ghim bằng bàn phím.");

  const pasted = async () => {
    await page.locator("#copy").click();
    await page.locator("#copy-status").filter({ hasText: "Đã sao chép" }).waitFor();
    await page.locator(`[data-ref="${IMAGE}"]`).click();
    await page.locator("#composer-text").press("ControlOrMeta+V");
    const text = await page.locator("#composer-text").inputValue();
    await page.locator("#composer-cancel").click();
    return text.replaceAll("\r\n", "\n");
  };
  const text = await pasted();
  const pins = [...text.matchAll(/^- (.+), ghim (\d) \(([\d.]+)% từ trái, ([\d.]+)% từ trên\)$/gmu)];
  const near = (index, x, y) =>
    pins[index]?.[1] === IMAGE &&
    pins[index][2] === String(index + 1) &&
    Math.abs(Number(pins[index][3]) - x) < 0.5 &&
    Math.abs(Number(pins[index][4]) - y) < 0.5;
  step("each pin is copied with its picture, number and place", near(0, 25, 50) && near(1, 75, 20) && near(2, 52, 60));
  step(
    "the comments are copied exactly",
    text.includes("\n  Tiêu đề quá to, <b>đậm</b> quá.\n") &&
      text.includes("\n  Thiếu nút Đăng nhập ở đây.\n  Màu xanh.\n") &&
      text.includes("\n  Ghim bằng bàn phím.\n"),
  );
  if (shots !== undefined) await page.screenshot({ path: join(shots, "review-image.png") });

  await page.reload();
  step("pins survive a reload", (await frame.locator(".pin").count()) === 3 && (await pasted()) === text);
  await frame.locator(".pin").first().click();
  step("a pin opens its comment", (await page.locator("#composer-text").inputValue()).startsWith("Tiêu đề"));
  await write("Tiêu đề nhỏ lại.");
  step(
    "an edited pin keeps its place",
    (await pasted()) === text.replace("Tiêu đề quá to, <b>đậm</b> quá.", "Tiêu đề nhỏ lại."),
  );
  await click(0.5, 0.8);
  await page.locator("#composer-text").fill("Đang gõ dở");
  await page.locator("#comments button", { hasText: "Xóa" }).first().click();
  step(
    "deleting another comment keeps the one being written",
    (await page.locator("#composer").isVisible()) &&
      (await page.locator("#composer-text").inputValue()) === "Đang gõ dở" &&
      (await page.locator("#composer-ref").textContent()).includes("ghim 3"),
  );
  if (await page.locator("#composer").isVisible()) await page.locator("#composer-cancel").click();
  step("deleting a pin renumbers the rest", (await frame.locator(".pin").allTextContents()).join() === "1,2");
  await page.setViewportSize({ width: 390, height: 800 });
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  step("fits a phone", sideways <= 0);
  if (shots !== undefined) await page.screenshot({ path: join(shots, "review-image-phone.png") });

  await page.evaluate(() => {
    const key = Object.keys(globalThis.localStorage).find((name) => name.startsWith("harnix-review:"));
    const saved = JSON.parse(globalThis.localStorage.getItem(key));
    for (const x of [null, "", 101]) saved.push({ ...saved[0], pin: { ...saved[0].pin, x } });
    globalThis.localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  step("a broken saved pin is dropped", (await page.locator("#comments li").count()) === 2);

  await screenshot(browser.open, project, IMAGE, "Trang mới");
  await page.goto(`file:///${review().replaceAll("\\", "/")}`);
  step(
    "a pin of the older picture is not drawn on the new one, and says so",
    (await frame.locator(".pin").count()) === 0 && (await pasted()).includes(`${IMAGE} (ảnh trước đó), ghim 1 (`),
  );
  step("nothing is requested from the network", browser.requests.length === 0);
}

run("pnpm build", [], { cwd: root, shell: true });
const shotsAt = process.argv.indexOf("--shots");
const shots = shotsAt < 0 ? undefined : process.argv[shotsAt + 1];
const steps = [];
const step = (name, held) => steps.push({ name, held });
const project = realpathSync(mkdtempSync(join(tmpdir(), "harnix-review-image-")));
try {
  const harnix = (...args) => run(process.execPath, [join(root, "dist", "cli.js"), ...args], { cwd: project });
  run("git", ["init", "--quiet"], { cwd: project });
  harnix("init", "--yes", "--user", "tester");
  mkdirSync(join(project, "ảnh"));
  const review = () => join(project, JSON.parse(harnix("tool", "review-page", "--no-diff", "--image", IMAGE)).path);
  await withBrowser(async (browser) => {
    await screenshot(browser.open, project, IMAGE, "Trang chủ");
    await usePage(browser, { project, review, shots }, step);
  });
} finally {
  rmSync(project, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
const failed = steps.filter((item) => !item.held).map((item) => item.name);
process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, steps: steps.length }, null, 2)}\n`);
if (failed.length > 0) process.exitCode = 1;
