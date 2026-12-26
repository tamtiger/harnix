import { GUARD_RULES, segmentsOf, type GuardKind } from "src/core/tools/guard-rules.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

export function evaluateGuard(command: string, kind: GuardKind): { decision: "allow" | "deny"; rules: string[] } {
  const segments = segmentsOf(command, kind);
  const hit = GUARD_RULES.filter((rule) => rule.kind === kind && segments.some((segment) => rule.test(segment)));
  return { decision: hit.length === 0 ? "allow" : "deny", rules: hit.map((rule) => rule.name) };
}

export const GUARD_TOOL: ToolDefinition = {
  name: "guard",
  kind: "builtin",
  summary: "Judges a destructive shell command or SQL statement as allow or deny without ever running it.",
  details: { example: 'harnix tool guard --command "git reset --hard"' },
  requires: [],
  args: [
    { name: "--command", type: "string", required: true, description: "The command line or SQL text to judge." },
    { name: "--kind", type: "string", description: "shell (default) or sql." },
  ],
  run: (context): Promise<ToolOutput> => {
    const kind = context.parsed.options["--kind"] ?? "shell";
    if (kind !== "shell" && kind !== "sql") {
      throw new ToolUsageError(`Unknown --kind ${String(kind)}.`, "--kind shell or --kind sql");
    }
    const command = context.parsed.options["--command"];
    if (typeof command !== "string")
      throw new ToolUsageError("guard needs --command.", "harnix tool guard --command <text>");
    const result = evaluateGuard(command, kind);
    const reasons = GUARD_RULES.filter((rule) => result.rules.includes(rule.name)).map((rule) => rule.reason);
    return Promise.resolve({ ok: result.decision === "allow", kind, ...result, reasons, advisory: true });
  },
};
