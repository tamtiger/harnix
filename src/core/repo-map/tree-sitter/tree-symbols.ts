import type { Node, Parser } from "web-tree-sitter";

import { makeSymbol, secretValue } from "src/core/repo-map/outline-helpers.js";
import type { RepoMapSymbolKind, RepoMapSymbolOutlineV1 } from "src/core/repo-map/types.js";
import type { LanguageTable } from "./language-tables.js";
import { getLoadedParser } from "./parser-registry.js";

const MAX_DEPTH = 64;

interface WalkState {
  readonly lines: readonly string[];
  readonly out: RepoMapSymbolOutlineV1[];
  readonly table: LanguageTable;
}

/**
 * Symbols read with the parser prepared for this extension, or undefined when none is loaded or reading fails,
 * so the caller falls back to the regex extractor.
 */
export function extractWithLoadedParser(content: string, extension: string): RepoMapSymbolOutlineV1[] | undefined {
  const entry = getLoadedParser(extension);
  if (!entry) return undefined;
  try {
    return extractTreeSymbols(entry.parser, entry.table, content);
  } catch {
    return undefined;
  }
}

/** Symbols of one file read from its syntax tree, or undefined when the parser returns no tree or the tree has errors. */
export function extractTreeSymbols(
  parser: Parser,
  table: LanguageTable,
  content: string,
): RepoMapSymbolOutlineV1[] | undefined {
  const tree = parser.parse(content);
  if (!tree) return undefined;
  try {
    // A tree with error nodes can hide members; the regex extractor reads such a file better.
    if (tree.rootNode.hasError) return undefined;
    const state: WalkState = { lines: content.replaceAll("\r\n", "\n").split("\n"), out: [], table };
    walk(tree.rootNode, undefined, state, 0);
    return state.out;
  } finally {
    tree.delete();
  }
}

function walk(node: Node, owner: string | undefined, state: WalkState, depth: number): void {
  if (depth > MAX_DEPTH) return;
  for (const child of node.namedChildren) {
    if (child) visit(child, owner, state, depth);
  }
}

function visit(node: Node, owner: string | undefined, state: WalkState, depth: number): void {
  const { table } = state;
  const scopeKind = table.symbolScopes[node.type];
  if (scopeKind !== undefined) {
    const name = pushSymbol(node, scopeKind, undefined, state);
    if (name === undefined) return;
    if (table.memberOwners.includes(scopeKind)) walk(node, name, state, depth + 1);
    else if (scopeKind === "namespace") walk(node, owner, state, depth + 1);
    return;
  }
  const hiddenField = table.hiddenScopes[node.type];
  if (hiddenField !== undefined) {
    const name = typeName(node.childForFieldName(hiddenField));
    if (name !== undefined) walk(node, name, state, depth + 1);
    return;
  }
  if (table.callables.includes(node.type)) {
    pushSymbol(node, owner === undefined ? "function" : "method", owner, state);
    return;
  }
  const simpleKind = table.simpleSymbols[node.type];
  if (simpleKind !== undefined) {
    pushSymbol(node, simpleKind, undefined, state);
    return;
  }
  if (table.wrappers.includes(node.type)) walk(node, owner, state, depth + 1);
}

/** Adds the symbol and returns its name; nothing is added for a node with no name or a secret-looking line. */
function pushSymbol(
  node: Node,
  kind: RepoMapSymbolKind,
  container: string | undefined,
  state: WalkState,
): string | undefined {
  const nameNode = node.childForFieldName("name");
  if (!nameNode) return undefined;
  const name = nameNode.text;
  const row = nameNode.startPosition.row;
  const signature = (state.lines[row] ?? "").trim();
  if (secretValue.test(signature)) return name;
  const exported = kind !== "namespace" && isExported(node, state.table);
  state.out.push(makeSymbol([name, kind, exported, row + 1, node.endPosition.row + 1, signature, container]));
  return name;
}

function isExported(node: Node, table: LanguageTable): boolean {
  const { type, text } = table.exportNode;
  return node.namedChildren.some((child) => child?.type === type && (text === undefined || child.text === text));
}

/** The type name an impl block owns: `Foo<T>` and `module::Foo` both name `Foo`. */
function typeName(node: Node | null): string | undefined {
  if (!node) return undefined;
  const inner = node.type === "generic_type" ? node.childForFieldName("type") : node;
  const text = inner?.text.split("<")[0]?.split("::").pop()?.trim();
  return text === undefined || text.length === 0 ? undefined : text;
}
