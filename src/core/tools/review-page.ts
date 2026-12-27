import { createHash } from "node:crypto";
import { join, relative } from "node:path";

import { locateTask } from "src/core/tasks/task-location.js";
import { readActivePointer } from "src/core/tasks/task-resume.js";
import { loadTask, type TaskRecord } from "src/core/tasks/task.js";
import { readChanges } from "src/core/tools/page/changes.js";
import { REVIEW_SCRIPT } from "src/core/tools/page/client.js";
import { GROUPS, groupOf, type CutReason, type FileDiff } from "src/core/tools/page/diff.js";
import { imagesHtml, readReviewImages, type ReviewImage } from "src/core/tools/page/images.js";
import { escapeHtml, renderMarkdown } from "src/core/tools/page/markdown.js";
import { createPageMask, type PageMask } from "src/core/tools/page/mask.js";
import { requirePageProject, resolvePageOutput, writePage } from "src/core/tools/page/output.js";
import { COPY_FALLBACK, renderPage, REVIEW_STYLE } from "src/core/tools/page/shell.js";
import { inspectTextFile } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

const USAGE = "harnix tool review-page [--task <id>] [--base <ref>] [--no-diff] [--image <file>]... [--out <file>]";
export const MAX_PAGE_BYTES = 5 * 1024 * 1024;
/** Kept free for the frame of the page and for the one-line entries of files that no longer fit. */
const FRAME_BYTES = 256 * 1024;
const MAX_LISTED_CUTS = 50;
const DOCUMENTS = ["prd.md", "plan.md", "design.md"] as const;

const CUT_TEXT: Readonly<Record<CutReason, string>> = {
  binary: "File nhị phân, không hiện nội dung.",
  "file-limit": "Quá 200 file: chỉ nêu tên, chưa hiện nội dung.",
  "diff-too-large": "Diff quá lớn: phần còn lại không hiện.",
  "long-lines": "Có dòng quá dài, đã cắt bớt.",
  "page-limit": "Trang đã đủ 5 MiB: chỉ nêu tên, chưa hiện nội dung.",
  "not-read": "Không đọc được nội dung file này.",
};
const CHANGE_TEXT: Readonly<Record<FileDiff["change"], string>> = {
  added: "mới",
  deleted: "xóa",
  renamed: "đổi tên",
  modified: "sửa",
};

interface Section {
  id: string;
  title: string;
  html: string;
  items: { id: string; text: string }[];
}

interface Cut {
  file: string;
  reason: CutReason;
}

async function findTask(harnixRoot: string, requested: string | undefined): Promise<string | undefined> {
  // A pointer that cannot be read, or that names no task, is not a reason to refuse the diff.
  const id = requested ?? (await readActivePointer(harnixRoot).catch(() => ""));
  const known = id !== "" && (await locateTask(harnixRoot, id).catch(() => undefined)) !== undefined;
  if (known) return id;
  if (requested === undefined) return undefined;
  throw new ToolUsageError(`Task not found: ${requested}.`, "harnix status names the active task");
}

/** The goal and criteria of the record, so a Lite task without documents still has something to review. */
function summaryMarkdown(task: TaskRecord): string {
  const criteria = task.acceptanceCriteria.map((item) => `- **${item.id}**: ${item.text}`);
  return [`## Mục tiêu`, "", task.goal, "", "## Tiêu chí", "", ...criteria].join("\n");
}

async function planSection(
  harnixRoot: string,
  taskId: string,
  cut: Cut[],
  mask: PageMask,
): Promise<{ section: Section; title: string; redactions: number }> {
  const location = await locateTask(harnixRoot, taskId);
  if (location === undefined) throw new ToolUsageError(`Task not found: ${taskId}.`, "harnix status");
  const task = await loadTask(join(location.directory, "task.json"));
  const documents: [string, string][] = [["task", summaryMarkdown(task)]];
  for (const name of DOCUMENTS) {
    const file = inspectTextFile(location.directory, name);
    if (typeof file !== "string") documents.push([name, file.text]);
    else if (file !== "missing") cut.push({ file: name, reason: file === "too-large" ? "diff-too-large" : "not-read" });
  }
  const items: Section["items"] = [];
  let redactions = 0;
  const html = documents.map(([name, source]) => {
    const hidden = mask(source, "prose");
    redactions += hidden.masked;
    const id = name.replace(/\W/gu, "-");
    const rendered = renderMarkdown(hidden.text, id, name);
    items.push(...rendered.headings.filter((heading) => heading.level <= 2));
    return `<article class="doc"><p class="soft">${escapeHtml(name)}</p>${rendered.html}</article>`;
  });
  return {
    section: { id: "plan", title: "Kế hoạch và yêu cầu", html: html.join("\n"), items },
    title: mask(task.title, "prose").text,
    redactions,
  };
}

const ROW_CLASS = { add: "a", del: "d", same: "s", hunk: "h" } as const;

function fileHtml(file: FileDiff, id: string, open: boolean): string {
  const from = file.from === undefined ? "" : `${escapeHtml(file.from)} → `;
  const rows = file.lines
    .map((line) => {
      const number = line.line === undefined ? "" : `<button type="button" class="n">${line.line}</button>`;
      return `<tr class="${ROW_CLASS[line.kind]}"><td>${number}</td><td>${escapeHtml(line.text)}</td></tr>`;
    })
    .join("\n");
  const note = file.cut === undefined ? "" : `<p class="note">${CUT_TEXT[file.cut]}</p>`;
  const table = rows === "" ? "" : `<div class="scroll"><table class="diff">${rows}</table></div>`;
  const empty =
    rows === "" && note === "" ? '<p class="note">Không đổi nội dung (đổi tên, quyền hoặc file rỗng).</p>' : "";
  const path = escapeHtml(file.path);
  return `<details class="file" id="${id}" data-path="${path}"${open ? " open" : ""}><summary><code>${from}${path}</code> <span class="soft">${CHANGE_TEXT[file.change]}, +${file.added} −${file.removed}</span></summary>
<p class="note"><button type="button" data-ref="${path}">Góp ý cả file</button></p>${note}${table}${empty}</details>`;
}

/** The change in its reading order; a file that no longer fits the page is named without its content. */
function changeSections(files: readonly FileDiff[], budget: number, cut: Cut[]): Section[] {
  let left = budget;
  let count = 0;
  const sections: Section[] = [];
  for (const group of GROUPS) {
    const members = files.filter((file) => groupOf(file.path) === group.id);
    if (members.length === 0) continue;
    const items: Section["items"] = [];
    const parts = members.map((file) => {
      const id = `f-${(count += 1)}`;
      items.push({ id, text: file.path });
      let shown = file;
      let html = fileHtml(shown, id, group.id !== "generated");
      if (Buffer.byteLength(html) > left) {
        shown = { ...file, lines: [], cut: "page-limit" };
        html = fileHtml(shown, id, false);
      } else left -= Buffer.byteLength(html);
      if (shown.cut !== undefined) cut.push({ file: file.path, reason: shown.cut });
      return html;
    });
    sections.push({ id: `g-${group.id}`, title: `${group.title} (${members.length})`, html: parts.join("\n"), items });
  }
  return sections;
}

/** The pictures come first: whoever passes them wants an opinion on what they show. */
function imageSections(images: readonly ReviewImage[], used: number): Section[] {
  if (images.length === 0) return [];
  const items = images.map(({ id, name }) => ({ id, text: name }));
  const html = imagesHtml(images);
  if (Buffer.byteLength(html) + used > MAX_PAGE_BYTES - FRAME_BYTES)
    throw new ToolUsageError("The pictures and the plan do not fit a page of 5 MiB.", "leave some pictures out");
  return [{ id: "images", title: `Ảnh giao diện (${images.length})`, html, items }];
}

function pageSections(
  images: readonly ReviewImage[],
  plan: Section | undefined,
  files: readonly FileDiff[],
  cut: Cut[],
): Section[] {
  const planBytes = plan === undefined ? 0 : Buffer.byteLength(plan.html);
  const pictures = imageSections(images, planBytes);
  const used = pictures.reduce((sum, section) => sum + Buffer.byteLength(section.html), planBytes);
  return [
    ...pictures,
    ...(plan === undefined ? [] : [plan]),
    ...changeSections(files, MAX_PAGE_BYTES - FRAME_BYTES - used, cut),
  ];
}

function bodyHtml(title: string, subtitle: string, sections: readonly Section[]): string {
  const contents = sections.map(
    (section) =>
      `<p><a href="#${section.id}"><strong>${escapeHtml(section.title)}</strong></a></p><ul>${section.items
        .map((item) => `<li><a href="#${escapeHtml(item.id)}">${escapeHtml(item.text)}</a></li>`)
        .join("")}</ul>`,
  );
  const main = sections.map(
    (section) => `<section id="${section.id}"><h2>${escapeHtml(section.title)}</h2>\n${section.html}</section>`,
  );
  return `<div class="layout"><main>
<h1>${escapeHtml(title)}</h1><p class="soft">${escapeHtml(subtitle)}</p>
<nav aria-label="Mục lục"><details open><summary>Mục lục</summary>${contents.join("")}</details></nav>
${main.join("\n")}
</main>
<aside aria-label="Góp ý"><h2>Góp ý (<span id="count">0</span>)</h2>
<p class="soft">Bấm “Góp ý” ở một mục, bấm số dòng hoặc bấm vào ảnh. Góp ý chỉ lưu trong trình duyệt này.</p>
<form id="composer" hidden><code id="composer-ref"></code>
<textarea id="composer-text" rows="4" aria-label="Nội dung góp ý"></textarea>
<div><button type="submit" class="main">Lưu góp ý</button><button type="button" id="composer-cancel">Hủy</button></div></form>
<ol id="comments"></ol>
<button type="button" id="copy" class="main" disabled>Sao chép tất cả góp ý</button>
<p id="storage-status" role="status"></p>
${COPY_FALLBACK}</aside></div>`;
}

interface ReviewView {
  project: string;
  taskId: string | undefined;
  title: string | undefined;
  /** What the diff was compared with; undefined without a diff. */
  scope: string | undefined;
  sections: readonly Section[];
  pictures: boolean;
}

function renderReview(view: ReviewView): string {
  const title = view.title ?? (view.scope === undefined ? "Ảnh giao diện" : "Thay đổi trong kho mã");
  const subtitle = `${view.taskId ?? "Không gắn task"} · ${view.scope ?? "không kèm diff"}`;
  return renderPage({
    title,
    key: createHash("sha256")
      .update(`${view.project}\0${view.taskId ?? "diff"}`)
      .digest("hex")
      .slice(0, 16),
    style: REVIEW_STYLE,
    script: REVIEW_SCRIPT,
    body: bodyHtml(title, subtitle, view.sections),
    ...(view.pictures ? { policy: { more: ["img-src data:"] } } : {}),
  });
}

const text = (value: string | true | undefined): string | undefined => (typeof value === "string" ? value : undefined);

async function review(context: ToolContext): Promise<ToolOutput> {
  const { options, lists } = context.parsed;
  const project = await requirePageProject(context.cwd, "review-page");
  const harnixRoot = join(project, ".harnix");
  const base = text(options["--base"]) ?? "HEAD";
  const taskId = await findTask(harnixRoot, text(options["--task"]));
  const images = readReviewImages(context.cwd, lists?.["--image"] ?? []);
  const cut: Cut[] = [];
  const mask = createPageMask(context.home);
  const target = await resolvePageOutput(
    { project, cwd: context.cwd, out: text(options["--out"]), fallback: `review/${taskId ?? "diff"}.html` },
    "review-page",
  );
  const plan = taskId === undefined ? undefined : await planSection(harnixRoot, taskId, cut, mask);
  const changes = options["--no-diff"] === true ? undefined : await readChanges(context, base, mask);
  if (plan === undefined && changes === undefined && images.length === 0)
    throw new ToolUsageError("There is nothing to review: no task and no Git change to read.", USAGE);

  const files = changes?.files ?? [];
  const sections = pageSections(images, plan?.section, files, cut);
  const scope = changes === undefined ? undefined : `${files.length} file đổi so với ${base}`;
  const html = renderReview({ project, taskId, title: plan?.title, scope, sections, pictures: images.length > 0 });
  await writePage(target, html);
  return {
    ok: true,
    path: relative(context.cwd, target).replaceAll("\\", "/"),
    ...(taskId === undefined ? {} : { task: taskId }),
    sections: sections.length,
    ...(images.length === 0 ? {} : { images: images.length }),
    files: files.length,
    bytes: Buffer.byteLength(html),
    cutFiles: cut.length,
    cut: cut.slice(0, MAX_LISTED_CUTS),
    redactions: (plan?.redactions ?? 0) + files.reduce((sum, file) => sum + file.redactions, 0),
    next: "Give the user this path; they open it, comment and paste the copied text back. It is not an approval by itself.",
  };
}

/** One self-contained page with the plan and the diff, where a person comments and copies the comments back. */
export const REVIEW_PAGE_TOOL: ToolDefinition = {
  name: "review-page",
  kind: "builtin",
  summary:
    "Writes one local HTML page with the task's plan and the Git diff, where the user comments on a heading or a line, or pins a comment on a screenshot, and copies the comments back into the chat.",
  requires: [],
  details: {
    example: "harnix tool review-page --no-diff --image .harnix/tmp/shots/390x844.png",
    format:
      "Without --task it shows the active task, or only the diff when there is none. The diff holds uncommitted work and new files against --base (default HEAD; for a branch, from the commit both sides share). The page is written only below .harnix/tmp/, opens no browser and loads nothing from the network. Read cut: files whose content is not (fully) shown. --image adds a screenshot below the working directory (PNG, JPEG or WebP; at most 6, 3 MiB together); text inside a picture is not masked.",
    exitCodes: "0 the page was written; 2 usage error, nothing was written.",
  },
  args: [
    { name: "--task", type: "string", description: "Task to show (default: the active task)." },
    { name: "--base", type: "string", description: "Commit, branch or tag the diff starts from (default HEAD)." },
    { name: "--no-diff", type: "boolean", description: "Only the plan and requirements of the task." },
    { name: "--image", type: "string", repeatable: true, description: "Screenshot to pin comments on; repeatable." },
    { name: "--out", type: "string", description: "HTML file below .harnix/tmp/ (default .harnix/tmp/review/)." },
  ],
  run: review,
};
