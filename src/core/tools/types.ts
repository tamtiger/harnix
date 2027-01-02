import type { ToolProcessRunner, ToolProcessStarter } from "src/utils/tool-process.js";

export type ToolKind = "builtin" | "script";

export interface ToolArgSpec {
  /** `--flag` for an option, `<name>` or `<name...>` for a positional value. */
  name: string;
  type: "string" | "boolean" | "positional";
  required?: boolean;
  /** The option may be given several times; every value is in `lists`. */
  repeatable?: true;
  description: string;
}

export interface ParsedToolArgs {
  options: Record<string, string | true>;
  positionals: string[];
  /** Every value of each repeatable option, in order. */
  lists?: Record<string, string[]>;
  /** Everything after a bare `--`. */
  rest: string[];
}

export interface ToolContext {
  cwd: string;
  parsed: ParsedToolArgs;
  runProcess: ToolProcessRunner;
  /** Starts a process that keeps running (a server); the tool must stop it. */
  startProcess: ToolProcessStarter;
  /** Whether this machine accepts a TCP connection on the port (loopback only). */
  probePort: (port: number) => Promise<boolean>;
  platform: NodeJS.Platform;
  /** The user home and the environment, injected so transcript readers can be tested on a disposable home. */
  home: string;
  env: NodeJS.ProcessEnv;
  readStdin: () => Promise<string>;
  /** Directory holding the packaged `.mjs` scripts of script-kind tools. */
  toolsDir: string;
}

export type ToolOutput = { ok: boolean } & Record<string, unknown>;

/** What `<name> --help` adds to the catalog entry; the catalog list never carries it. */
export interface ToolDetails {
  /** One complete command line an agent can copy. */
  example: string;
  /** The shape of the input the tool reads (a script file, a command), when it is not obvious from `args`. */
  format?: string;
  /** What each exit code means. */
  exitCodes?: string;
}

export interface ToolDefinition {
  name: string;
  kind: ToolKind;
  summary: string;
  /** Shown by `--help` only: a copyable example, the input format and the exit codes. */
  details?: ToolDetails;
  /** Package names the tool needs that Harnix does not ship; checked before the tool runs. */
  requires: readonly string[];
  args: readonly ToolArgSpec[];
  /** Longest the tool may run, for a tool that waits on a person (default 5 minutes, at most 30). */
  timeoutMs?: number;
  /** The exit code of the process is the exit code of the tool: the output carries a numeric `exitCode`. */
  exitFromOutput?: boolean;
  /** A script tool whose `result` holds content Harnix did not write: invisible characters in it are flagged. */
  flagHiddenCharacters?: boolean;
  /** A builtin tool runs here; a script tool runs `<toolsDir>/<name>.mjs` instead. */
  run?: (context: ToolContext) => Promise<ToolOutput>;
}

/** An error the user can fix; `hint` names the corrected command or the valid values. */
export class ToolUsageError extends Error {
  constructor(message: string, hint?: string) {
    super(hint === undefined ? message : `${message}\nGợi ý: ${hint}`);
  }
}
