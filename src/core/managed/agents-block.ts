import type { MarkerSelector } from "src/core/global/managed-files.js";
import { appendManagedBlock, locateManagedBlock, renderManagedBlock } from "src/core/global/managed-markers.js";
import { detectEol, withEol } from "src/core/global/toml-guard.js";
import { sha256 } from "src/utils/hashing.js";

/**
 * The project `AGENTS.md` is owned only between these markers: everything outside belongs to the repository, so a
 * repository can add its own rules and `harnix update` still keeps the Harnix part current.
 */
export const AGENTS_MARKERS: MarkerSelector = {
  type: "markers",
  begin: "<!-- HARNIX:BEGIN (managed by `harnix update`; write your own text outside this block) -->",
  end: "<!-- HARNIX:END -->",
};

export type AgentsPlan =
  | { state: "create"; content: string }
  | { state: "update"; content: string }
  | { state: "unchanged" }
  | { state: "deleted" }
  | { state: "migrate-pristine"; content: string }
  | { state: "migrate-edited"; content: string; backup: true }
  | { state: "append"; content: string; backup: true; hint: string }
  | { state: "preserved"; reason: "block-edited" | "malformed" | "unowned"; hint: string };

export interface AgentsPlanInput {
  /** Current file text, or undefined when the file does not exist. */
  current: string | undefined;
  /** Hash recorded in the manifest: of the block body, or of the whole file for a legacy entry. */
  previousHash: string | undefined;
  /** The generated body that goes between the markers (version line, project profile and rules). */
  body: string;
  /** The H1 written only when the file is created or rewritten whole. */
  title: string;
  restoreDeleted?: boolean | undefined;
}

const PROFILE_HEADING = "## Project profile";
const RULES_HEADING = "## Harnix";
const VERSION_LINE = /^Harnix version: .*\.$/u;
const RULE_LINE = /^\d+\. /u;
const ANY_HEADING = /^#{1,6}\s/u;

function canonical(text: string): string {
  return text.replaceAll("\r\n", "\n").replace(/^\n+|\n+$/gu, "");
}

/** The manifest hash of an owned block: line endings and outer blank lines never change it. */
export function agentsBlockHash(body: string): string {
  return sha256(canonical(body));
}

/** Hash of the text between the markers of a file, or undefined when it holds no single well-formed block. */
export function ownedBlockHash(current: string): string | undefined {
  const located = locateManagedBlock(current, AGENTS_MARKERS);
  if (located.kind !== "found") return undefined;
  return sha256(canonical(innerOf(located.value)));
}

function innerOf(value: string): string {
  return value.slice(AGENTS_MARKERS.begin.length, value.length - AGENTS_MARKERS.end.length);
}

export function renderAgentsFile(title: string, body: string): string {
  return `${title}\n\n${renderManagedBlock(AGENTS_MARKERS, body)}\n`;
}

/**
 * Decides what to do with the project `AGENTS.md`. Pure: the caller reads, backs up and writes. Anything this cannot
 * place with certainty is kept untouched or only appended to, never removed.
 */
export function planAgentsFile(input: AgentsPlanInput): AgentsPlan {
  const { current, previousHash, body, title } = input;
  if (current === undefined) {
    return previousHash === undefined || input.restoreDeleted === true
      ? { state: "create", content: renderAgentsFile(title, body) }
      : { state: "deleted" };
  }
  const eol = detectEol(current);
  const located = locateManagedBlock(current, AGENTS_MARKERS);
  if (located.kind === "malformed") {
    return {
      state: "preserved",
      reason: "malformed",
      hint: "AGENTS.md has a broken or repeated Harnix marker pair; fix the markers by hand, then run `harnix update` again.",
    };
  }
  if (located.kind === "found") return planBlock(current, located, input, eol);
  if (previousHash === undefined) {
    return {
      state: "preserved",
      reason: "unowned",
      hint: "AGENTS.md is not managed by Harnix; add the Harnix block by hand if you want it kept current.",
    };
  }
  if (sha256(current) === previousHash) {
    return { state: "migrate-pristine", content: withEol(renderAgentsFile(title, body), eol) };
  }
  return migrateEdited(current, input, eol);
}

function planBlock(
  current: string,
  located: { start: number; end: number; value: string },
  input: AgentsPlanInput,
  eol: "\r\n" | "\n",
): AgentsPlan {
  const ownedHash = sha256(canonical(innerOf(located.value)));
  if (ownedHash === agentsBlockHash(input.body)) return { state: "unchanged" };
  if (input.previousHash !== undefined && ownedHash !== input.previousHash) {
    return {
      state: "preserved",
      reason: "block-edited",
      hint: "The Harnix block in AGENTS.md was edited by hand; move your text outside the markers, then delete the block and run `harnix update`.",
    };
  }
  const block = withEol(renderManagedBlock(AGENTS_MARKERS, input.body), eol);
  return { state: "update", content: `${current.slice(0, located.start)}${block}${current.slice(located.end)}` };
}

interface LegacyRegion {
  /** Index of the first generated line (`## Project profile`). */
  start: number;
  /** Index after the last generated rule line. */
  end: number;
}

/** The two generated sections, found only when they are adjacent and the rules are a plain numbered list. */
function findLegacyRegion(lines: readonly string[]): LegacyRegion | undefined {
  const start = lines.findIndex((line) => line.trimEnd() === PROFILE_HEADING);
  const rules = lines.findIndex((line) => line.trimEnd() === RULES_HEADING);
  if (start < 0 || rules < start) return undefined;
  if (lines.slice(start + 1, rules).some((line) => ANY_HEADING.test(line))) return undefined;
  let end = rules + 1;
  for (let index = rules + 1; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (RULE_LINE.test(line)) end = index + 1;
    else if (line.trim() !== "") break;
  }
  return { start, end };
}

function dropVersionLine(lines: string[]): string[] {
  const index = lines.findIndex((line) => VERSION_LINE.test(line.trimEnd()));
  if (index < 0) return lines;
  const removeBlank = lines[index + 1]?.trim() === "" ? 2 : 1;
  return [...lines.slice(0, index), ...lines.slice(index + removeBlank)];
}

function migrateEdited(current: string, input: AgentsPlanInput, eol: "\r\n" | "\n"): AgentsPlan {
  const block = renderManagedBlock(AGENTS_MARKERS, input.body);
  const lines = current.replaceAll("\r\n", "\n").split("\n");
  const region = findLegacyRegion(lines);
  if (region === undefined) {
    return {
      state: "append",
      content: appendManagedBlock(current, withEol(block, eol)),
      backup: true,
      hint: "AGENTS.md has no recognisable generated Harnix sections, so the current Harnix block was appended; delete any older duplicate Harnix text above it by hand.",
    };
  }
  const before = dropVersionLine(lines.slice(0, region.start)).join("\n").replace(/\n+$/u, "");
  const after = lines.slice(region.end).join("\n").replace(/^\n+/u, "");
  const head = before === "" ? block : `${before}\n\n${block}`;
  const text = after.trim() === "" ? `${head}\n` : `${head}\n\n${after.endsWith("\n") ? after : `${after}\n`}`;
  return { state: "migrate-edited", content: withEol(text, eol), backup: true };
}
