import { createAntigravity } from "./adapters/antigravity.mjs";
import { createClaude } from "./adapters/claude.mjs";
import { createCodex } from "./adapters/codex.mjs";
import { createKiro } from "./adapters/kiro.mjs";
import * as helpers from "./common.mjs";

/** The agents whose transcripts the audit reads. Codex follows the documented layout and is not yet checked. */
export const AGENTS = {
  claude: createClaude(helpers),
  antigravity: createAntigravity(helpers),
  kiro: createKiro(helpers),
  codex: createCodex(helpers),
};

export const UNVERIFIED = ["codex"];

export const UNSUPPORTED = [
  {
    agent: "opencode",
    reason: "sessions live in a SQLite database (opencode.db); reading it needs a native module this script avoids",
  },
  { agent: "cursor", reason: "no readable on-disk session transcript format is known to this script" },
];
