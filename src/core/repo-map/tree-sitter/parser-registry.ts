import type { Parser } from "web-tree-sitter";

import type { LanguageTable } from "./language-tables.js";

export interface LoadedParser {
  readonly parser: Parser;
  readonly table: LanguageTable;
}

const loaded = new Map<string, LoadedParser>();

/** Synchronous lookup: the parser for an extension once the loader has prepared it, otherwise nothing. */
export function getLoadedParser(extension: string): LoadedParser | undefined {
  return loaded.get(extension);
}

export function registerParser(extensions: readonly string[], entry: LoadedParser): void {
  for (const extension of extensions) loaded.set(extension, entry);
}

export function hasLoadedParser(extension: string): boolean {
  return loaded.has(extension);
}

/** Drops every parser; used by tests to return to the regex-only state. */
export function resetLoadedParsers(): void {
  for (const entry of new Set(loaded.values())) entry.parser.delete();
  loaded.clear();
}
