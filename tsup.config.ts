import { defineConfig } from "tsup";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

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

export default defineConfig({
  entry: ["src/index.ts", "src/cli.ts"],
  format: ["esm"],
  target: "node18",
  clean: true,
  dts: true,
  sourcemap: true,
  splitting: true,
  loader: { ".md": "text" },
  define: {
    __HARNIX_VERSION__: JSON.stringify(packageVersion),
    __HARNIX_SOURCE_COMMIT__: JSON.stringify(sourceCommit() ?? ""),
  },
});
