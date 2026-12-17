import { describe, expect, it } from "vitest";
import {
  AGENTS_MARKERS,
  agentsBlockHash,
  planAgentsFile,
  renderAgentsFile,
  type AgentsPlan,
} from "src/core/managed/agents-block.js";
import { sha256 } from "src/utils/hashing.js";

const TITLE = "# Project agent instructions";
const body = (version: string, rule = "1. Target: new rule."): string =>
  `Harnix version: ${version}.\n\n## Project profile\n\n- Languages: PHP.\n\n## Harnix\n\n${rule}\n2. Route: x.`;
const wrapped = (inner: string): string => `${AGENTS_MARKERS.begin}\n${inner}\n${AGENTS_MARKERS.end}`;
const CURRENT = body("2.47.0");
const OLD = body("2.10.0", "1. Target: old rule.");
const MINE = "## Debug Reference\n\nRead AGENTS_DEBUG.md first.\n\n## Branching\n\n- Do not push.\n";

/** Mirrors the real repo `his`: H1, stale version line, user sections, then the two generated sections last. */
const legacyEdited = `${TITLE}\n\nHarnix version: 2.10.0.\n\n${MINE}\n## Project profile\n\n- Languages: PHP.\n\n## Harnix\n\n1. Target: old rule.\n2. Route: old.\n`;

function plan(current: string | undefined, previousHash?: string, restoreDeleted = false): AgentsPlan {
  return planAgentsFile({ current, previousHash, body: CURRENT, title: TITLE, restoreDeleted });
}

describe("AGENTS.md managed block", () => {
  it("creates the file with the title outside and the generated body inside the markers", () => {
    const result = plan(undefined);
    expect(result).toEqual({ state: "create", content: renderAgentsFile(TITLE, CURRENT) });
    expect(renderAgentsFile(TITLE, CURRENT)).toBe(`${TITLE}\n\n${wrapped(CURRENT)}\n`);
  });

  it("replaces only a clean block and keeps the bytes before and after it", () => {
    const current = `${TITLE}\n\n${MINE}\n${wrapped(OLD)}\n\nTail text.\n`;
    const result = plan(current, agentsBlockHash(OLD));
    expect(result).toEqual({ state: "update", content: `${TITLE}\n\n${MINE}\n${wrapped(CURRENT)}\n\nTail text.\n` });
  });

  it("reports unchanged when the block already holds the desired body", () => {
    const current = `${TITLE}\n\n${wrapped(CURRENT)}\n`;
    expect(plan(current, agentsBlockHash(CURRENT))).toEqual({ state: "unchanged" });
  });

  it("preserves a block edited by hand, a malformed block and an unowned file", () => {
    const edited = `${TITLE}\n\n${wrapped(`${OLD}\nMy own rule.`)}\n`;
    expect(plan(edited, agentsBlockHash(OLD))).toMatchObject({ state: "preserved", reason: "block-edited" });
    const malformed = `${TITLE}\n\n${AGENTS_MARKERS.begin}\n${OLD}\n`;
    expect(plan(malformed, agentsBlockHash(OLD))).toMatchObject({ state: "preserved", reason: "malformed" });
    const duplicated = `${wrapped(OLD)}\n${wrapped(OLD)}\n`;
    expect(plan(duplicated, agentsBlockHash(OLD))).toMatchObject({ state: "preserved", reason: "malformed" });
    expect(plan("# Mine\n\nNo harnix here.\n", undefined)).toMatchObject({ state: "preserved", reason: "unowned" });
  });

  it("rewrites a pristine legacy file whole and keeps a deleted one deleted unless restoring", () => {
    const legacy = `${TITLE}\n\n${OLD}\n`;
    expect(plan(legacy, sha256(legacy))).toEqual({
      state: "migrate-pristine",
      content: renderAgentsFile(TITLE, CURRENT),
    });
    expect(plan(undefined, sha256("x"))).toEqual({ state: "deleted" });
    expect(plan(undefined, sha256("x"), true)).toMatchObject({ state: "create" });
  });

  it("migrates an edited legacy file: keeps the user sections, drops the old version line, needs a backup", () => {
    const result = plan(legacyEdited, sha256("something else"));
    expect(result.state).toBe("migrate-edited");
    if (result.state !== "migrate-edited") return;
    expect(result.backup).toBe(true);
    expect(result.content).toBe(`${TITLE}\n\n${MINE}\n${wrapped(CURRENT)}\n`);
    expect(result.content.match(/^# Project agent instructions$/gmu)).toHaveLength(1);
    expect(result.content).not.toContain("2.10.0");
    expect(result.content).toContain("Read AGENTS_DEBUG.md first.");
  });

  it("keeps user text that follows the generated rules and text between the two generated sections", () => {
    const after = `${legacyEdited}\nExtra team note after the rules.\n`;
    const result = plan(after, sha256("other"));
    expect(result.state).toBe("migrate-edited");
    if (result.state === "migrate-edited") expect(result.content).toContain("Extra team note after the rules.");
    const between = legacyEdited.replace("\n## Harnix\n", "\n## Own section\n\nmine\n\n## Harnix\n");
    const appended = plan(between, sha256("other"));
    expect(appended.state).toBe("append");
    if (appended.state === "append") {
      expect(appended.content.startsWith(between)).toBe(true);
      expect(appended.content.endsWith(`${wrapped(CURRENT)}\n`)).toBe(true);
      expect(appended.hint).toContain("AGENTS.md");
    }
  });

  it("appends the block when the generated headings are missing, losing nothing", () => {
    const custom = `${TITLE}\n\n${MINE}`;
    const result = plan(custom, sha256("other"));
    expect(result.state).toBe("append");
    if (result.state === "append") expect(result.content.startsWith(custom)).toBe(true);
  });

  it("keeps CRLF line endings and is idempotent on a second pass", () => {
    const crlf = legacyEdited.replaceAll("\n", "\r\n");
    const migrated = plan(crlf, sha256("other"));
    expect(migrated.state).toBe("migrate-edited");
    if (migrated.state !== "migrate-edited") return;
    expect(migrated.content.replaceAll("\r\n", "")).not.toContain("\n");
    const again = plan(migrated.content, agentsBlockHash(CURRENT));
    expect(again).toEqual({ state: "unchanged" });
  });
});
