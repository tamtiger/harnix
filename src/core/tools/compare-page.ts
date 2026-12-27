import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { extname, relative } from "node:path";

import { COMPARE_SCRIPT } from "src/core/tools/page/client.js";
import { escapeHtml } from "src/core/tools/page/markdown.js";
import { findBlocked, inertMockup, type BlockedItem } from "src/core/tools/page/mockup.js";
import { requirePageProject, resolvePageOutput, writePage } from "src/core/tools/page/output.js";
import { COMPARE_STYLE, COPY_FALLBACK, renderPage } from "src/core/tools/page/shell.js";
import { resolveInsideCwd } from "src/core/tools/safety.js";
import { inspectTextFile, MAX_TEXT_BYTES } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

const USAGE = 'harnix tool compare-page --option "A=a.html" --option "B=b.png"';
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_NAME = 60;
const MAX_BLOCKED = 50;

const starts = (bytes: Buffer, signature: readonly number[], at = 0): boolean =>
  signature.every((value, index) => bytes[at + index] === value);

/** Checked by content, so a renamed file is refused instead of shown as a broken picture. */
const IMAGES: Readonly<Record<string, { type: string; matches: (bytes: Buffer) => boolean }>> = {
  ".png": { type: "image/png", matches: (bytes) => starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  ".jpg": { type: "image/jpeg", matches: (bytes) => starts(bytes, [0xff, 0xd8, 0xff]) },
  ".webp": {
    type: "image/webp",
    matches: (bytes) => starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8),
  },
};

interface Option {
  name: string;
  html: string;
  blocked: BlockedItem[];
}

const refuse = (message: string, hint = USAGE): ToolUsageError => new ToolUsageError(message, hint);

/** `<name>=<file>`, split at the last `=` so a name may hold one. */
function parseOption(value: string): { name: string; file: string } {
  const at = value.lastIndexOf("=");
  const name = value.slice(0, Math.max(at, 0)).trim();
  const file = value.slice(at + 1).trim();
  if (at < 0 || name === "" || file === "") throw refuse(`--option needs a name and a file: ${value.slice(0, 80)}.`);
  if (name.length > MAX_NAME) throw refuse(`An option name has at most ${MAX_NAME} characters.`);
  return { name, file };
}

function readImage(context: ToolContext, file: string, kind: (typeof IMAGES)[string]): string {
  const path = resolveInsideCwd(context.cwd, file);
  let bytes: Buffer;
  try {
    const stats = statSync(path);
    if (!stats.isFile()) throw new Error("not a file");
    if (stats.size > MAX_IMAGE_BYTES) throw refuse(`${file} is larger than 3 MiB.`, "save a smaller picture");
    bytes = readFileSync(path);
  } catch (error: unknown) {
    if (error instanceof ToolUsageError) throw error;
    throw refuse(`File not found: ${file}.`, "pass a path below the working directory");
  }
  if (!kind.matches(bytes))
    throw refuse(`${file} is not the picture its name says.`, "save it again as .png, .jpg or .webp");
  return `data:${kind.type};base64,${bytes.toString("base64")}`;
}

function readOption(context: ToolContext, value: string): Option {
  const { name, file } = parseOption(value);
  const extension = extname(file)
    .toLowerCase()
    .replace(/^\.jpeg$/u, ".jpg");
  const image = IMAGES[extension];
  if (image !== undefined) {
    const source = readImage(context, file, image);
    return { name, blocked: [], html: `<img src="${source}" alt="${escapeHtml(name)}">` };
  }
  if (extension !== ".html" && extension !== ".htm")
    throw refuse(`${file} cannot be shown.`, "an option is a .html file or a .png, .jpg or .webp picture");
  const text = inspectTextFile(context.cwd, file);
  if (text === "missing") throw refuse(`File not found: ${file}.`, "pass a path below the working directory");
  if (text === "too-large") throw refuse(`${file} is larger than ${MAX_TEXT_BYTES / 1024 ** 2} MiB.`);
  if (typeof text === "string") throw refuse(`${file} is not a UTF-8 HTML file (${text}).`);
  const source = escapeHtml(inertMockup(text.text));
  const html = `<iframe sandbox="" srcdoc="${source}" title="${escapeHtml(name)}" loading="eager"></iframe>`;
  return { name, html, blocked: findBlocked(text.text) };
}

function bodyHtml(title: string, options: readonly Option[]): string {
  const cards = options.map(
    (option, index) => `<section class="option"><header>
<span><input type="radio" name="choice" id="choice-${index}" value="${escapeHtml(option.name)}"> <label for="choice-${index}">${escapeHtml(option.name)}</label></span>
<button type="button" class="single" aria-pressed="false">Xem riêng</button></header>
<div class="stage">${option.html}</div></section>`,
  );
  return `<main><h1>${escapeHtml(title)}</h1>
<p class="soft">Chọn một phương án, ghi chú nếu cần, rồi sao chép và dán vào chat. Đây là bản mẫu tĩnh, nút trong bản mẫu không hoạt động.</p>
<div class="bar" role="group" aria-label="Cỡ màn hình"><button type="button" data-size="desktop" aria-pressed="true">Máy tính (1440)</button><button type="button" data-size="phone" aria-pressed="false">Điện thoại (390)</button></div>
<div id="options">${cards.join("\n")}</div></main>
<footer><label>Ghi chú<textarea id="note" rows="2"></textarea></label>
<button type="button" id="copy" class="main" disabled>Sao chép lựa chọn</button>
${COPY_FALLBACK}</footer>`;
}

async function compare(context: ToolContext): Promise<ToolOutput> {
  const { options: given, lists } = context.parsed;
  const values = lists?.["--option"] ?? [];
  if (values.length < 2 || values.length > 4) throw refuse(`compare-page takes 2 to 4 options, got ${values.length}.`);
  const project = await requirePageProject(context.cwd, "compare-page");
  const options = values.map((value) => readOption(context, value));
  const names = new Set(options.map((option) => option.name.toLowerCase()));
  if (names.size !== options.length) throw refuse("Two options have the same name.");
  const out = given["--out"];
  const target = await resolvePageOutput(
    { project, cwd: context.cwd, out: typeof out === "string" ? out : undefined, fallback: "review/compare.html" },
    "compare-page",
  );
  const title = typeof given["--title"] === "string" ? given["--title"].slice(0, 200) : "So sánh phương án giao diện";
  const html = renderPage({
    title,
    key: createHash("sha256").update(`${project}\0compare`).digest("hex").slice(0, 16),
    style: COMPARE_STYLE,
    script: COMPARE_SCRIPT,
    body: bodyHtml(title, options),
    // A mock-up inherits this policy: its own styles and embedded pictures show, nothing is fetched, no script runs.
    policy: {
      style: "'unsafe-inline'",
      more: ["img-src data:", "font-src data:", "media-src data:", "frame-src 'none'"],
    },
  });
  await writePage(target, html);
  const blocked = options.flatMap((option) => option.blocked.map((item) => ({ option: option.name, ...item })));
  return {
    ok: true,
    path: relative(context.cwd, target).replaceAll("\\", "/"),
    options: options.map((option) => option.name),
    bytes: Buffer.byteLength(html),
    blockedCount: blocked.length,
    blocked: blocked.slice(0, MAX_BLOCKED),
    next:
      blocked.length === 0
        ? "Give the user this path; they open it, pick one and paste the copied text back."
        : "blocked lists what will not show: put styles in the file and pictures in as data:, then run this again.",
  };
}

/** Two to four mock-ups or pictures side by side, to be chosen by eye before any code is written. */
export const COMPARE_PAGE_TOOL: ToolDefinition = {
  name: "compare-page",
  kind: "builtin",
  summary:
    "Writes one local HTML page with 2 to 4 UI mock-ups side by side (desktop and phone width), where the user picks one and copies the choice back; only when the user wants to see options.",
  requires: [],
  details: {
    example: 'harnix tool compare-page --title "Trang đăng nhập" --option "Gọn=a.html" --option "Có ảnh=b.html"',
    format:
      "Each option is <name>=<file>: a self-contained .html (at most 1 MiB; styles inside it, pictures as data:) or a .png, .jpg or .webp (at most 3 MiB), below the working directory. No script of a mock-up runs and nothing is loaded; blocked lists what will therefore not show. The page is written only below .harnix/tmp/ and opens no browser.",
    exitCodes: "0 the page was written; 2 usage error, nothing was written.",
  },
  args: [
    { name: "--option", type: "string", repeatable: true, required: true, description: "<name>=<file>, 2 to 4 times." },
    { name: "--title", type: "string", description: "What is being chosen; shown on the page and in the copied text." },
    { name: "--out", type: "string", description: "HTML file below .harnix/tmp/ (default .harnix/tmp/review/)." },
  ],
  run: compare,
};
