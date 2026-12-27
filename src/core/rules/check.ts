import { posix } from "node:path";

import { extensionOf, importLanguage, readImports, type ImportReference } from "src/core/rules/imports.js";
import type { ProjectRule } from "src/core/rules/schema.js";
import { compareCodeUnits } from "src/utils/order.js";
import { matchesSafeGlob } from "src/utils/safe-glob.js";

export const MAX_RULE_FILES = 20_000;
export const MAX_VIOLATIONS = 100;

export interface RuleViolation {
  rule: string;
  file: string;
  line: number;
  /** The import or the text that is not allowed. */
  found: string;
  reason: string;
}

export interface RulesReport {
  checkedFiles: number;
  violationCount: number;
  violations: RuleViolation[];
  /** Files a rule covers that could not be read whole, with the reason. */
  unread: { file: string; reason: string }[];
  /** Extensions of source files `forbidImport` cannot read yet. */
  unsupported: string[];
  /** Rules whose `files` match nothing in the project: most often a typo, and then they check nothing. */
  unmatchedRules: string[];
  /** More files than one run checks. */
  overLimit: boolean;
}

/** The text of a file, `binary` for one that holds none, or why it was not read. */
export type RuleFileReader = (path: string) => { text: string } | "binary" | { unread: string };

export interface RulesInput {
  rules: readonly ProjectRule[];
  /** Every file of the project, repository-relative: imports are resolved against it. */
  files: readonly string[];
  /** The files to check; all of them when absent. */
  only?: readonly string[];
  read: RuleFileReader;
}

/** The part before the first wildcard rejects most paths without running the matcher. */
function matchesGlob(path: string, pattern: string): boolean {
  const star = pattern.indexOf("*");
  if (star < 0) return path === pattern;
  return path.startsWith(pattern.slice(0, star)) && matchesSafeGlob(path, pattern);
}

const covers = (rule: ProjectRule, path: string): boolean =>
  rule.files.some((pattern) => matchesGlob(path, pattern)) &&
  !rule.except.some((pattern) => matchesGlob(path, pattern));

/** A plain name also covers what is below it: `a` covers `a/b` and `a.b`, never `ab`. */
function forbids(pattern: string, name: string): boolean {
  if (pattern.includes("*")) return matchesGlob(name, pattern);
  return name === pattern || name.startsWith(`${pattern}/`) || name.startsWith(`${pattern}.`);
}

const TYPESCRIPT_OF: Readonly<Record<string, readonly string[]>> = {
  ".js": [".ts", ".tsx"],
  ".jsx": [".tsx"],
  ".mjs": [".mts"],
  ".cjs": [".cts"],
};
const ENDINGS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mts",
  ".cts",
  ".mjs",
  ".cjs",
  ".d.ts",
  ".vue",
  ".svelte",
  ".py",
  ".pyi",
];
const INDEXES = ["/index.ts", "/index.tsx", "/index.js", "/index.jsx", "/index.mjs", "/__init__.py"];

/** The project file an import path names, following the endings its language leaves out. */
function resolveFile(path: string, known: ReadonlySet<string>): string | undefined {
  if (known.has(path)) return path;
  const extension = posix.extname(path);
  const stem = path.slice(0, path.length - extension.length);
  return [
    ...(TYPESCRIPT_OF[extension] ?? []).map((ending) => stem + ending),
    ...ENDINGS.map((ending) => path + ending),
    ...INDEXES.map((ending) => path + ending),
  ].find((candidate) => known.has(candidate));
}

/** Every name one import goes by: as written, as a path of the repository, and the file it stands for. */
function namesOf(reference: ImportReference, file: string, known: ReadonlySet<string>): string[] {
  const written = [
    ...reference.names,
    ...reference.paths.map((path) => posix.normalize(posix.join(posix.dirname(file), path))),
  ];
  const resolved = written.filter((name) => name.includes("/")).map((name) => resolveFile(name, known));
  return [...new Set([...written, ...resolved.filter((name) => name !== undefined)])];
}

const plainPattern = (pattern: string): string => pattern.replaceAll("\\", "/").replace(/^\.\//u, "");

class Checker {
  readonly violations: RuleViolation[] = [];
  readonly unread = new Map<string, string>();
  readonly unsupported = new Set<string>();
  private readonly known: ReadonlySet<string>;

  constructor(private readonly input: RulesInput) {
    this.known = new Set(input.files);
  }

  check(file: string, rules: readonly ProjectRule[]): void {
    const texts = rules.filter((rule) => rule.forbidText !== undefined);
    const imports = rules.filter((rule) => rule.forbidImport !== undefined);
    const extension = extensionOf(file);
    const known = importLanguage(file);
    if (imports.length > 0 && known === "unsupported") this.unsupported.add(`.${extension}`);
    // Only its first line tells whether a file without an extension is a script.
    if (texts.length === 0 && (known === "unsupported" || (known === "none" && extension !== ""))) return;
    const content = this.input.read(file);
    if (content === "binary") {
      // A picture holds no import and no text; a source file with a NUL byte was simply not read.
      if (known !== "none") this.unread.set(file, "binary");
      return;
    }
    if ("unread" in content) {
      this.unread.set(file, content.unread);
      return;
    }
    if (texts.length > 0) this.checkTexts(file, content.text, texts);
    if (imports.length === 0) return;
    const readable = importLanguage(file, content.text.slice(0, 200).split("\n")[0]);
    if (readable === "unsupported" && extension === "") this.unsupported.add("#!");
    if (readable === "unsupported" || readable === "none") return;
    const { imports: found, complete } = readImports(content.text, readable);
    if (!complete) this.unread.set(file, "unfinished-string-or-comment");
    for (const reference of found) this.checkImport(file, reference, imports);
  }

  private checkTexts(file: string, text: string, rules: readonly ProjectRule[]): void {
    text.split(/\r\n|\n|\r/u).forEach((line, index) => {
      for (const rule of rules) {
        const found = rule.forbidText!.find((forbidden) => line.includes(forbidden));
        if (found !== undefined) this.add(rule, file, index + 1, found);
      }
    });
  }

  private checkImport(file: string, reference: ImportReference, rules: readonly ProjectRule[]): void {
    const names = namesOf(reference, file, this.known);
    for (const rule of rules)
      if (rule.forbidImport!.some((pattern) => names.some((name) => forbids(plainPattern(pattern), name))))
        this.add(rule, file, reference.line, reference.shown);
  }

  private add(rule: ProjectRule, file: string, line: number, found: string): void {
    this.violations.push({ rule: rule.id, file, line, found, reason: rule.reason });
  }
}

/** Checks the files against the rules; the order of the result depends on the paths only. */
export function checkRules(input: RulesInput): RulesReport {
  const files = [...new Set(input.only ?? input.files)].sort(compareCodeUnits);
  const matched = new Set<string>();
  const checker = new Checker(input);
  let checkedFiles = 0;
  let overLimit = false;
  for (const file of files) {
    const rules = input.rules.filter((rule) => covers(rule, file));
    if (rules.length === 0) continue;
    if (checkedFiles >= MAX_RULE_FILES) {
      overLimit = true;
      break;
    }
    checkedFiles += 1;
    for (const rule of rules) matched.add(rule.id);
    checker.check(file, rules);
  }
  return {
    checkedFiles,
    violationCount: checker.violations.length,
    violations: checker.violations.slice(0, MAX_VIOLATIONS),
    unread: [...checker.unread].map(([file, reason]) => ({ file, reason })),
    unsupported: [...checker.unsupported].sort(compareCodeUnits),
    // A run on chosen files says nothing about the rules that cover other files.
    unmatchedRules:
      input.only === undefined && !overLimit
        ? input.rules.filter((rule) => !matched.has(rule.id)).map((rule) => rule.id)
        : [],
    overLimit,
  };
}
