/** Typed view of the audit scripts (plain .mjs) for the audit tests. */
export type Event =
  | { kind: "command"; command: string; callId: string | undefined }
  | { kind: "edit"; path: string }
  | { kind: "read"; path: string }
  | { kind: "result"; callId: string | undefined; length: number; text: string; failed: boolean };

export interface Parsed {
  events: Event[];
  workdirs: string[];
  lines: number;
  unparsedLines: number;
}

export interface AuditModule {
  AGENTS: Record<string, { parse(text: string): Parsed }>;
  UNSUPPORTED: { agent: string; reason: string }[];
  main(argv: string[], write: (text: string) => void): number;
}

export const audit = (await import(
  new URL("../../scripts/audit-agent-usage.mjs", import.meta.url).href
)) as AuditModule;
