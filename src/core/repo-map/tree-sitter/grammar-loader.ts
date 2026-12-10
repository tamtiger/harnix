import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type * as TreeSitter from "web-tree-sitter";

import { languageTables, tableForExtension, type LanguageTable } from "./language-tables.js";
import { hasLoadedParser, registerParser } from "./parser-registry.js";

type ParserModule = typeof TreeSitter;

/** Everything the loader touches outside this module, so tests control it. */
export interface GrammarDeps {
  /** Directory holding the grammar files; defaults to `grammars` next to the built bundle. */
  readonly grammarDir?: string;
  /** Loads `web-tree-sitter`; the default is a dynamic import so unprepared commands never load it. */
  readonly importParser?: () => Promise<ParserModule>;
  readonly readGrammar?: (path: string) => Promise<Uint8Array>;
}

let initializing: Promise<ParserModule | undefined> | undefined;
const failed = new Set<string>();

function defaultGrammarDir(): string {
  return fileURLToPath(new URL("./grammars/", import.meta.url));
}

async function initParser(deps: GrammarDeps): Promise<ParserModule | undefined> {
  try {
    const module = await (deps.importParser ?? (() => import("web-tree-sitter")))();
    await module.Parser.init();
    return module;
  } catch {
    return undefined;
  }
}

async function loadTable(table: LanguageTable, module: ParserModule, deps: GrammarDeps): Promise<void> {
  if (table.extensions.every(hasLoadedParser) || failed.has(table.grammar)) return;
  try {
    const bytes = await (deps.readGrammar ?? readFile)(join(deps.grammarDir ?? defaultGrammarDir(), table.grammar));
    const language = await module.Language.load(bytes);
    const parser = new module.Parser();
    parser.setLanguage(language);
    registerParser(table.extensions, { parser, table });
  } catch {
    failed.add(table.grammar);
  }
}

/**
 * Loads the grammars for the given extensions (all supported ones when none are given) so the synchronous
 * symbol extractor can use them. It never throws: a missing or broken grammar leaves that language on the
 * regex extractor. Call it once at a repo-map command entry point, never from a hook.
 */
export async function prepareSymbolExtraction(extensions?: readonly string[], deps: GrammarDeps = {}): Promise<void> {
  const tables =
    extensions === undefined
      ? languageTables
      : [...new Set(extensions.map((extension) => tableForExtension(extension.toLowerCase())))].filter(
          (table): table is LanguageTable => table !== undefined,
        );
  if (tables.length === 0) return;
  initializing ??= initParser(deps);
  const module = await initializing;
  if (module === undefined) {
    initializing = undefined;
    return;
  }
  await Promise.all(tables.map((table) => loadTable(table, module, deps)));
}

/**
 * Prepares the grammars one repo-map action reads symbols with: the target's own for a path (`--outline`, `--tests`,
 * `--impact`), every one for a type name (which may hold dots) or a symbol search, none for an action that never
 * reads symbols.
 */
export async function prepareSymbolsForAction(
  options: {
    readonly outline?: string | undefined;
    readonly tests?: string | undefined;
    readonly impact?: string | undefined;
    readonly refs?: string | undefined;
    readonly query?: string | undefined;
  },
  deps: GrammarDeps = {},
): Promise<void> {
  const target = options.outline ?? options.tests ?? options.impact;
  if (target === undefined && options.refs === undefined && options.query === undefined) return;
  // A name has no path separator; a dot inside it (`Billing.Service`) is not an extension.
  const isPath = target !== undefined && /[\\/]/u.test(target);
  const extension = target === undefined ? "" : extname(target.replaceAll("\\", "/")).slice(1);
  const known = tableForExtension(extension.toLowerCase()) !== undefined;
  if (isPath || (target !== undefined && options.outline === undefined)) {
    await prepareSymbolExtraction(extension === "" ? undefined : [extension], deps);
  } else {
    await prepareSymbolExtraction(known ? [extension] : undefined, deps);
  }
}

/** Forgets the initialization result and failures; used by tests. */
export function resetGrammarLoader(): void {
  initializing = undefined;
  failed.clear();
}
