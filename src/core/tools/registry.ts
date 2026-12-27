import { BROWSER_TOOL } from "src/core/tools/browser.js";
import { COMPARE_PAGE_TOOL } from "src/core/tools/compare-page.js";
import { E2E_ALL_TOOL } from "src/core/tools/e2e-all.js";
import { ENV_CHECK_TOOL } from "src/core/tools/env-check.js";
import { FIND_POLLUTER_TOOL } from "src/core/tools/find-polluter.js";
import { GUARD_TOOL } from "src/core/tools/guard.js";
import { KNOWLEDGE_TOOL } from "src/core/tools/knowledge.js";
import { OFFICE_TEXT_TOOL } from "src/core/tools/office-text.js";
import { PEEK_TOOL } from "src/core/tools/peek.js";
import { PORT_WHO_TOOL } from "src/core/tools/port-who.js";
import { PRECOMMIT_TOOL } from "src/core/tools/precommit.js";
import { PROVE_TEST_TOOL } from "src/core/tools/prove-test.js";
import { REDACT_TOOL } from "src/core/tools/redact.js";
import { REVIEW_PAGE_TOOL } from "src/core/tools/review-page.js";
import { RULES_TOOL } from "src/core/tools/rules.js";
import { RUN_SUMMARY_TOOL } from "src/core/tools/run-summary.js";
import { SESSION_REPORT_TOOL } from "src/core/tools/session-report.js";
import { SKILL_SCAN_TOOL } from "src/core/tools/skill-scan.js";
import { TEXT_CHECK_TOOL } from "src/core/tools/text-check.js";
import { WITH_SERVER_TOOL } from "src/core/tools/with-server.js";
import type { ToolDefinition } from "src/core/tools/types.js";

/** The packaged tools: adding one is adding a record here (and, for a script, a `.mjs` in `src/tools-scripts`). */
export const TOOLS: readonly ToolDefinition[] = [
  PRECOMMIT_TOOL,
  RULES_TOOL,
  GUARD_TOOL,
  ENV_CHECK_TOOL,
  TEXT_CHECK_TOOL,
  REDACT_TOOL,
  RUN_SUMMARY_TOOL,
  WITH_SERVER_TOOL,
  PORT_WHO_TOOL,
  BROWSER_TOOL,
  E2E_ALL_TOOL,
  PEEK_TOOL,
  OFFICE_TEXT_TOOL,
  SESSION_REPORT_TOOL,
  KNOWLEDGE_TOOL,
  FIND_POLLUTER_TOOL,
  PROVE_TEST_TOOL,
  REVIEW_PAGE_TOOL,
  COMPARE_PAGE_TOOL,
  SKILL_SCAN_TOOL,
];

export function catalogEntry(
  tool: ToolDefinition,
): Pick<ToolDefinition, "name" | "kind" | "summary" | "requires" | "args"> {
  return { name: tool.name, kind: tool.kind, summary: tool.summary, requires: tool.requires, args: tool.args };
}
