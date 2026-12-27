import { maskSource, type Language } from "src/core/rules/mask.js";

export interface ImportReference {
  line: number;
  /** As written in the file. */
  shown: string;
  /** Module or namespace names to compare with a rule; the parts of a namespace also joined by `/`. */
  names: string[];
  /** Paths relative to the directory of the file. */
  paths: string[];
}

export interface FileImports {
  imports: ImportReference[];
  /** False when a string or a comment never ends, so part of the file was not read as code. */
  complete: boolean;
}

const LANGUAGES: Readonly<Record<string, Language>> = {
  ...Object.fromEntries(["mjs", "cjs", "ts", "mts", "cts"].map((name) => [name, "javascript"])),
  js: "jsx",
  jsx: "jsx",
  tsx: "jsx",
  vue: "component",
  svelte: "component",
  cs: "csharp",
  py: "python",
  pyi: "python",
  php: "php",
  phtml: "php",
};

/** Languages with imports this module does not read; a file that is not source code (JSON, CSS, a picture) is not here. */
const UNREAD_LANGUAGES = new Set(
  "astro c cc clj cljs coffee cpp cshtml cxx d dart ejs elm erl ex exs f90 fs fsx go groovy h hpp hs hx ipynb java jl kt kts lua m mdx ml mm nim pas pl pm ps1 r razor rb rs sc scala sh sol sql swift v vb zig".split(
    " ",
  ),
);

export const extensionOf = (path: string): string => /\.([^./]+)$/u.exec(path)?.[1]?.toLowerCase() ?? "";

/**
 * The reader for a file, `unsupported` for source code without one, `none` for a file that imports nothing. A script
 * without an extension says what it is in its first line.
 */
export function importLanguage(path: string, firstLine = ""): Language | "unsupported" | "none" {
  const extension = extensionOf(path);
  if (extension === "" && firstLine.startsWith("#!")) {
    if (/\b(?:node|bun|deno|tsx)\b/u.test(firstLine)) return "javascript";
    if (/\bpython/u.test(firstLine)) return "python";
    return /\bphp/u.test(firstLine) ? "php" : "unsupported";
  }
  return LANGUAGES[extension] ?? (UNREAD_LANGUAGES.has(extension) ? "unsupported" : "none");
}

interface Found {
  at: number;
  shown: string;
  names?: string[];
  paths?: string[];
}

/** The text of the string whose opening quote ends the match, read from the original source. */
function literalAfter(text: string, code: string, match: RegExpMatchArray): { at: number; value: string } | undefined {
  const at = match.index! + match[0].length;
  const end = code.indexOf(code[at - 1]!, at);
  return end < 0 ? undefined : { at, value: text.slice(at, end) };
}

const JAVASCRIPT = [
  /\bfrom\s{0,1000}(?:["'])/gu,
  /(?<![.\w$])import\s{0,1000}(?:["'])/gu,
  /(?<![.\w$])import\s{0,1000}\(\s{0,1000}(?:["'`])/gu,
  /(?<![.\w$])require(?:\.resolve)?\s{0,1000}\(\s{0,1000}(?:["'`])/gu,
];

function javascriptImports(text: string, code: string): Found[] {
  return JAVASCRIPT.flatMap((pattern) =>
    [...code.matchAll(pattern)].flatMap((match): Found[] => {
      const literal = literalAfter(text, code, match);
      // A template with an expression has no name to compare.
      if (literal === undefined || literal.value === "" || literal.value.includes("${")) return [];
      const shown = literal.value;
      return [
        { at: literal.at, shown, ...(/^\.{1,2}(?:\/|$)/u.test(shown) ? { paths: [shown] } : { names: [shown] }) },
      ];
    }),
  );
}

const CSHARP =
  /(?<=^|[;{}\]])[ \t]*(?:global\s{1,200})?using\s{1,200}(?:(?:static|unsafe)\s{1,200}){0,2}(?:@?\w{1,500}\s{0,200}=\s{0,200})?(?:global::)?(@?[A-Za-z_][\w.@]*)[^;=(){}]{0,500};/gmu;

function csharpImports(_text: string, code: string): Found[] {
  return [...code.matchAll(CSHARP)].flatMap((match): Found[] => {
    const name = match[1]!;
    const at = match.index + match[0].lastIndexOf(name);
    const tail = match[0].slice(match[0].lastIndexOf(name) + name.length, -1).trim();
    // `using Stream file;` declares a variable; `using List = X<int>;` is an import with a type argument.
    if (tail !== "" && !/^[<[?]/u.test(tail)) return [];
    const plain = name.replaceAll("@", "");
    return [{ at, shown: plain, names: [plain] }];
  });
}

/** Text of a statement up to its end: a line, or the closing parenthesis; a backslash continues the line. */
function pythonStatement(code: string, from: number): string {
  let depth = 0;
  for (let index = from; index < code.length; index += 1) {
    const character = code[index];
    if (character === "(") depth += 1;
    else if (character === ")") depth -= 1;
    else if (character === "\\") index += code[index + 1] === "\r" ? 2 : 1;
    else if (depth <= 0 && (character === "\n" || character === ";")) return code.slice(from, index);
  }
  return code.slice(from);
}

const importedNames = (text: string): string[] =>
  text
    .replace(/[()\\]/gu, " ")
    .split(",")
    .map((part) => part.trim().split(/\s/u)[0]!)
    .filter((name) => name !== "");

const dotted = (name: string): string[] => (name.includes(".") ? [name, name.replaceAll(".", "/")] : [name]);

function pythonFrom(at: number, origin: string, members: readonly string[]): Found {
  const level = /^\.*/u.exec(origin)![0].length;
  const module = origin.slice(level);
  const named = members.filter((name) => name !== "*");
  if (level === 0)
    return { at, shown: origin, names: [module, ...named.map((name) => `${module}.${name}`)].flatMap(dotted) };
  const base = `${level === 1 ? "." : Array.from({ length: level - 1 }, () => "..").join("/")}/${module.replaceAll(".", "/")}`;
  const folder = base.replace(/\/$/u, "");
  // `from . import x` names the module x; `from .a import x` may name a module or something inside a.
  return {
    at,
    shown: origin,
    paths: [...(module === "" ? [] : [folder]), ...named.map((name) => `${folder}/${name}`)],
  };
}

function pythonImports(text: string, code: string): Found[] {
  const found: Found[] = [];
  for (const match of code.matchAll(/(?<=^|[;:])[ \t]*(import|from)(?=[\s.\\])/gmu)) {
    const at = match.index + match[0].length;
    const statement = pythonStatement(code, at);
    if (match[1] === "import") {
      for (const name of importedNames(statement))
        if (/^[\w.]+$/u.test(name)) found.push({ at, shown: name, names: dotted(name) });
      continue;
    }
    const word = /\bimport\b/u.exec(statement);
    const origin = statement.slice(0, word?.index ?? 0).replace(/[\s\\]+/gu, "");
    if (word !== null && /^\.*[\w.]*$/u.test(origin) && origin !== "")
      found.push(pythonFrom(at, origin, importedNames(statement.slice(word.index + 6))));
  }
  for (const match of code.matchAll(/\b(?:import_module|__import__)\s{0,100}\(\s{0,100}["']/gu)) {
    const literal = literalAfter(text, code, match);
    if (literal !== undefined && /^\w[\w.]*$/u.test(literal.value))
      found.push({ at: literal.at, shown: literal.value, names: dotted(literal.value) });
  }
  return found;
}

const PHP_NAME = String.raw`\\?[A-Za-z_\x80-\uffff][\w\\\x80-\uffff]*`;
const PHP_USE = new RegExp(
  String.raw`(?<=^|[;{}])[ \t]*use\s{1,100}(?:(?:function|const)\s{1,100})?(${PHP_NAME}[^;(){}]{0,2000}(?:\{[^;(){}]{0,5000}\}\s{0,100})?)(?=[;{])`,
  "gmu",
);
const PHP_REQUIRE =
  /\b(?:require|include)(?:_once)?\s{0,100}\(?\s{0,100}((?:__DIR__|dirname\s{0,10}\(\s{0,10}__FILE__\s{0,10}\))\s{0,100}\.\s{0,100})?["']/gu;

function phpUse(at: number, clause: string): Found[] {
  const group = /^([^{]*)\{([^}]*)\}/u.exec(clause);
  const prefix = group === null ? "" : group[1]!.trim();
  return (group === null ? clause : group[2]!)
    .split(",")
    .map(
      (part) =>
        part
          .trim()
          .replace(/^(?:function|const)\s+/u, "")
          .split(/\s/u)[0]!,
    )
    .filter((name) => name !== "")
    .map((name) => `${prefix}${name}`.replace(/^\\/u, ""))
    .map((shown) => ({ at, shown, names: [shown.replaceAll("\\", "/")] }));
}

function phpImports(text: string, code: string): Found[] {
  const uses = [...code.matchAll(PHP_USE)].flatMap((match) =>
    phpUse(match.index + match[0].lastIndexOf(match[1]!), match[1]!),
  );
  const files = [...code.matchAll(PHP_REQUIRE)].flatMap((match): Found[] => {
    const literal = literalAfter(text, code, match);
    if (literal === undefined || literal.value === "" || /[$]/u.test(literal.value)) return [];
    const path = literal.value.replace(/^\/+/u, "");
    return [
      { at: literal.at, shown: literal.value, names: match[1] === undefined ? [path] : [], paths: [`./${path}`] },
    ];
  });
  return [...uses, ...files];
}

/** `<script src="./x.ts">` of a component names a file as an import does. */
function componentImports(text: string, code: string): Found[] {
  const tags = [...text.matchAll(/<script\b[^>]{0,2000}?\ssrc\s{0,10}=\s{0,10}["']([^"'>]{1,1000})["']/giu)].map(
    (match) => {
      const shown = match[1]!;
      const at = match.index + match[0].lastIndexOf(shown);
      return { at, shown, ...(shown.startsWith(".") ? { paths: [shown] } : { names: [shown] }) };
    },
  );
  return [...tags, ...javascriptImports(text, code)];
}

const READERS: Readonly<Record<Language, (text: string, code: string) => Found[]>> = {
  javascript: javascriptImports,
  jsx: javascriptImports,
  component: componentImports,
  csharp: csharpImports,
  python: pythonImports,
  php: phpImports,
};

/** Every import of the file in source order, with the line it stands on; no limit on their number. */
export function readImports(source: string, language: Language): FileImports {
  // A byte order mark would hide an import on the first line; the blank keeps every position.
  const text = source.replace(/^\uFEFF/u, " ");
  const { code, complete } = maskSource(text, language);
  const found = READERS[language](text, code).sort((a, b) => a.at - b.at);
  let line = 1;
  let cursor = 0;
  const imports = found.map(({ at, shown, names = [], paths = [] }) => {
    for (let next = text.indexOf("\n", cursor); next >= 0 && next < at; next = text.indexOf("\n", cursor)) {
      line += 1;
      cursor = next + 1;
    }
    return { line, shown, names, paths };
  });
  return { imports, complete };
}
