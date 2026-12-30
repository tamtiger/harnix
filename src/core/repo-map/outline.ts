import { lstat, readFile, realpath } from "node:fs/promises";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";

import {
  assertOutlineOptions,
  filterSymbols,
  makeResult,
  makeSymbol,
  pageSymbols,
  secretValue,
} from "./outline-helpers.js";
import { csharpBraceProfile, extractBraceLanguageSymbols, findBraceBlockEnd } from "./outline-brace.js";
import { extractWithLoadedParser } from "./tree-sitter/tree-symbols.js";
import {
  defaultRepoMapLimits,
  type RepoMapOutlineOptions,
  type RepoMapOutlineResultV1,
  type RepoMapSymbolKind,
  type RepoMapSymbolOutlineV1,
} from "./types.js";

export type { RepoMapOutlineOptions, RepoMapOutlineResultV1, RepoMapSymbolKind, RepoMapSymbolOutlineV1 };

const languageByExtension: Readonly<Record<string, string>> = Object.fromEntries(
  "cjs:javascript,cs:csharp,go:go,java:java,js:javascript,jsx:javascript,md:markdown,mdx:markdown,mjs:javascript,php:php,py:python,ts:typescript,tsx:typescript"
    .split(",")
    .map((p) => p.split(":") as [string, string]),
);
const ignoredDirs = new Set(
  ".agents,.cache,.claude,.codex,.gemini,.git,.harnix,.kilo,.kiro,.next,.pytest_cache,.trellis,.turbo,.understand-anything,.worktrees,__pycache__,bin,build,coverage,dist,node_modules,obj,vendor".split(
    ",",
  ),
);
import { secretPath } from "./inventory.js";
import { attachSymbolBodies } from "./outline-body.js";
import { extractMarkdownSymbols } from "./outline-markdown.js";
import { isMissingPathError } from "src/utils/errno.js";

const directoryHint =
  "--outline needs a file, not a directory: pass one file, or find it with harnix repo-map --query <text>.";

/** An empty result is not proof the symbol is absent from the project: it is only not declared in this file. */
const undeclaredHint = (symbol: string): string => {
  const name = /^[\p{L}\p{N}_.]+$/u.test(symbol) ? symbol : "<name>";
  return `This file does not declare that symbol; find where it is used or declared with harnix repo-map --refs ${name}.`;
};

export async function createRepoMapOutline(
  options: RepoMapOutlineOptions & { readonly root: string },
): Promise<RepoMapOutlineResultV1> {
  assertOutlineOptions(options);
  if (isHiddenPath(options.target)) return makeResult("not-found", options);
  const resolvedRoot = resolve(options.root);
  const candidate = join(resolvedRoot, options.target);
  try {
    const [realRoot, metadata] = await Promise.all([realpath(resolvedRoot), lstat(candidate)]);
    if (metadata.isDirectory()) return { ...makeResult("skipped", options), hint: directoryHint };
    if (!metadata.isFile() || metadata.isSymbolicLink()) return makeResult("skipped", options);
    const rel = relative(realRoot, await realpath(candidate));
    if (rel !== "" && (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`)))
      return makeResult("not-found", options);
    if (metadata.size > defaultRepoMapLimits.maxBytesPerFile) return makeResult("skipped", options);
    return outlineContent(await readFile(candidate), options);
  } catch (error: unknown) {
    const isMissing = isMissingPathError(error);
    return makeResult(isMissing ? "not-found" : "skipped", options);
  }
}

/** Generated, vendored and secret-bearing paths are never outlined. */
export function isHiddenPath(path: string): boolean {
  return path.split("/").some((part) => ignoredDirs.has(part)) || secretPath.test(path);
}

/** The outline of one file from its bytes, wherever they came from. */
export function outlineContent(raw: Buffer, options: RepoMapOutlineOptions): RepoMapOutlineResultV1 {
  if (raw.subarray(0, 8_192).includes(0)) return makeResult("skipped", options);
  const ext = extname(options.target).slice(1).toLowerCase();
  const text = raw.toString("utf8");
  const all = filterSymbols(extractFileSymbols(text, ext), options.symbol);
  const { listed, truncated, nextOffset } = pageSymbols(all, options.offset ?? 0, options.limit);
  const symbols = options.body === true ? attachSymbolBodies(text, listed) : listed;
  const result = makeResult("ready", options, symbols, truncated, languageByExtension[ext], nextOffset);
  if (options.symbol === undefined || all.length > 0) return result;
  return { ...result, hint: undeclaredHint(options.symbol.trim()) };
}

export function extractFileSymbols(content: string, extension: string): RepoMapSymbolOutlineV1[] {
  const lines = content.replaceAll("\r\n", "\n").split("\n");
  const ext = extension.replace(/^\./u, "").toLowerCase();
  if (ext === "md" || ext === "mdx") return extractMarkdownSymbols(lines);
  if (ext === "py") return extractPythonSymbols(lines);
  if (ext === "go") return extractGoSymbols(lines);
  const fromTree = extractWithLoadedParser(content, ext);
  if (fromTree) return fromTree;
  return ext === "cs" ? extractBraceLanguageSymbols(lines, csharpBraceProfile) : extractBraceLanguageSymbols(lines);
}

function extractPythonSymbols(lines: readonly string[]): RepoMapSymbolOutlineV1[] {
  const symbols: RepoMapSymbolOutlineV1[] = [];
  let activeClass: { indent: number; name: string } | undefined;
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i] ?? "";
    const trimmed = raw.trim();
    if (trimmed.length === 0 || trimmed.startsWith("#") || secretValue.test(trimmed)) continue;
    const indent = raw.length - raw.trimStart().length;
    if (activeClass && indent <= activeClass.indent) activeClass = undefined;
    const classMatch = /^class\s+([A-Za-z_]\w*)/u.exec(trimmed);
    if (classMatch && indent === 0) {
      const name = classMatch[1]!;
      activeClass = { indent, name };
      symbols.push(makeSymbol([name, "class", !name.startsWith("_"), i + 1, findPyEnd(lines, i, indent), trimmed]));
      continue;
    }
    const defMatch = /^(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(/u.exec(trimmed);
    if (!defMatch) continue;
    const name = defMatch[1]!;
    const end = findPyEnd(lines, i, indent);
    if (indent === 0) symbols.push(makeSymbol([name, "function", !name.startsWith("_"), i + 1, end, trimmed]));
    else if (activeClass && indent > activeClass.indent)
      symbols.push(makeSymbol([name, "method", !name.startsWith("_"), i + 1, end, trimmed, activeClass.name]));
  }
  return symbols;
}

function findPyEnd(lines: readonly string[], startIndex: number, baseIndent: number): number {
  let endLine = startIndex + 1;
  let paren = 0;
  let inTriple = false;
  for (let i = startIndex; i < lines.length; i += 1) {
    const raw = lines[i] ?? "";
    const trimmed = raw.trim();
    if (i > startIndex && !inTriple && paren === 0 && isPyBreak(raw, trimmed, baseIndent)) break;
    if (trimmed.length > 0 && !trimmed.startsWith("#")) endLine = i + 1;
    const triples = trimmed.match(/"""|'''/gu);
    if (triples && triples.length % 2 === 1) inTriple = !inTriple;
    if (!inTriple) paren = updateParenDepth(trimmed, paren);
  }
  return endLine;
}

function isPyBreak(raw: string, trimmed: string, baseIndent: number): boolean {
  return trimmed.length > 0 && !trimmed.startsWith("#") && raw.length - raw.trimStart().length <= baseIndent;
}

function updateParenDepth(line: string, current: number): number {
  let depth = current;
  for (const ch of line) {
    if ("([{".includes(ch)) depth += 1;
    else if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
  }
  return depth;
}

function extractGoSymbols(lines: readonly string[]): RepoMapSymbolOutlineV1[] {
  const symbols: RepoMapSymbolOutlineV1[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = (lines[i] ?? "").trim();
    if (trimmed.length === 0 || trimmed.startsWith("//") || secretValue.test(trimmed)) continue;
    const typeMatch = /^type\s+([A-Za-z_]\w*)\s+(struct|interface|\S+)/u.exec(trimmed);
    if (typeMatch) {
      const name = typeMatch[1]!;
      const isBlock = typeMatch[2] === "struct" || typeMatch[2] === "interface";
      const kind = isBlock ? (typeMatch[2] === "interface" ? "interface" : "struct") : "type";
      const end = isBlock ? findBraceBlockEnd(lines, i) : i + 1;
      symbols.push(makeSymbol([name, kind, /^[A-Z]/u.test(name), i + 1, end, trimmed]));
      continue;
    }
    const end = findBraceBlockEnd(lines, i);
    const methodMatch = /^func\s*\(\s*(?:[A-Za-z_]\w*\s+)?\*?([A-Za-z_]\w*)\s*\)\s*([A-Za-z_]\w*)\s*\(/u.exec(trimmed);
    if (methodMatch) {
      const name = methodMatch[2]!;
      symbols.push(makeSymbol([name, "method", /^[A-Z]/u.test(name), i + 1, end, trimmed, methodMatch[1]]));
      continue;
    }
    const funcMatch = /^func\s+([A-Za-z_]\w*)\s*[([]/u.exec(trimmed);
    if (funcMatch)
      symbols.push(makeSymbol([funcMatch[1]!, "function", /^[A-Z]/u.test(funcMatch[1]!), i + 1, end, trimmed]));
  }
  return symbols;
}
