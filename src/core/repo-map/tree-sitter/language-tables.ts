import type { ContainerKind, RepoMapSymbolKind } from "src/core/repo-map/types.js";

/**
 * Pure data describing how one tree-sitter grammar maps onto Harnix symbols. Adding a language is one record
 * here plus its grammar file; the tree walker has no per-language branch.
 */
export interface LanguageTable {
  /** Grammar file name inside the grammar directory. */
  readonly grammar: string;
  /** Extensions (lower case, no dot) parsed with this grammar. */
  readonly extensions: readonly string[];
  /** Declaration nodes listed as symbols that may own members (types, modules). */
  readonly symbolScopes: Readonly<Record<string, ContainerKind>>;
  /** Scope kinds whose name is a container for the callables inside them. */
  readonly memberOwners: readonly ContainerKind[];
  /** Nodes that own members without being listed (a Rust impl block); the name comes from `nameField`. */
  readonly hiddenScopes: Readonly<Record<string, string>>;
  /** Callable declarations: a method inside an owner, a function outside one. */
  readonly callables: readonly string[];
  /** Other declarations listed as one symbol with a fixed kind, never descended into. */
  readonly simpleSymbols: Readonly<Record<string, RepoMapSymbolKind>>;
  /** Container nodes the walk passes through to reach declarations. */
  readonly wrappers: readonly string[];
  /** Child node type that marks a declaration exported, and the text it must carry (any text when absent). */
  readonly exportNode: { readonly type: string; readonly text?: string };
}

const OWNERS: readonly ContainerKind[] = ["class", "interface", "struct", "record"];

export const csharpTable: LanguageTable = {
  grammar: "tree-sitter-c-sharp.wasm",
  extensions: ["cs"],
  symbolScopes: {
    class_declaration: "class",
    interface_declaration: "interface",
    struct_declaration: "struct",
    record_declaration: "record",
    record_struct_declaration: "record",
    enum_declaration: "enum",
    namespace_declaration: "namespace",
    file_scoped_namespace_declaration: "namespace",
  },
  memberOwners: OWNERS,
  hiddenScopes: {},
  callables: ["method_declaration", "constructor_declaration"],
  simpleSymbols: {},
  // Conditional compilation wraps members, types and namespaces; each branch is read as if it were compiled in.
  wrappers: ["declaration_list", "preproc_if", "preproc_elif", "preproc_else"],
  exportNode: { type: "modifier", text: "public" },
};

export const rustTable: LanguageTable = {
  grammar: "tree-sitter-rust.wasm",
  extensions: ["rs"],
  symbolScopes: {
    struct_item: "struct",
    union_item: "struct",
    enum_item: "enum",
    trait_item: "interface",
    mod_item: "namespace",
  },
  memberOwners: OWNERS,
  hiddenScopes: { impl_item: "type" },
  callables: ["function_item", "function_signature_item"],
  simpleSymbols: { type_item: "type", const_item: "const", static_item: "const" },
  wrappers: ["declaration_list"],
  exportNode: { type: "visibility_modifier" },
};

export const languageTables: readonly LanguageTable[] = [csharpTable, rustTable];

export function tableForExtension(extension: string): LanguageTable | undefined {
  return languageTables.find((table) => table.extensions.includes(extension));
}
