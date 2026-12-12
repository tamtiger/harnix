export type GuardKind = "shell" | "sql";

export interface GuardRule {
  name: string;
  kind: GuardKind;
  reason: string;
  /** Tests one normalized segment (lower case, quotes removed, one command or statement). */
  test: (segment: string) => boolean;
}

const ROOT_TARGETS = new Set(["/", "/*", "~", "~/", "~/*", "$home", "$home/", "$home/*", "%userprofile%", "\\", "*"]);

const isRoot = (token: string): boolean => ROOT_TARGETS.has(token) || /^[a-z]:[\\/]?\*?$/u.test(token);

function words(segment: string): string[] {
  const tokens = segment.split(" ").filter(Boolean);
  while (["sudo", "command", "env", "nohup"].includes(tokens[0] ?? "")) tokens.shift();
  return tokens;
}

const recursiveRemoval = (segment: string): boolean => {
  const [command, ...rest] = words(segment);
  if (command === "rm") {
    const recursive = rest.some((token) => /^-[a-z]*r[a-z]*$/u.test(token) || token === "--recursive");
    return recursive && rest.some((token) => !token.startsWith("-") && isRoot(token));
  }
  if (["rd", "rmdir", "del", "erase"].includes(command ?? "")) {
    const recursive = rest.some((token) => token === "/s");
    return recursive && rest.some((token) => !token.startsWith("/") && isRoot(token));
  }
  if (command === "remove-item" || command === "ri") {
    const recursive = rest.some((token) => token === "-recurse" || token === "-r");
    return recursive && rest.some((token) => !token.startsWith("-") && isRoot(token));
  }
  return false;
};

const git = (segment: string, subcommand: string, flag: (token: string) => boolean): boolean => {
  const tokens = words(segment);
  return tokens[0] === "git" && tokens.includes(subcommand) && tokens.some(flag);
};

export const GUARD_RULES: readonly GuardRule[] = [
  {
    name: "recursive-delete-root-or-home",
    kind: "shell",
    reason: "Recursively deletes a root or home directory.",
    test: recursiveRemoval,
  },
  {
    name: "git-force-push",
    kind: "shell",
    reason: "Overwrites remote history.",
    test: (s) => git(s, "push", (t) => t === "--force" || t === "-f" || /^\+\S/u.test(t)),
  },
  {
    name: "git-reset-hard",
    kind: "shell",
    reason: "Discards local changes.",
    test: (s) => git(s, "reset", (t) => t === "--hard"),
  },
  {
    name: "git-clean-force",
    kind: "shell",
    reason: "Deletes untracked files.",
    test: (s) => git(s, "clean", (t) => /^-[a-z]*f[a-z]*$/u.test(t) || t === "--force"),
  },
  {
    name: "disk-overwrite",
    kind: "shell",
    reason: "Writes to or formats a block device.",
    test: (s) => /^(?:sudo )?mkfs\b/u.test(s) || /\bdd\b.*\bof=\/dev\//u.test(s) || />\s*\/dev\/sd[a-z]/u.test(s),
  },
  {
    name: "download-and-execute",
    kind: "shell",
    reason: "Pipes a download into a shell.",
    test: (s) => /\b(?:curl|wget)\b[^|]*\|\s*(?:sudo\s+)?(?:sh|bash|zsh|pwsh|powershell)\b/u.test(s),
  },
  { name: "sql-drop", kind: "sql", reason: "Drops an object.", test: (s) => /^drop\s+/u.test(s) },
  { name: "sql-truncate", kind: "sql", reason: "Empties a table.", test: (s) => /^truncate\b/u.test(s) },
  {
    name: "sql-delete-without-where",
    kind: "sql",
    reason: "Deletes every row.",
    test: (s) => /^delete\s+from\b/u.test(s) && !/\bwhere\b/u.test(s),
  },
  {
    name: "sql-update-without-where",
    kind: "sql",
    reason: "Updates every row.",
    test: (s) => /^update\b/u.test(s) && /\bset\b/u.test(s) && !/\bwhere\b/u.test(s),
  },
  {
    name: "sql-alter-destructive",
    kind: "sql",
    reason: "Drops a column or constraint.",
    test: (s) => /^alter\s+table\b.*\bdrop\b/u.test(s),
  },
];

/** Lower case, comments and quotes removed, blanks collapsed; splits a command line or a script into one-command segments. */
export function segmentsOf(input: string, kind: GuardKind): string[] {
  const text = input.toLowerCase();
  if (kind === "sql") {
    const bare = text
      .replace(/\/\*[\s\S]*?\*\//gu, " ")
      .replace(/--[^\n]*/gu, " ")
      .replace(/'(?:[^']|'')*'/gu, "''");
    return bare
      .split(";")
      .map((part) => part.replace(/\s+/gu, " ").trim())
      .filter(Boolean);
  }
  const pipeToShell = /\b(?:curl|wget)\b[^|;&]*\|\s*(?:sudo\s+)?(?:sh|bash|zsh|pwsh|powershell)\b/u.exec(text)?.[0];
  const pieces = text.replace(/["'`]/gu, "").split(/&&|\|\||[;|\n]/u);
  return [...(pipeToShell === undefined ? [] : [pipeToShell.replace(/["'`]/gu, "")]), ...pieces]
    .map((part) => part.replace(/\s+/gu, " ").trim())
    .filter(Boolean);
}
