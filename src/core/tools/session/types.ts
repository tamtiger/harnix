import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const PLATFORM_NAMES = ["claude", "codex", "kiro", "antigravity", "opencode", "cursor"] as const;
export type PlatformName = (typeof PLATFORM_NAMES)[number];

export interface Tokens {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

/** What one session (or a whole platform, once added up) contains. `null` means the platform does not record it. */
export interface SessionStats {
  userTurns: number;
  commands: number;
  toolErrors: number | null;
  skillLoads: number | null;
  /** `harnix skill <name> --raw` run in a shell, which `skillLoads` (the platform's own skill tool) never counts. */
  cliSkillLoads: number | null;
  /** Failed shell calls that ran a harnix command; a part of `toolErrors` where the platform counts those. */
  harnixErrors: number | null;
  tokens: Tokens | null;
}

export type PlatformReport =
  | ({
      platform: PlatformName;
      supported: true;
      sessions: number;
      skippedLarge: number;
      notes: string[];
    } & SessionStats & {
        tokensReason?: string;
      })
  | { platform: PlatformName; supported: false; reason: string };

export interface ReaderInput {
  home: string;
  env: NodeJS.ProcessEnv;
  /** Only sessions modified on or after this instant. */
  since: Date | undefined;
}

export const MAX_FILES = 3000;
export const MAX_FILE_BYTES = 64 * 1024 * 1024;

export const EMPTY_TOKENS: Tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

export function addTokens(left: Tokens, right: Tokens): Tokens {
  return {
    input: left.input + right.input,
    output: left.output + right.output,
    cacheRead: left.cacheRead + right.cacheRead,
    cacheWrite: left.cacheWrite + right.cacheWrite,
  };
}

export const num = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);

/** Parses JSON Lines; a broken or partial line is skipped, never an error. */
export function jsonLines(text: string): Record<string, unknown>[] {
  const entries: Record<string, unknown>[] = [];
  for (const line of text.split("\n")) {
    if (line.length === 0) continue;
    try {
      const value = JSON.parse(line) as unknown;
      if (typeof value === "object" && value !== null && !Array.isArray(value))
        entries.push(value as Record<string, unknown>);
    } catch {
      /* a partial line */
    }
  }
  return entries;
}

export const obj = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
export const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Files below `root` accepted by `accept`, newest first, at most MAX_FILES; a missing root is an empty list. */
export function findFiles(
  root: string,
  accept: (path: string, name: string) => boolean,
  since: Date | undefined,
): string[] {
  const found: { path: string; mtime: number }[] = [];
  const visit = (directory: string, depth: number): void => {
    if (depth > 8 || found.length > MAX_FILES * 2) return;
    let entries;
    try {
      entries = readdirSync(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) visit(path, depth + 1);
      else if (accept(path, entry.name)) found.push({ path, mtime: statSync(path).mtimeMs });
    }
  };
  if (existsSync(root)) visit(root, 0);
  return found
    .filter((file) => since === undefined || file.mtime >= since.getTime())
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, MAX_FILES)
    .map((file) => file.path);
}

/** Reads a transcript file; `undefined` when it is over the size limit. */
export function readTranscript(path: string): string | undefined {
  return statSync(path).size > MAX_FILE_BYTES ? undefined : readFileSync(path, "utf8");
}

/** Adds up per-file stats; a metric stays `null` only when no file could record it. */
export function sumStats(parts: readonly SessionStats[]): SessionStats {
  const total = (pick: (part: SessionStats) => number | null): number | null =>
    parts.some((part) => pick(part) !== null) ? parts.reduce((sum, part) => sum + (pick(part) ?? 0), 0) : null;
  const withTokens = parts.filter((part) => part.tokens !== null);
  return {
    userTurns: parts.reduce((sum, part) => sum + part.userTurns, 0),
    commands: parts.reduce((sum, part) => sum + part.commands, 0),
    toolErrors: total((part) => part.toolErrors),
    skillLoads: total((part) => part.skillLoads),
    cliSkillLoads: total((part) => part.cliSkillLoads),
    harnixErrors: total((part) => part.harnixErrors),
    tokens:
      withTokens.length === 0
        ? null
        : withTokens.reduce((sum, part) => addTokens(sum, part.tokens ?? EMPTY_TOKENS), EMPTY_TOKENS),
  };
}

/** Reports a platform whose transcripts are JSON Lines files: one stats function per file. */
export function reportFromFiles(
  platform: PlatformName,
  files: readonly string[],
  stats: (entries: Record<string, unknown>[]) => SessionStats,
  notes: string[] = [],
  tokensReason?: string,
): PlatformReport {
  const parts: SessionStats[] = [];
  let skippedLarge = 0;
  for (const file of files) {
    const text = readTranscript(file);
    if (text === undefined) skippedLarge += 1;
    else parts.push(stats(jsonLines(text)));
  }
  return {
    platform,
    supported: true,
    sessions: parts.length,
    skippedLarge,
    notes,
    ...sumStats(parts),
    ...(tokensReason === undefined ? {} : { tokensReason }),
  };
}
