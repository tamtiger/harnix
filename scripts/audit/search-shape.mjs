// The shape of a text search, so the audit can tell a search that `harnix repo-map --refs` answers (one identifier)
// from one it does not (free text, a path pattern). Only the closed shape name leaves; the pattern never does.

/** One identifier of at least three characters, the same rule as `src/commands/pretool-hint.ts` (not imported: the audit stays outside `src`). */
const SYMBOL = /^[A-Za-z_][A-Za-z0-9_]{2,79}$/u;
const TOKEN = /"[^"]*"|'[^']*'|\S+/gu;

/** A recursive text search typed in a shell: `grep -r`, `rg`, `git grep` or `Select-String`. */
export const SEARCH =
  /(?:^|[\s;|&(])(?:grep\s+(?:-[A-Za-z]*[rR][A-Za-z]*|--recursive)|rg|Select-String|git\s+grep)(?:\s|$)/u;

export const SHAPES = ["symbol", "multiSymbol", "path", "text"];

/** `symbol`, `multiSymbol` (identifiers joined by `|`), `path` (a glob or a path with no spaces) or `text`. */
export function shapeOfPattern(pattern) {
  if (typeof pattern !== "string") return "text";
  const text = pattern.trim();
  if (SYMBOL.test(text)) return "symbol";
  const parts = text.split(/\\?\|/u);
  if (parts.length > 1 && parts.every((part) => SYMBOL.test(part))) return "multiSymbol";
  if (!/\s/u.test(text) && (text.includes("/") || text.startsWith("*"))) return "path";
  return "text";
}

const unquote = (token) => token.replace(/^(["'])(.*)\1$/u, "$2");

/** The shape of the pattern of a shell search command, or undefined when the command is not a search. */
export function shapeOfCommand(command) {
  if (typeof command !== "string" || command.length > 4096 || !SEARCH.test(command)) return undefined;
  const tokens = command.match(TOKEN) ?? [];
  const start = tokens.findIndex((token) => /^(?:grep|rg|select-string|sls)$/iu.test(token));
  if (start < 0) return undefined;
  const pattern = patternOf(tokens.slice(start + 1));
  return pattern === undefined ? undefined : shapeOfPattern(unquote(pattern));
}

/** Flags of `rg`/`grep` that take the next token as their value, so that token is not the pattern. */
const VALUE_FLAGS = new Set([
  "-g",
  "--glob",
  "-t",
  "--type",
  "-T",
  "--type-not",
  "-A",
  "-B",
  "-C",
  "-m",
  "--max-count",
  "--include",
  "--exclude",
  "--exclude-dir",
  "-d",
  "-D",
  "--context",
  "--after-context",
  "--before-context",
  "-j",
  "--threads",
]);
const PATTERN_FLAGS = new Set(["-e", "--regexp"]);

/** The pattern token: after `-Pattern`/`-e`, else the first token that is neither a flag nor a flag's value. */
function patternOf(rest) {
  const named = rest.findIndex((token) => /^-pattern$/iu.test(token) || PATTERN_FLAGS.has(token));
  if (named >= 0) return rest[named + 1];
  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (/^-pattern$/iu.test(token) || PATTERN_FLAGS.has(token)) return rest[index + 1];
    if (VALUE_FLAGS.has(token)) index += 1;
    else if (!token.startsWith("-")) return token;
  }
  return undefined;
}
