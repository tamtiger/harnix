import { defineConfig } from "tsdown";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";

const packageVersion = (
  JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string }
).version;

/** The commit being built, or nothing when Git is unavailable (a source archive); never fails the build. */
function sourceCommit(): string | undefined {
  try {
    const commit = execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return /^[a-f0-9]{40}$/u.test(commit) ? commit : undefined;
  } catch {
    return undefined;
  }
}

/** Grammar files the repo-map symbol extractor loads at run time; the list is checked against the language tables. */
const grammarFiles = ["tree-sitter-c-sharp.wasm", "tree-sitter-rust.wasm"];

/** Copies the grammars next to the bundle (dist/grammars); a missing grammar package fails the build loudly. */
function copyGrammars(): void {
  const from = new URL("./node_modules/@vscode/tree-sitter-wasm/wasm/", import.meta.url);
  const to = new URL("./dist/grammars/", import.meta.url);
  mkdirSync(to, { recursive: true });
  for (const file of grammarFiles) copyFileSync(new URL(file, from), new URL(file, to));
}

/** Copies the packaged script tools (src/tools-scripts/*.mjs) to dist/tools, where `harnix tool` runs them with this Node. */
function copyToolScripts(): void {
  const from = new URL("./src/tools-scripts/", import.meta.url);
  const to = new URL("./dist/tools/", import.meta.url);
  mkdirSync(to, { recursive: true });
  if (!existsSync(from)) return;
  for (const file of readdirSync(from).filter((name) => name.endsWith(".mjs")))
    copyFileSync(new URL(file, from), new URL(file, to));
}

export default defineConfig({
  entry: ["src/index.ts", "src/cli.ts"],
  format: ["esm"],
  target: "node22",
  clean: true,
  dts: { sourcemap: false },
  sourcemap: true,
  // `.js` and `.d.ts` as the `bin` and `exports` of package.json name them, not `.mjs`.
  fixedExtension: false,
  loader: { ".md": "text" },
  onSuccess: () => {
    copyGrammars();
    copyToolScripts();
    return Promise.resolve();
  },
  define: {
    __HARNIX_VERSION__: JSON.stringify(packageVersion),
    __HARNIX_SOURCE_COMMIT__: JSON.stringify(sourceCommit() ?? ""),
  },
});
