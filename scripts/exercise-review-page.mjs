/* global document, navigator -- the callbacks of evaluate() run in the page */
/**
 * Runs `harnix tool review-page` of the built CLI on a disposable repository and uses the page in a real browser: it
 * comments on a heading and on a line, copies, pastes back, reloads, and checks that hostile text in the plan and the
 * diff runs nothing and that nothing is requested from the network. `--shots <dir>` also saves screenshots.
 * Needs `pnpm build`, `git`, Playwright and an installed browser. Exit 0 when every step holds.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";
import { withBrowser } from "./page-browser.mjs";

const HOSTILE = "<script>document.title='owned'</script><img src=x onerror=\"document.title='owned'\">";
const PLAN = `# Kế hoạch

## Đổi cách tính giá

- [x] Viết test đỏ
- [ ] Sửa \`price.ts\`
  - giữ nguyên thuế

| Việc | Ai làm |
|---|---|
| Đổi giá | Tâm |

${HOSTILE}

[bấm vào đây](javascript:document.title='owned') và ![ảnh](https://example.invalid/x.png)

\`\`\`html
</code></pre>${HOSTILE}
\`\`\`
`;

function seed(cli, project) {
  const run = (command, args) => {
    const result = spawnSync(command, args, { cwd: project, encoding: "utf8", windowsHide: true });
    if (result.status !== 0) throw new Error(`${args.slice(0, 2).join(" ")} failed: ${String(result.stderr)}`);
    return result.stdout;
  };
  const harnix = (...args) => run(process.execPath, [cli, ...args]);
  const git = (...args) => run("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args]);
  const write = (path, text) => {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), text);
  };
  git("init", "--quiet");
  harnix("init", "--yes", "--user", "tester");
  write("src/price.ts", "export const price = 1;\nexport const tax = 0.1;\n");
  git("add", "-A");
  git("-c", "commit.gpgsign=false", "commit", "--quiet", "-m", "start");
  const task = JSON.parse(
    harnix(
      ...["workflow", "--init", "--mode", "full", "--title", `Đổi giá ${HOSTILE}`, "--slug", "change-price"],
      ...["--text", "Giá mới được dùng", "--command", "node --version", "--input", "src/**", "--brief"],
    ),
  );
  write(`.harnix/tasks/${task.id.slice(0, 4)}-${task.id.slice(4, 6)}/${task.id}/plan.md`, PLAN);
  write("src/price.ts", `export const price = 2; // giá mới\nexport const tax = 0.1;\n// ${HOSTILE}\n`);
  write("src/mới.ts", "export const added = true;\n");
  return JSON.parse(harnix("tool", "review-page"));
}

async function usePage({ open, requests }, file, shots, step) {
  const page = await open(file);
  const title = await page.title();
  await page.waitForTimeout(300);
  step("hostile text stays text", title.includes("<script>") && (await page.title()) === title);
  step("a script link is not a link", (await page.locator('a[href^="javascript"]').count()) === 0);
  step("a web link stays one", (await page.locator('.doc a[href="https://example.invalid/x.png"]').count()) === 1);
  step("copy waits for a comment", await page.locator("#copy").isDisabled());
  if (shots !== undefined) await page.screenshot({ path: join(shots, "review-plan.png") });

  const comment = async (button, text) => {
    await button.click();
    await page.locator("#composer-text").fill(text);
    await page.locator("#composer button[type=submit]").click();
  };
  await comment(
    page.locator('[data-ref="plan.md › Đổi cách tính giá"]'),
    "Nói rõ thuế áp dụng khi nào?\nDòng thứ hai.",
  );
  const row = page.locator('[data-path="src/price.ts"] tr.a').first();
  await comment(row.locator("button.n"), "Lấy giá từ cấu hình <b>chứ đừng</b> ghi cứng.");
  const expected = `Góp ý cho ${title}:

- plan.md › Đổi cách tính giá
  Nói rõ thuế áp dụng khi nào?
  Dòng thứ hai.
- src/price.ts:1
  > export const price = 2; // giá mới
  Lấy giá từ cấu hình <b>chứ đừng</b> ghi cứng.
`;
  const paste = async () => {
    await page.locator("#copy").click();
    await page.locator("#copy-status").filter({ hasText: "Đã sao chép" }).waitFor();
    await page.locator('[data-ref="src/price.ts"]').click();
    await page.locator("#composer-text").press("ControlOrMeta+V");
    const pasted = await page.locator("#composer-text").inputValue();
    await page.locator("#composer-cancel").click();
    return pasted.replaceAll("\r\n", "\n");
  };
  step("pasted text is exact", (await paste()) === expected);
  if (shots !== undefined) {
    await row.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(shots, "review-diff.png") });
  }
  await page.reload();
  step("comments survive a reload", (await page.locator("#comments li").count()) === 2 && (await paste()) === expected);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.evaluate(() => (document.execCommand = () => false));
  await page.locator("#copy").click();
  step(
    "a blocked clipboard leaves the text to copy by hand",
    (await page.locator("#copy-box").inputValue()) === expected,
  );
  await page.locator("#comments button", { hasText: "Xóa" }).first().click();
  step("a comment can be deleted", (await page.locator("#comments li").count()) === 1);
  await page.setViewportSize({ width: 390, height: 800 });
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  step("fits a phone", sideways <= 0);
  if (shots !== undefined) await page.screenshot({ path: join(shots, "review-phone.png") });
  step("nothing is requested from the network", requests.length === 0);
}

/** The same page with the text left raw: without the policy it runs, which proves the check above can fail. */
async function controls({ open }, file, step) {
  const html = readFileSync(file, "utf8");
  const raw = html.replace("<main>", `<main>${HOSTILE}`);
  const titleOf = async (name, text) => {
    writeFileSync(join(dirname(file), name), text);
    const page = await open(join(dirname(file), name));
    await page.waitForTimeout(300);
    return await page.title();
  };
  const open_ = raw.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/u, "");
  step("control: raw text without the policy does run", (await titleOf("control-open.html", open_)) === "owned");
  step("the policy alone stops raw text too", (await titleOf("control-policy.html", raw)) !== "owned");
}

const root = fileURLToPath(new URL("..", import.meta.url));
assertBuilt(root);
const shotsAt = process.argv.indexOf("--shots");
const shots = shotsAt < 0 ? undefined : process.argv[shotsAt + 1];
const steps = [];
const step = (name, held) => steps.push({ name, held });
const work = realpathSync(mkdtempSync(join(tmpdir(), "harnix-review-page-")));
try {
  const project = join(work, "dự án");
  mkdirSync(project);
  const output = seed(join(root, "dist", "cli.js"), project);
  step("reports what it wrote", output.ok === true && output.cutFiles === 0 && output.files >= 2);
  const file = join(project, output.path);
  await withBrowser(async (browser) => {
    await usePage(browser, file, shots, step);
    await controls(browser, file, step);
  });
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
const failed = steps.filter((item) => !item.held).map((item) => item.name);
process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, steps: steps.length }, null, 2)}\n`);
if (failed.length > 0) process.exitCode = 1;
