/**
 * Pure part of the `PreToolUse` reminder for a destructive command: when the agent is about to run a Bash or
 * PowerShell command that `harnix tool guard` would deny, say so once. The rules are the ones the tool uses
 * (`GUARD_RULES` through `evaluateGuard`), so there is a single source. It never blocks, never runs the tool, keeps no
 * state and never repeats the command, so a wrong guess costs one short line.
 */

import { evaluateGuard } from "src/core/tools/guard.js";

const MAX_COMMAND_LENGTH = 4096;
const GUARD_COMMAND = /^\s*harnix\s+tool\s+guard\b/iu;
const SQL_CLIENT = /\b(?:psql|mysql|mariadb|sqlcmd|sqlite3|sqlplus|duckdb|invoke-sqlcmd)(?:\.exe)?\b/iu;
const QUOTED = /"([^"]{1,1024})"|'([^']{1,1024})'/gu;

/** The one static line; it carries nothing of the command it is about. */
export const GUARD_REMINDER =
  "Harnix: this command matches a destructive pattern; you can judge it first with `harnix tool guard --command <the command>` (advisory, never blocks; add `--kind sql` for SQL text).";

const denied = (text: string, sql: boolean): boolean =>
  evaluateGuard(text, "shell").decision === "deny" || (sql && evaluateGuard(text, "sql").decision === "deny");

/** True when the whole command, or a quoted string inside it (`psql -c "DROP TABLE x"`), matches a guard rule. */
export function matchesGuardRule(command: unknown): boolean {
  if (typeof command !== "string" || command.length === 0 || command.length > MAX_COMMAND_LENGTH) return false;
  if (GUARD_COMMAND.test(command)) return false;
  // SQL words in a quoted string count only for a SQL client; the whole command may itself be SQL text.
  if (denied(command, true)) return true;
  const client = SQL_CLIENT.test(command);
  for (const quoted of command.matchAll(QUOTED)) if (denied(quoted[1] ?? quoted[2] ?? "", client)) return true;
  return false;
}
