// Repeated command shapes across sessions (`--repeats`). A shape keeps at most the first three plain words of a
// command; every flag, path and value becomes `<arg>`, so a private flag or file name never reaches the report.
// The normalizer is a small copy of `commandShape` in src/core/journal/tool-suggestions.ts: this script runs on its own
// and imports nothing from `src`.

const MAX_KEPT_WORDS = 3;
const MIN_SESSIONS = 3;
const MAX_SHAPES = 10;
const SHELL_METACHARACTERS = /[|&;<>`$(){}]/u;
const SEPARATOR = /\s*(?:&&|\|\||\||;|\r?\n)\s*/u;
// PowerShell cmdlets (Get-Content, Select-Object, ...) are inspection and filters, not routines to turn into tools.
const CMDLET = /^[A-Z][A-Za-z]+-[A-Z]/u;
const REDIRECTION = /\s+\d*>>?&?\s*\S+/gu;
const WORD = /^[A-Za-z][A-Za-z0-9:_-]*$/u;
// Commands that are not a routine worth turning into a tool: Harnix itself, navigation and read-only inspection.
const SKIPPED_TOOLS = new Set([
  "harnix",
  "cd",
  "ls",
  "cat",
  "echo",
  "pwd",
  "head",
  "tail",
  "grep",
  "rg",
  "find",
  "sed",
  "dir",
  "type",
  "wc",
  "cut",
  "sort",
  "uniq",
  "awk",
  "tr",
  "xargs",
  "tee",
  "true",
  "false",
  "test",
  "for",
  "while",
  "if",
  "then",
  "else",
  "fi",
  "do",
  "done",
  "const",
  "let",
  "var",
  "function",
  "import",
  "export",
  "return",
  "console",
]);
const LOWERCASE = /^[a-z]/u;
const READ_ONLY_GIT = new Set(["status", "diff", "log", "branch", "show"]);

// A long word that mixes in digits reads like a token or an id, never like a subcommand.
const isPlainWord = (token) => WORD.test(token) && !(token.length >= 8 && /\d/u.test(token));

/** The normalized single command, or undefined for an empty one, one with shell syntax, a skipped tool or no word. */
export function commandShape(command) {
  const text = String(command).replace(REDIRECTION, "").replace(/\s+/gu, " ").trim();
  if (text === "" || SHELL_METACHARACTERS.test(text)) return undefined;
  const tokens = text.split(" ");
  const words = [];
  while (words.length < MAX_KEPT_WORDS && words.length < tokens.length && isPlainWord(tokens[words.length])) {
    words.push(tokens[words.length]);
  }
  // A leading word that is not lowercase, or is a script keyword, comes from an inline script or tool output.
  if (words.length === 0 || !LOWERCASE.test(words[0]) || SKIPPED_TOOLS.has(words[0]) || CMDLET.test(tokens[0]))
    return undefined;
  if (words[0] === "git" && READ_ONLY_GIT.has(words[1])) return undefined;
  return words.length < tokens.length ? `${words.join(" ")} <arg>` : words.join(" ");
}

/** The shapes of every segment of a command line chained with `&&`, `||`, `|`, `;` or a newline; a heredoc body is cut. */
export function commandShapes(commandLine) {
  return String(commandLine)
    .split("<<")[0]
    .split(SEPARATOR)
    .map(commandShape)
    .filter((shape) => shape !== undefined);
}

/** The distinct shapes one session ran. */
export function sessionShapes(events) {
  const shapes = new Set();
  for (const event of events) {
    if (event.kind !== "command") continue;
    for (const shape of commandShapes(event.command)) shapes.add(shape);
  }
  return shapes;
}

/** Adds one session's shapes to the tally (shape -> number of sessions). */
export function tallyShapes(tally, shapes) {
  for (const shape of shapes) tally.set(shape, (tally.get(shape) ?? 0) + 1);
}

/** Shapes seen in at least three sessions, most sessions first, at most ten. */
export function topRepeats(tally) {
  return [...tally.entries()]
    .filter(([, sessions]) => sessions >= MIN_SESSIONS)
    .map(([shape, sessions]) => ({ shape, sessions }))
    .sort((left, right) => right.sessions - left.sessions || (left.shape < right.shape ? -1 : 1))
    .slice(0, MAX_SHAPES);
}
