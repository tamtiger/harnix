/** Shell text split into tokens, and the one pipe shape worth a reminder: a test or build run cut by tail, head or grep. */

export const SEPARATORS: ReadonlySet<string> = new Set(["&&", "||", ";", "|"]);

const FILTERS = new Set(["tail", "head", "grep", "select-string", "select-object", "findstr"]);
const RUNNERS = new Set([
  "npm",
  "pnpm",
  "yarn",
  "bun",
  "npx",
  "exec",
  "run",
  "run-script",
  "python",
  "py",
  "-m",
  "uv",
  "poetry",
]);
const TEST_OR_BUILD = /^(?:test|tests|build|lint|typecheck)(?::[\w:-]+)?$/u;
const TOOLS = new Set([
  "vitest",
  "jest",
  "mocha",
  "pytest",
  "tsc",
  "eslint",
  "playwright",
  "gradle",
  "gradlew",
  "./gradlew",
  "mvn",
  "msbuild",
  "ctest",
]);
const SUBCOMMAND_TOOLS = new Set(["dotnet", "cargo", "go", "make", "bun", "deno"]);
const NOT_A_RUN = new Set(["--version", "-v", "--help", "-h", "--listTests", "list"]);

/** True for `pnpm test 2>&1 | tail -20`; false for a filter on anything that is not a test, build or lint run. */
export function isLongOutputPipe(command: unknown): boolean {
  if (typeof command !== "string" || command.length > 4096 || !command.includes("|")) return false;
  const tokens = tokenize(command.replace(/\d*>&\d/gu, " "));
  if (tokens === undefined) return false;
  let segment: string[] = [];
  let afterRun = false;
  for (const token of [...tokens, ";"]) {
    if (!SEPARATORS.has(token)) {
      segment.push(token);
      continue;
    }
    if (afterRun && FILTERS.has((segment[0] ?? "").toLowerCase())) return true;
    afterRun = token === "|" && isTestOrBuild(segment);
    segment = [];
  }
  return false;
}

function isTestOrBuild(segment: readonly string[]): boolean {
  if (segment.some((token) => NOT_A_RUN.has(token))) return false;
  const words = segment.filter((token) => !/^[A-Z_][A-Z0-9_]*=/u.test(token));
  const [first = "", second = ""] = words;
  if (SUBCOMMAND_TOOLS.has(first) && TEST_OR_BUILD.test(second)) return true;
  const own = words.findIndex((token) => !RUNNERS.has(token));
  const word = words[own];
  if (word === undefined) return false;
  return TOOLS.has(word) || (own > 0 && TEST_OR_BUILD.test(word));
}

/** Splits on whitespace and unquoted `&& || ; |`; a quoted separator stays inside its token. An open quote gives up. */
export function tokenize(command: string): string[] | undefined {
  const tokens: string[] = [];
  let current = "";
  let quote: string | undefined;
  const flush = (): void => {
    if (current.length > 0) tokens.push(current);
    current = "";
  };
  for (let index = 0; index < command.length; index += 1) {
    const char = command[index]!;
    if (quote !== undefined) {
      if (char === quote) quote = undefined;
      else current += char;
    } else if (char === "'" || char === '"') quote = char;
    else if (/\s/u.test(char)) flush();
    else if (char === ";" || char === "|" || char === "&") {
      flush();
      const pair = command.slice(index, index + 2);
      if (pair === "&&" || pair === "||") {
        tokens.push(pair);
        index += 1;
      } else tokens.push(char === "&" ? ";" : char);
    } else current += char;
  }
  if (quote !== undefined) return undefined;
  flush();
  return tokens;
}
