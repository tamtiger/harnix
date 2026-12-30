/**
 * The PDF branch of `office-text`: text per page, and chosen pages as PNG images. MuPDF (WebAssembly) is loaded only
 * here, so no other command or hook pays for it.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";

import type * as MuPdfModule from "mupdf";

import { resolveInsideCwd } from "src/core/tools/safety.js";
import { ToolUsageError, type ToolOutput } from "src/core/tools/types.js";

const MAX_RENDERED_PAGES = 10;
const MAX_IMAGE_SIDE = 2000;
const SCALE = 1.5;
const OUTPUT_ROOT = ".harnix/tmp/office-text";

/** `1,3-5` as page numbers, each inside the file, at most ten of them. */
export function pageList(value: string, pages: number): number[] {
  const usage = (): ToolUsageError =>
    new ToolUsageError(
      `--render takes page numbers inside the file (1 to ${String(pages)}), at most ${String(MAX_RENDERED_PAGES)}.`,
      "--render 1,3-4",
    );
  const chosen = new Set<number>();
  for (const part of value.split(",")) {
    const match = /^\s*(\d+)(?:-(\d+))?\s*$/u.exec(part);
    if (match === null) throw usage();
    const first = Number(match[1]);
    const last = Number(match[2] ?? match[1]);
    if (first < 1 || last < first || last > pages || last - first >= MAX_RENDERED_PAGES) throw usage();
    for (let page = first; page <= last; page += 1) chosen.add(page);
  }
  if (chosen.size > MAX_RENDERED_PAGES) throw usage();
  return [...chosen].sort((a, b) => a - b);
}

type MuPdf = typeof MuPdfModule;
type Document = InstanceType<MuPdf["Document"]>;

/** One folder name from the path below the working directory: no dots or separators, so it cannot climb. */
function folderName(cwd: string, name: string): string {
  const path = relative(cwd, resolve(cwd, name)).replace(/\.pdf$/iu, "");
  return path.replace(/[^\p{L}\p{M}\p{N}_]+/gu, "-").replace(/^-+|-+$/gu, "") || "pdf";
}

function renderPages(mupdf: MuPdf, document: Document, pages: number[], cwd: string, name: string): string[] {
  const folder = `${OUTPUT_ROOT}/${folderName(cwd, name)}`;
  const target = resolveInsideCwd(cwd, folder);
  mkdirSync(target, { recursive: true });
  return pages.map((number) => {
    const page = document.loadPage(number - 1);
    const [x0, y0, x1, y1] = page.getBounds();
    const scale = Math.min(SCALE, MAX_IMAGE_SIDE / Math.max(x1 - x0, y1 - y0, 1));
    const image = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, false).asPNG();
    const file = `${folder}/page-${String(number)}.png`;
    writeFileSync(resolveInsideCwd(cwd, file), image);
    return file;
  });
}

const DAMAGED = "The file is not a readable PDF; it may be damaged or cut short.";

function open(mupdf: MuPdf, data: Buffer): { document: Document; pages: number } | { reason: string } {
  const damaged = { reason: DAMAGED };
  try {
    const document = mupdf.Document.openDocument(data, "application/pdf");
    if (document.needsPassword()) return { reason: "The PDF needs a password; save a copy without one first." };
    const pages = document.countPages();
    return pages === 0 ? damaged : { document, pages };
  } catch {
    return damaged;
  }
}

/** Page texts until the output is full; undefined when a page of a half-repaired file cannot be read. */
function pageTexts(document: Document, pages: number, limit: number): string[] | undefined {
  const texts: string[] = [];
  let length = 0;
  try {
    for (let index = 0; index < pages && length <= limit; index += 1) {
      const text = document.loadPage(index).toStructuredText("preserve-whitespace").asText().trim();
      texts.push(text);
      length += text.length;
    }
  } catch {
    return undefined;
  }
  return texts;
}

export async function readPdf(
  data: Buffer,
  options: { readonly cwd: string; readonly name: string; readonly render: string | undefined; readonly limit: number },
): Promise<ToolOutput> {
  const mupdf = await import("mupdf");
  const opened = open(mupdf, data);
  if ("reason" in opened) return { ok: false, format: "pdf", reason: opened.reason };
  const { document, pages } = opened;
  const chosen = options.render === undefined ? [] : pageList(options.render, pages);
  const texts = pageTexts(document, pages, options.limit);
  if (texts === undefined) return { ok: false, format: "pdf", reason: DAMAGED };
  const images = chosen.length === 0 ? {} : { images: renderPages(mupdf, document, chosen, options.cwd, options.name) };
  if (texts.every((text) => text === "")) {
    // MuPDF repairs a broken file silently, and what it lost then looks like a page without text.
    if (document.asPDF()?.wasRepaired() === true)
      return { ok: false, format: "pdf", pages, reason: DAMAGED, ...images };
    const reason =
      "The PDF has no text layer (scanned or pictures only); --render <pages> saves pages as images to read.";
    return { ok: chosen.length > 0, format: "pdf", pages, reason, ...images };
  }
  const markdown = texts
    .map((text, i) => `## Page ${String(i + 1)}\n\n${text === "" ? "_no text_" : text}`)
    .join("\n\n");
  const truncated = markdown.length > options.limit || texts.length < pages;
  return {
    ok: true,
    format: "pdf",
    pages,
    markdown: truncated ? `${markdown.slice(0, options.limit)}\n\n[truncated]` : markdown,
    truncated,
    ...images,
  };
}
