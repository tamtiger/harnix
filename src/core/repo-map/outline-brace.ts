import { makeSymbol, secretValue, stripComments } from "./outline-helpers.js";
import { type ContainerKind, type RepoMapSymbolOutlineV1 } from "./types.js";

/**
 * Regexes and scope rules for one brace language family. `nested` switches on the stricter reading used for
 * C#: types nested in types, signatures spread over lines, bodiless (`;`) and expression-bodied (`=>`) methods.
 */
export interface BraceProfile {
  readonly containerRe: RegExp;
  readonly methodRe: RegExp;
  readonly nested: boolean;
}

const reservedMethodNames = new Set("if,for,while,switch,catch,return,sizeof,typeof,new".split(","));
const topFnRe = /^(?:export\s+)?(?:default\s+)?(?:public\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/u;
const attributePrefix = /^(?:\[[^\]]+\]\s*)+/u;
const MAX_SIGNATURE_LINES = 15;

export const defaultBraceProfile: BraceProfile = {
  containerRe:
    /^(?:export\s+)?(?:default\s+)?(?:public\s+|internal\s+)?(?:abstract\s+|sealed\s+|final\s+|partial\s+)?(class|interface|enum|struct|record|namespace)\s+([A-Za-z_$][\w$.\\]*)/u,
  methodRe:
    /^(?:(?:public|private|protected|internal|static|async|override|virtual|readonly|abstract|get|set|function)\s+)*(?:[A-Za-z_$][\w$<>[\],.?]*\s+)?([A-Za-z_$][\w$]*)\s*(?:<[^>]+>)?\s*\([^)]*\)(?:[^{;]*\{|[^;]*$)/u,
  nested: false,
};

export const csharpBraceProfile: BraceProfile = {
  containerRe:
    /^(?:export\s+)?(?:default\s+)?(?:(?:public|private|protected|internal|static|abstract|sealed|final|partial|unsafe|readonly|ref|file|new)\s+)*(class|interface|enum|struct|record|namespace)\s+([A-Za-z_$][\w$.\\]*)/u,
  methodRe:
    /^(?:(?:public|private|protected|internal|static|async|override|virtual|readonly|abstract|sealed|extern|unsafe|new|partial|get|set|function)\s+)*(?:[A-Za-z_$][\w$<>[\],.?() ]*?\s+)?([A-Za-z_$][\w$]*)\s*(?:<[^>]+>)?\s*\((?:[^()]|\([^()]*\))*\)\s*(?:where\s[^{;=]*)?(\{|;|=>|$)/u,
  nested: true,
};

interface ScopeFrame {
  readonly depth: number;
  readonly endLine: number;
  readonly name: string;
}

interface ScopeState {
  ns?: { endLine: number; name: string } | undefined;
  stack: ScopeFrame[];
}

export function extractBraceLanguageSymbols(
  lines: readonly string[],
  profile: BraceProfile = defaultBraceProfile,
): RepoMapSymbolOutlineV1[] {
  const symbols: RepoMapSymbolOutlineV1[] = [];
  const scope: ScopeState = { stack: [] };
  let depth = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i] ?? "";
    const trimmed = raw.trim();
    if (!/^(?:$|\/\/|\*)/u.test(trimmed) && !secretValue.test(trimmed)) {
      const symbol = processLineSymbol(lines, i, trimmed, depth, scope, profile);
      if (symbol) symbols.push(symbol);
    }
    for (const ch of stripComments(raw)) depth += ch === "{" ? 1 : ch === "}" ? -1 : 0;
    depth = Math.max(0, depth);
  }
  return symbols;
}

export function findBraceBlockEnd(lines: readonly string[], startIndex: number): number {
  let balance = 0;
  let paren = 0;
  let seenOpen = false;
  for (let i = startIndex; i < lines.length; i += 1) {
    const line = stripComments(lines[i] ?? "");
    for (const ch of line) {
      if (ch === "(") paren += 1;
      else if (ch === ")") paren = Math.max(0, paren - 1);
      else if (paren === 0 && ch === "{") {
        balance += 1;
        seenOpen = true;
      } else if (paren === 0 && ch === "}") balance -= 1;
    }
    if (seenOpen && balance <= 0) return i + 1;
    if (!seenOpen && paren === 0 && line.endsWith(";")) return i + 1;
  }
  return startIndex + 1;
}

function processLineSymbol(
  lines: readonly string[],
  i: number,
  trimmed: string,
  depth: number,
  scope: ScopeState,
  profile: BraceProfile,
): RepoMapSymbolOutlineV1 | undefined {
  if (scope.ns && i + 1 > scope.ns.endLine) scope.ns = undefined;
  while (scope.stack.length > 0 && i + 1 > scope.stack[scope.stack.length - 1]!.endLine) scope.stack.pop();
  const cur = scope.stack[scope.stack.length - 1];
  const inScopeTop = profile.nested && cur !== undefined ? depth === cur.depth : scope.ns ? depth === 1 : depth === 0;
  const topSymbol = inScopeTop ? matchTopBrace(lines, i, trimmed, profile) : undefined;
  if (topSymbol && acceptsTop(topSymbol, cur, profile)) {
    registerScope(topSymbol, depth, scope, profile);
    return topSymbol;
  }
  return cur && depth === cur.depth ? tryMatchMethod(lines, i, trimmed, cur.name, profile) : undefined;
}

function acceptsTop(symbol: RepoMapSymbolOutlineV1, cur: ScopeFrame | undefined, profile: BraceProfile): boolean {
  if (!profile.nested || cur === undefined) return true;
  return /^(?:class|interface|struct|record|enum|namespace)$/u.test(symbol.kind);
}

function registerScope(symbol: RepoMapSymbolOutlineV1, depth: number, scope: ScopeState, profile: BraceProfile): void {
  if (symbol.kind === "namespace") {
    scope.ns = { endLine: symbol.endLine, name: symbol.name };
    return;
  }
  if (!/^(?:class|interface|struct|record)$/u.test(symbol.kind)) return;
  if (!profile.nested) scope.stack.length = 0;
  scope.stack.push({ depth: depth + 1, endLine: symbol.endLine, name: symbol.name });
}

function collectPrecedingAttributes(lines: readonly string[], currentIndex: number): string[] {
  const attrs: string[] = [];
  let k = currentIndex - 1;
  while (k >= 0) {
    const prev = (lines[k] ?? "").trim();
    if (prev.length === 0) break;
    if (prev.startsWith("//") || prev.startsWith("/*") || prev.startsWith("*")) break;
    if (/^\[.+\]$/u.test(prev)) {
      attrs.unshift(prev);
      k -= 1;
    } else {
      break;
    }
  }
  return attrs;
}

function parenBalance(text: string): number {
  let balance = 0;
  for (const ch of text) balance += ch === "(" ? 1 : ch === ")" ? -1 : 0;
  return balance;
}

function tryMatchMethod(
  lines: readonly string[],
  i: number,
  trimmed: string,
  container: string,
  profile: BraceProfile,
): RepoMapSymbolOutlineV1 | undefined {
  const matchAttr = attributePrefix.exec(trimmed);
  let methodPart = matchAttr ? trimmed.slice(matchAttr[0].length) : trimmed;
  let extra = 0;
  while (
    profile.nested &&
    parenBalance(methodPart) > 0 &&
    extra < MAX_SIGNATURE_LINES &&
    i + extra + 1 < lines.length
  ) {
    extra += 1;
    methodPart += ` ${(lines[i + extra] ?? "").trim()}`;
  }
  const m = profile.methodRe.exec(methodPart);
  if (!m || reservedMethodNames.has(m[1]!)) return undefined;
  const preceding = collectPrecedingAttributes(lines, i);
  const rawSig = preceding.length > 0 ? `${preceding.join(" ")} ${trimmed}` : trimmed;
  const end = m[2] === ";" || m[2] === "=>" ? i + extra + 1 : findBraceBlockEnd(lines, i);
  return makeSymbol([m[1]!, "method", /^public\b/u.test(methodPart), i + 1, end, rawSig, container]);
}

function matchTopBrace(
  lines: readonly string[],
  i: number,
  trimmed: string,
  profile: BraceProfile,
): RepoMapSymbolOutlineV1 | undefined {
  const matchAttr = attributePrefix.exec(trimmed);
  const classPart = matchAttr ? trimmed.slice(matchAttr[0].length) : trimmed;
  const cMatch = profile.containerRe.exec(classPart);
  if (cMatch) {
    const exp = cMatch[1] === "namespace" ? false : /^(?:export\b|public\b)/u.test(classPart);
    const preceding = collectPrecedingAttributes(lines, i);
    const rawSig = preceding.length > 0 ? `${preceding.join(" ")} ${trimmed}` : trimmed;
    return makeSymbol([cMatch[2]!, cMatch[1] as ContainerKind, exp, i + 1, findBraceBlockEnd(lines, i), rawSig]);
  }
  const exp = /^(?:export\b|public\b)/u.test(trimmed);
  const fnMatch = topFnRe.exec(trimmed);
  if (fnMatch) return makeSymbol([fnMatch[1]!, "function", exp, i + 1, findBraceBlockEnd(lines, i), trimmed]);
  const typeMatch = /^(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\b/u.exec(trimmed);
  if (typeMatch) return makeSymbol([typeMatch[1]!, "type", exp, i + 1, findStmtEnd(lines, i), trimmed]);
  const varMatch = /^(?:export\s+)?(const|let|var)\s+([A-Za-z_$][\w$]*)\b/u.exec(trimmed);
  if (varMatch) {
    const kind = varMatch[1] === "const" ? "const" : "variable";
    return makeSymbol([varMatch[2]!, kind, exp, i + 1, findStmtEnd(lines, i), trimmed]);
  }
  return undefined;
}

function findStmtEnd(lines: readonly string[], start: number): number {
  if (stripComments(lines[start] ?? "").includes("{")) return findBraceBlockEnd(lines, start);
  for (let i = start; i < Math.min(lines.length, start + 25); i += 1) {
    if (stripComments(lines[i] ?? "").endsWith(";")) return i + 1;
  }
  return start + 1;
}
