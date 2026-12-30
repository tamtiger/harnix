import { readAntigravity } from "src/core/tools/session/antigravity.js";
import { readClaude } from "src/core/tools/session/claude.js";
import { readCodex } from "src/core/tools/session/codex.js";
import { readCursor } from "src/core/tools/session/cursor.js";
import { readKiro } from "src/core/tools/session/kiro.js";
import { readOpencode } from "src/core/tools/session/opencode.js";
import {
  PLATFORM_NAMES,
  type PlatformName,
  type PlatformReport,
  type ReaderInput,
} from "src/core/tools/session/types.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

type Reader = (input: ReaderInput) => PlatformReport | Promise<PlatformReport>;

const READERS: Record<PlatformName, Reader> = {
  claude: readClaude,
  codex: readCodex,
  kiro: readKiro,
  antigravity: readAntigravity,
  opencode: readOpencode,
  cursor: readCursor,
};

function parseSince(value: string | true | undefined): Date | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value) || Number.isNaN(Date.parse(value))) {
    throw new ToolUsageError("--since must be a date like 2026-12-01.", "--since 2026-12-01");
  }
  return new Date(`${value}T00:00:00`);
}

export const SESSION_REPORT_TOOL: ToolDefinition = {
  name: "session-report",
  kind: "builtin",
  summary:
    "Counts agent sessions, turns, shell commands, tool errors (harnix ones apart), skill loads (native and CLI) and tokens from local transcripts, per platform; a platform it cannot read says why.",
  details: { example: "harnix tool session-report --platform claude --since 2026-12-01" },
  requires: [],
  args: [
    { name: "--platform", type: "string", description: `One of ${PLATFORM_NAMES.join(", ")} (default: all).` },
    {
      name: "--since",
      type: "string",
      description: "Only sessions modified on or after this date (YYYY-MM-DD, local time).",
    },
  ],
  run: async (context): Promise<ToolOutput> => {
    const wanted = context.parsed.options["--platform"];
    if (wanted !== undefined && !(PLATFORM_NAMES as readonly string[]).includes(String(wanted))) {
      throw new ToolUsageError(`Unknown platform ${String(wanted)}.`, `--platform ${PLATFORM_NAMES.join("|")}`);
    }
    const since = parseSince(context.parsed.options["--since"]);
    const input: ReaderInput = { home: context.home, env: context.env, since };
    const names = wanted === undefined ? PLATFORM_NAMES : PLATFORM_NAMES.filter((name) => name === wanted);
    const platforms: PlatformReport[] = [];
    for (const name of names) {
      try {
        platforms.push(await READERS[name](input));
      } catch {
        platforms.push({ platform: name, supported: false, reason: "The transcripts could not be read." });
      }
    }
    return {
      ok: true,
      since: context.parsed.options["--since"] ?? null,
      supported: platforms.filter((entry) => entry.supported).map((entry) => entry.platform),
      platforms,
    };
  },
};
