import { existsSync, readFileSync, statSync } from "node:fs";
import { extname } from "node:path";

import { flagHiddenCharacters } from "src/core/tools/hidden-content.js";
import { readPdf } from "src/core/tools/office-pdf.js";
import { resolveInsideCwd } from "src/core/tools/safety.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { ZipArchive, ZipError } from "src/core/tools/zip-reader.js";

const MAX_FILE_BYTES = 30 * 1024 * 1024;
const MAX_MARKDOWN = 200_000;
const MAX_COLUMNS = 50;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/giu, (whole, code: string) => {
    if (code.startsWith("#x")) return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
    if (code.startsWith("#")) return String.fromCodePoint(Number(code.slice(1)));
    return ENTITIES[code] ?? whole;
  });
}

const textOf = (xml: string): string =>
  decode(
    xml
      .replace(/<w:tab\s*\/>/gu, "\t")
      .replace(/<w:br\s*\/>/gu, "\n")
      .replace(
        /<(?:w:t|t)(?:\s[^>]*)?>([\s\S]*?)<\/(?:w:t|t)>|<[^>]+>/gu,
        (_whole, inner: string | undefined) => inner ?? "",
      ),
  );

const cell = (value: string): string =>
  value
    .replace(/\|/gu, "\\|")
    .replace(/\s*\n\s*/gu, " ")
    .trim();

function table(rows: string[][]): string {
  const width = Math.min(MAX_COLUMNS, Math.max(1, ...rows.map((row) => row.length)));
  const pad = (row: string[]): string =>
    `| ${Array.from({ length: width }, (_, i) => cell(row[i] ?? "")).join(" | ")} |`;
  const [head = [], ...body] = rows;
  return [pad(head), `| ${Array.from({ length: width }, () => "---").join(" | ")} |`, ...body.map(pad)].join("\n");
}

/**
 * Non-overlapping elements that start at `opener` and end at the first `closeOf(opener text)` after it. The closing tag
 * is searched with indexOf, and once a closing tag is missing for good the scan for it stops, so unclosed openers cost
 * linear time instead of rescanning to the end of the document for each one.
 */
function* spans(text: string, opener: RegExp, closeOf: (open: string) => string): Generator<string> {
  const missing = new Set<string>();
  const pattern = new RegExp(opener.source, "gu");
  for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
    const close = closeOf(match[0]);
    if (missing.has(close)) continue;
    const end = text.indexOf(close, match.index);
    if (end < 0) {
      missing.add(close);
      continue;
    }
    yield text.slice(match.index, end + close.length);
    pattern.lastIndex = end + close.length;
  }
}

/** Paragraphs, headings, list items and tables of a docx `word/document.xml`, as Markdown. */
export function docxToMarkdown(xml: string): string {
  const out: string[] = [];
  const body = /<w:body[^>]*>([\s\S]*)<\/w:body>/u.exec(xml)?.[1] ?? xml;
  for (const source of spans(body, /<w:tbl>|<w:p[ >]/u, (open) => (open === "<w:tbl>" ? "</w:tbl>" : "</w:p>"))) {
    if (source.startsWith("<w:tbl>")) {
      const rows = [...spans(source, /<w:tr[ >]/u, () => "</w:tr>")].map((row) =>
        [...spans(row, /<w:tc>/u, () => "</w:tc>")].map((tc) => textOf(tc)),
      );
      if (rows.length > 0) out.push(table(rows));
      continue;
    }
    const text = textOf(source).trim();
    if (text === "") continue;
    const level = /<w:pStyle w:val="(?:Heading|heading|Title)(\d?)"/u.exec(source);
    if (level !== null) out.push(`${"#".repeat(Math.min(6, Number(level[1] || 1)))} ${text}`);
    else out.push(/<w:numPr[ >/]/u.test(source) ? `- ${text}` : text);
  }
  return out.join("\n\n");
}

const columnIndex = (reference: string): number =>
  [...(/^[A-Z]+/u.exec(reference)?.[0] ?? "A")].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) -
  1;

function sharedStrings(zip: ZipArchive): string[] {
  if (!zip.has("xl/sharedStrings.xml")) return [];
  return [
    ...zip
      .read("xl/sharedStrings.xml")
      .toString("utf8")
      .matchAll(/<si>([\s\S]*?)<\/si>/gu),
  ].map((si) => textOf(si[1] ?? ""));
}

/** One worksheet as rows of cell text, at most `maxRows` rows; formulas show their cached value. */
export function sheetRows(
  xml: string,
  strings: readonly string[],
  maxRows: number,
): { rows: string[][]; truncated: boolean } {
  const rows: string[][] = [];
  let truncated = false;
  for (const rowXml of spans(xml, /<row[ >]/u, () => "</row>")) {
    if (rows.length >= maxRows) {
      truncated = true;
      break;
    }
    const cells: string[] = [];
    for (const match of rowXml.matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/gu)) {
      const attributes = match[1] ?? "";
      const inner = match[2] ?? "";
      const index = columnIndex(/\br="([A-Z]+\d+)"/u.exec(attributes)?.[1] ?? "A1");
      if (index >= MAX_COLUMNS) continue;
      const type = /\bt="(\w+)"/u.exec(attributes)?.[1];
      const value = /<v>([\s\S]*?)<\/v>/u.exec(inner)?.[1];
      let text = "";
      if (type === "s" && value !== undefined) text = strings[Number(value)] ?? "";
      else if (type === "inlineStr") text = textOf(inner);
      else if (value !== undefined) text = type === "b" ? (value === "1" ? "TRUE" : "FALSE") : decode(value);
      cells[index] = text;
    }
    rows.push(Array.from(cells, (value) => value ?? ""));
  }
  return { rows, truncated };
}

function xlsxToMarkdown(zip: ZipArchive, maxRows: number): { markdown: string; sheets: string[]; truncated: boolean } {
  const workbook = zip.read("xl/workbook.xml").toString("utf8");
  const rels = zip.has("xl/_rels/workbook.xml.rels") ? zip.read("xl/_rels/workbook.xml.rels").toString("utf8") : "";
  const targets = new Map<string, string>();
  for (const rel of rels.matchAll(/<Relationship\s[^>]*>/gu)) {
    const id = /\bId="([^"]+)"/u.exec(rel[0])?.[1];
    const target = /\bTarget="([^"]+)"/u.exec(rel[0])?.[1];
    if (id !== undefined && target !== undefined) targets.set(id, target.replace(/^\/?(?:xl\/)?/u, "xl/"));
  }
  const strings = sharedStrings(zip);
  const parts: string[] = [];
  const names: string[] = [];
  let truncated = false;
  for (const sheet of workbook.matchAll(/<sheet\s[^>]*>/gu)) {
    const name = decode(/\bname="([^"]*)"/u.exec(sheet[0])?.[1] ?? "Sheet");
    const target = targets.get(/\br:id="([^"]+)"/u.exec(sheet[0])?.[1] ?? "");
    if (target === undefined || !zip.has(target)) continue;
    const { rows, truncated: cut } = sheetRows(zip.read(target).toString("utf8"), strings, maxRows);
    names.push(name);
    truncated ||= cut;
    parts.push(`## ${name}\n\n${rows.length === 0 ? "_empty_" : table(rows)}`);
  }
  return { markdown: parts.join("\n\n"), sheets: names, truncated };
}

const READABLE = new Set([".docx", ".xlsx", ".pdf"]);

/** The arguments of one call, refused before any file is read. */
function readRequest(context: ToolContext): {
  name: string;
  extension: string;
  maxRows: number;
  render: string | undefined;
} {
  const name = context.parsed.positionals[0] ?? "";
  const extension = extname(name).toLowerCase();
  const rowsOption = context.parsed.options["--rows"];
  const maxRows = rowsOption === undefined ? 200 : Number(rowsOption);
  if (!Number.isInteger(maxRows) || maxRows < 1 || maxRows > 5000) {
    throw new ToolUsageError("--rows must be an integer from 1 to 5000.", "--rows 200");
  }
  if (!READABLE.has(extension)) {
    throw new ToolUsageError(
      "Only .docx, .xlsx and .pdf files are read.",
      "harnix tool office-text <file.docx|file.xlsx|file.pdf>",
    );
  }
  const render = context.parsed.options["--render"];
  if (render !== undefined && extension !== ".pdf") throw new ToolUsageError("--render is for a .pdf file only.");
  return { name, extension, maxRows, render: render === undefined ? undefined : String(render) };
}

function readDocument(context: ToolContext): Promise<ToolOutput> {
  const { name, extension, maxRows, render } = readRequest(context);
  const path = resolveInsideCwd(context.cwd, name);
  if (!existsSync(path))
    throw new ToolUsageError(`File not found: ${name}`, "Pass a file below the working directory.");
  if (statSync(path).size > MAX_FILE_BYTES)
    throw new ToolUsageError("The file is larger than 30 MiB.", "Open a smaller file.");
  if (extension === ".pdf") {
    return readPdf(readFileSync(path), {
      cwd: context.cwd,
      name,
      render,
      limit: MAX_MARKDOWN,
    });
  }
  let markdown: string;
  let sheets: string[] | undefined;
  let truncated = false;
  try {
    const zip = new ZipArchive(readFileSync(path));
    if (extension === ".docx") {
      markdown = docxToMarkdown(zip.read("word/document.xml").toString("utf8"));
    } else {
      const result = xlsxToMarkdown(zip, maxRows);
      ({ markdown, sheets, truncated } = result);
    }
  } catch (error) {
    if (error instanceof ZipError) throw new ToolUsageError(error.message, "Pass a valid, not oversized Office file.");
    throw error;
  }
  if (markdown.length > MAX_MARKDOWN) {
    markdown = `${markdown.slice(0, MAX_MARKDOWN)}\n\n[truncated]`;
    truncated = true;
  }
  return Promise.resolve({
    ok: true,
    format: extension.slice(1),
    markdown,
    truncated,
    ...(sheets === undefined ? {} : { sheets }),
  });
}

export const OFFICE_TEXT_TOOL: ToolDefinition = {
  name: "office-text",
  kind: "builtin",
  summary: "Reads a .docx, .xlsx or .pdf file as Markdown; macros, scripts and external links are never run or read.",
  details: { example: "harnix tool office-text report.xlsx --rows 50" },
  requires: [],
  args: [
    {
      name: "<file>",
      type: "positional",
      required: true,
      description: ".docx, .xlsx or .pdf file inside the working directory.",
    },
    { name: "--rows", type: "string", description: "xlsx: most rows read per sheet (default 200, at most 5000)." },
    {
      name: "--render",
      type: "string",
      description: "pdf: also save these pages (1,3-4; at most 10) as PNG below .harnix/tmp/office-text/.",
    },
  ],
  run: async (context): Promise<ToolOutput> => {
    const output = await readDocument(context);
    return flagHiddenCharacters(output, [output.markdown, output.sheets]);
  },
};
