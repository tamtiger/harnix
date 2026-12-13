import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { isFilesystemSpecifier, moduleSpecifiers } from "test/support/import-scan.js";

const srcRoot = resolve(process.cwd(), "src");

function walk(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith(".ts") ? [path] : [];
  });
}

const rel = (file: string): string => relative(srcRoot, file).replaceAll("\\", "/");
const sourceFiles = walk(srcRoot);

interface ImportEdge {
  from: string;
  specifier: string;
  /** Top-level layer of a relative import (`core`, `utils`, ...), or the bare package name. */
  target: string;
}

function importEdges(): ImportEdge[] {
  const edges: ImportEdge[] = [];
  for (const file of sourceFiles) {
    const source = readFileSync(file, "utf8");
    for (const specifier of moduleSpecifiers(source)) {
      const target = specifier.startsWith("src/")
        ? (specifier.split("/")[1] ?? "").replace(/\.js$/u, "")
        : specifier.startsWith(".")
          ? (
              relative(srcRoot, resolve(dirname(file), specifier))
                .replaceAll("\\", "/")
                .split("/")[0] ?? ""
            ).replace(/\.js$/u, "")
          : specifier;
      edges.push({ from: rel(file), specifier, target });
    }
  }
  return edges;
}

const edges = importEdges();
const layer = (path: string): string => path.split("/")[0]!.replace(/\.ts$/u, "");

// Lines of code: blank lines and comment-only lines (line and block comments) do not count.
function codeLines(file: string): number {
  let inBlock = false;
  let count = 0;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/u)) {
    const line = raw.trim();
    if (inBlock) {
      if (line.includes("*/")) inBlock = false;
      continue;
    }
    if (line.length === 0 || line.startsWith("//")) continue;
    if (line.startsWith("/*")) {
      if (!line.includes("*/")) inBlock = true;
      continue;
    }
    count += 1;
  }
  return count;
}

describe("architecture", () => {
  it("keeps core free of commands, templates, skills and terminal UI packages", () => {
    const forbidden = new Set(["commands", "templates", "skills", "configurators", "commander", "inquirer"]);
    const offenders = edges.filter(
      (edge) => layer(edge.from) === "core" && (forbidden.has(edge.target) || edge.target.startsWith("@inquirer")),
    );

    expect(offenders.map((edge) => `${edge.from} -> ${edge.specifier}`)).toEqual([]);
  });

  it("keeps utils independent of core, commands, catalog, guides, templates and configurators", () => {
    const forbidden = new Set(["core", "commands", "catalog", "guides", "templates", "configurators"]);
    const offenders = edges.filter((edge) => layer(edge.from) === "utils" && forbidden.has(edge.target));

    expect(offenders.map((edge) => `${edge.from} -> ${edge.specifier}`)).toEqual([]);
  });

  it("keeps the PreToolUse hook free of process, socket and network imports", () => {
    const hookFiles = new Set(["commands/pretool-hint.ts", "commands/pretool-guard.ts"]);
    const forbidden = /^(?:node:)?(?:child_process|net|http|https|dgram|tls)$/u;
    const offenders = edges
      .filter((edge) => hookFiles.has(edge.from) && forbidden.test(edge.specifier))
      .map((edge) => `${edge.from} -> ${edge.specifier}`);
    const calls = [...hookFiles].filter((file) => /\bfetch\s*\(/u.test(readFileSync(join(srcRoot, file), "utf8")));

    expect(offenders).toEqual([]);
    expect(calls).toEqual([]);
    expect(sourceFiles.map(rel)).toEqual(expect.arrayContaining([...hookFiles]));
  });

  it("keeps direct filesystem access out of commands", () => {
    const offenders = edges
      .filter((edge) => layer(edge.from) === "commands" && isFilesystemSpecifier(edge.specifier))
      .map((edge) => edge.from);

    expect([...new Set(offenders)]).toEqual([]);
  });

  it("reaches web-tree-sitter only from its repo-map folder and its loader only from the repo-map command and the cache refresh", () => {
    const outside = edges
      .filter((edge) => edge.specifier === "web-tree-sitter" && !edge.from.startsWith("core/repo-map/tree-sitter/"))
      .map((edge) => edge.from);
    const loaderUsers = edges
      .filter((edge) => /(?:^|\/)tree-sitter\/grammar-loader\.js$|^\.\/grammar-loader\.js$/u.test(edge.specifier))
      .map((edge) => edge.from);

    expect(outside).toEqual([]);
    // The hook and every other command never import the loader, so they never load WASM; the cache refresh loads the
    // Rust grammar itself and the hook never refreshes.
    expect([...new Set(loaderUsers)].sort()).toEqual(["commands/repo-map-internal.ts", "core/repo-map/service.ts"]);
  });

  it("defines each canonical JSON helper exactly once", () => {
    const definitions = (name: string): string[] =>
      sourceFiles
        .filter((file) => new RegExp(`export function ${name}\\(`, "u").test(readFileSync(file, "utf8")))
        .map(rel);

    expect(definitions("canonicalJson")).toEqual(["core/global/managed-json.ts"]);
    expect(definitions("canonicalizeJson")).toEqual(["core/tasks/workflow-helpers.ts"]);
  });

  it("keeps stack detection in core rather than utils", () => {
    expect(existsSync(join(srcRoot, "utils", "detection.ts"))).toBe(false);
    expect(existsSync(join(srcRoot, "utils", "stack.ts"))).toBe(false);
    expect(existsSync(join(srcRoot, "core", "stack", "detection.ts"))).toBe(true);
    expect(existsSync(join(srcRoot, "core", "stack", "stack.ts"))).toBe(true);
  });

  it("splits workflow and task modules into files of at most 300 lines of code", () => {
    const limited = sourceFiles.filter((file) => /^core\/(?:workflow|tasks)\//u.test(rel(file)));
    const oversized = limited.filter((file) => codeLines(file) > 300).map((file) => `${rel(file)}: ${codeLines(file)}`);

    expect(limited.length).toBeGreaterThan(0);
    expect(oversized).toEqual([]);
    expect(existsSync(join(srcRoot, "core", "workflow"))).toBe(true);
    expect(existsSync(join(srcRoot, "core", "workflow.ts"))).toBe(false);
  });

  it("builds task and epic paths only in the location resolvers", () => {
    const resolvers = new Set(["core/tasks/task-location.ts", "core/epics/epic-location.ts"]);
    const offenders = sourceFiles
      .filter((file) => !resolvers.has(rel(file)) && !rel(file).startsWith("templates/"))
      .filter((file) => /(?:tasks|epics)\/\$\{/u.test(readFileSync(file, "utf8")))
      .map(rel);

    expect(offenders).toEqual([]);
    for (const resolver of resolvers) expect(existsSync(join(srcRoot, resolver))).toBe(true);
  });

  it("detects every import form in violating fixtures", () => {
    const fixture = [
      'import { a } from "src/core/a.js";',
      "import type { B } from 'src/commands/b.js';",
      'import "./side-effect.js";',
      'export * from "./reexport.js";',
      'const lazy = await import("src/configurators/lazy.js");',
      'const legacy = require("fs");',
      'import { readFile } from "fs/promises";',
      '// import "./commented-out.js";',
      '/* import("./block-commented.js") */',
    ].join("\n");
    expect(moduleSpecifiers(fixture)).toEqual([
      "src/core/a.js",
      "src/commands/b.js",
      "./reexport.js",
      "fs/promises",
      "./side-effect.js",
      "src/configurators/lazy.js",
      "fs",
    ]);
    expect(["fs", "fs/promises", "node:fs", "node:fs/promises"].every(isFilesystemSpecifier)).toBe(true);
    expect(["node:path", "fsevents", "src/utils/fs-access.js"].some(isFilesystemSpecifier)).toBe(false);
  });

  it("leaves the workflow command as a thin adapter that only re-exports core", () => {
    const file = join(srcRoot, "commands", "internal-workflow.ts");
    const source = readFileSync(file, "utf8");

    expect(source.split(/\r?\n/u).length).toBeLessThanOrEqual(40);
    expect(source).not.toMatch(/\bfunction\b/u);
    expect(source).not.toMatch(/node:fs/u);
  });
});
