/** Typed view of the audit scripts (plain .mjs) for the audit tests. */
export type Event =
  | { kind: "command"; command: string; callId: string | undefined; child?: boolean }
  | { kind: "edit"; path: string }
  | { kind: "read"; path: string; range?: string; child?: boolean }
  | { kind: "search"; callId: string | undefined; child?: boolean }
  | { kind: "steering" }
  | { kind: "hook"; event: string }
  | {
      kind: "subagent";
      callId: string | undefined;
      promptHasRepoMap: boolean;
      isReviewer?: boolean;
      child?: boolean;
    }
  | { kind: "result"; callId: string | undefined; length: number; text: string; failed: boolean };

export interface Parsed {
  events: Event[];
  workdirs: string[];
  lines: number;
  unparsedLines: number;
}

export interface AuditModule {
  AGENTS: Record<
    string,
    {
      find?(root: string): string[];
      parse(text: string): Parsed;
      parseFile?(path: string, since?: number): Parsed;
      binary?: boolean;
      unavailable?(): string | undefined;
    }
  >;
  UNSUPPORTED: { agent: string; reason: string }[];
  main(argv: string[], write: (text: string) => void): number;
}

export const audit = (await import(
  new URL("../../scripts/audit-agent-usage.mjs", import.meta.url).href
)) as AuditModule;
