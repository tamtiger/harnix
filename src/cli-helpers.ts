import type { Command } from "commander";
import { splitHint } from "./cli-hints.js";
import { normalizeRepositoryPath } from "./utils/paths.js";
import type { HomeResolver } from "./core/platform/user-paths.js";
import type { GlobalIntegrationCapabilityLookup } from "./commands/global-doctor.js";
import { GlobalManagedTransactionError } from "./core/global/managed-files.js";
import { getPlatform, platformRecords, type PlatformId } from "./core/platform/registry.js";
import type { TaskStatus } from "./core/tasks/task.js";
import type { CheckRunner } from "./utils/check-runner.js";
import type { HookCommandLookup, SetupPlatformsResult } from "./commands/setup.js";
import type { AvailableVersionLookup } from "./commands/upgrade.js";

export interface ProgramOptions {
  interactive?: boolean | undefined;
  hookEventInput?: (() => Promise<string>) | undefined;
  workflowInput?: (() => Promise<string>) | undefined;
  /** Test/integration injection for the process that `workflow --run-check` starts. */
  checkRunner?: CheckRunner | undefined;
  homeResolver?: HomeResolver | undefined;
  environment?: Readonly<Record<string, string | undefined>> | undefined;
  commandLookup?: HookCommandLookup | undefined;
  /** Test/integration injection for externally verified platform capability evidence. */
  capabilityLookup?: GlobalIntegrationCapabilityLookup | undefined;
  /** Optional explicit available-version lookup; the default upgrade path remains offline. */
  availableVersionLookup?: AvailableVersionLookup | undefined;
  /** Test/integration injection for deterministic status evidence freshness. */
  statusClock?: (() => number) | undefined;
}

export interface PublicCliErrorV1 {
  readonly generator: "harnix";
  readonly schemaVersion: 1;
  readonly ok: false;
  readonly error: {
    readonly exitCode: 1 | 2;
    readonly message: string;
    /** The corrected command or the valid values, when Harnix can tell what was meant. */
    readonly hint?: string;
  };
}

export function defaultDeveloperId(environment: Readonly<Record<string, string | undefined>>): string {
  const candidate = environment.USERNAME ?? environment.USER ?? "developer";
  const normalized = candidate
    .replace(/[^A-Za-z0-9._-]+/gu, "-")
    .replace(/^[^A-Za-z0-9]+/u, "")
    .slice(0, 64);
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u.test(normalized) ? normalized : "developer";
}

export function parseRepoMapLimit(value: string): number {
  if (!/^\d+$/u.test(value)) throw new Error("--limit must be an integer between 1 and 20.");
  const limit = Number(value);
  if (limit < 1 || limit > 20) throw new Error("--limit must be an integer between 1 and 20.");
  return limit;
}

export function parseRepoMapOutlineLimit(value: string): number {
  if (!/^\d+$/u.test(value)) throw new Error("--limit must be an integer between 1 and 50.");
  const limit = Number(value);
  if (limit < 1 || limit > 50) throw new Error("--limit must be an integer between 1 and 50.");
  return limit;
}

export function parseRepoMapDepth(value: string): number {
  if (!/^\d+$/u.test(value)) throw new Error("--depth must be an integer between 1 and 3.");
  const depth = Number(value);
  if (depth < 1 || depth > 3) throw new Error("--depth must be an integer between 1 and 3.");
  return depth;
}

export function parseRepoMapOffset(value: string): number {
  if (!/^\d+$/u.test(value) || Number(value) > 10_000)
    throw new Error("--offset must be an integer between 0 and 10000.");
  return Number(value);
}

export function parseRepoMapPath(
  value: string,
  flag: "--impact" | "--tests" | "--outline" | "--path" | "--context" = "--impact",
): string {
  let normalized: string;
  try {
    normalized = normalizeRepositoryPath(value);
  } catch {
    throw new Error(`${flag} must be an exact normalized repository-relative POSIX path.`);
  }
  if (normalized !== value || value.includes("\\"))
    throw new Error(`${flag} must be an exact normalized repository-relative POSIX path.`);
  return normalized;
}

export function parseRepoMapSymbol(value: string, flag: "--symbol" | "--refs" = "--symbol"): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 128) throw new Error(`${flag} must contain 1 to 128 characters.`);
  return trimmed;
}

export function parseTaskLimit(value: string): number {
  if (!/^\d+$/u.test(value)) throw new Error("--limit must be an integer between 1 and 100 for tasks.");
  const limit = Number(value);
  if (limit < 1 || limit > 100) throw new Error("--limit must be an integer between 1 and 100 for tasks.");
  return limit;
}

export function parseStaleDays(value: string): number {
  if (!/^\d+$/u.test(value) || Number(value) < 1 || Number(value) > 3650)
    throw new Error("--days must be an integer between 1 and 3650 for tasks --stale.");
  return Number(value);
}

export function parseTaskStatus(value: string | undefined): TaskStatus | undefined {
  if (value === undefined) return undefined;
  const statuses: readonly TaskStatus[] = [
    "planning",
    "ready",
    "in_progress",
    "verifying",
    "blocked",
    "completed",
    "cancelled",
  ];
  if (!statuses.includes(value as TaskStatus))
    throw new Error("--status must be planning, ready, in_progress, verifying, blocked, completed, or cancelled.");
  return value as TaskStatus;
}

export function parseReportLimit(value: string, command: "context-report" | "status"): number {
  if (!/^\d+$/u.test(value)) throw new Error(`--limit must be an integer between 1 and 50 for ${command}.`);
  const limit = Number(value);
  if (limit < 1 || limit > 50) throw new Error(`--limit must be an integer between 1 and 50 for ${command}.`);
  return limit;
}

export function publicCliError(message: string, exitCode: 1 | 2): PublicCliErrorV1 {
  const split = splitHint(message);
  return {
    generator: "harnix",
    schemaVersion: 1,
    ok: false,
    error: { exitCode, message: split.message, ...(split.hint === undefined ? {} : { hint: split.hint }) },
  };
}

export function redactPublicErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "Harnix operation failed.";
  const rollbackDetail =
    error instanceof GlobalManagedTransactionError && error.rollback.partial.length > 0
      ? ` Partial rollback preserved concurrent edits at: ${error.rollback.partial.join(", ")}.`
      : "";
  return `${message}${rollbackDetail}`
    .replaceAll(process.cwd(), "[PROJECT]")
    .replace(/(['"])(?:[A-Za-z]:[\\/]|\/|\\\\)[^'"\r\n]+\1/gu, "'[PROJECT]'")
    .replace(
      /(?:\\\\(?:\?\\)?[^\\/\r\n]+[\\/]|[A-Za-z]:[\\/]|(?<![\w.~-])\/(?:home|Users|tmp|var\/folders)\/)[^\r\n]*/gu,
      "[PATH]",
    )
    .replace(/(?<![\w.:/~-])\/[\w.@~-]+(?:\/[\w.@~-]*)+/gu, "[PATH]")
    .replace(/((?:token|secret|password|api[_-]?key)\s*[=:]\s*)[^\s,]+/giu, "$1[REDACTED]");
}

/** The hook protocol answers on stdout only with its payload, so its errors stay off stdout and Commander's output. */
export function isHookProtocolInvocation(argv: readonly string[]): boolean {
  return argv[2] === "context";
}

/**
 * Writes every note and warning of a setup or update to stderr and sets exit 1 only for something to act on: a
 * readiness other than the platform's healthy one, or a warning that is not the platform's fixed informational notice.
 */
export function reportActionableSetupReadiness(result: SetupPlatformsResult): void {
  let actionable = false;
  for (const platform of result.platforms) {
    const record = getPlatform(platform.platform);
    const findings = platform.warnings.filter((warning) => warning !== record.setupNotice);
    const needsAction = platform.readiness !== record.healthyReadiness || findings.length > 0;
    actionable ||= needsAction;
    if (platform.warnings.length === 0 && platform.readiness !== "installed") {
      process.stderr.write(`${platform.platform}: setup readiness is ${platform.readiness}.\n`);
    }
    for (const warning of platform.warnings)
      process.stderr.write(`${platform.platform}: ${redactPublicErrorMessage(new Error(warning))}\n`);
  }
  if (actionable) process.exitCode = 1;
}

export type PlatformFlagOptions = Partial<Record<PlatformId, boolean>>;

/** One `--<flag>` option per registered platform; the description is built from the platform label. */
export function addPlatformFlags(command: Command, describe: (label: string) => string): Command {
  for (const record of platformRecords()) command.option(`--${record.flag}`, describe(record.label));
  return command;
}

export function selectedPlatforms(options: PlatformFlagOptions): PlatformId[] {
  return platformRecords()
    .map((record) => record.id as PlatformId)
    .filter((id) => options[id] === true);
}

/** "--kiro, --antigravity, --codex, and --claude" built from the registry, plus any extra flags. */
export function platformFlagList(extra: readonly string[] = []): string {
  const flags = [...platformRecords().map((record) => `--${record.flag}`), ...extra];
  return `${flags.slice(0, -1).join(", ")}, and ${flags[flags.length - 1] ?? ""}`;
}

export type RepoMapCliOptions = Partial<
  Record<
    | "query"
    | "impact"
    | "tests"
    | "outline"
    | "refs"
    | "context"
    | "changed"
    | "symbol"
    | "path"
    | "limit"
    | "offset"
    | "depth"
    | "format",
    string
  >
> & {
  body?: boolean;
  cached?: boolean;
  events?: boolean;
  refresh?: boolean;
  sourceOnly?: boolean;
  workspace?: string | boolean | string[];
};

function validateFormatFlag(options: RepoMapCliOptions): void {
  if (options.format === undefined) return;
  const modes = [
    options.query,
    options.outline,
    options.refs,
    options.impact,
    options.tests,
    options.context,
    options.changed,
  ];
  if (modes.every((mode) => mode === undefined))
    throw new Error(
      "--format requires repo-map --query, --outline, --refs, --impact, --tests, --context or --changed.\nGợi ý: harnix repo-map --query <text> --format compact.",
    );
  if (options.format === "outline" && options.query === undefined)
    throw new Error(
      "The outline format is only valid with repo-map --query; use json or compact here.\nGợi ý: harnix repo-map --outline <path> --format compact.",
    );
  if (options.body === true && options.format === "compact")
    throw new Error(
      "--body cannot be combined with --format compact.\nGợi ý: drop --format to print the symbol body as JSON.",
    );
}

function validateOutlineFlags(options: RepoMapCliOptions): void {
  if (options.symbol !== undefined && options.outline === undefined)
    throw new Error("--symbol requires repo-map --outline.");
  if (options.body === true && (options.outline === undefined || options.symbol === undefined))
    throw new Error(
      "--body requires repo-map --outline and --symbol.\nGợi ý: harnix repo-map --outline <path> --symbol <name> --body.",
    );
}

function validateScopedFlags(options: RepoMapCliOptions): void {
  if (options.path !== undefined && options.refs === undefined) throw new Error("--path requires repo-map --refs.");
  if (
    options.offset !== undefined &&
    options.refs === undefined &&
    options.outline === undefined &&
    options.changed === undefined
  )
    throw new Error("--offset requires repo-map --refs, --outline or --changed.");
  if (options.depth !== undefined && options.impact === undefined && options.context === undefined)
    throw new Error("--depth requires repo-map --impact or --context.");
}

function validateSourceOnlyFlag(options: RepoMapCliOptions): void {
  if (options.sourceOnly === true && (options.query === undefined || options.workspace !== undefined))
    throw new Error(
      "--source-only requires repo-map --query, and not --workspace.\nGợi ý: harnix repo-map --query <text> --source-only.",
    );
}

export function validateRepoMapOptions(options: RepoMapCliOptions): void {
  const actions = [
    options.query,
    options.impact,
    options.tests,
    options.outline,
    options.refs,
    options.context,
    options.changed,
    options.events === true ? "events" : undefined,
    options.refresh === true ? "refresh" : undefined,
  ].filter((v) => v !== undefined);
  if (actions.length > 1)
    throw new Error(
      "repo-map requires at most one of --query, --impact, --tests, --outline, --refs, --context, --changed, --events, or --refresh.\nGợi ý: chỉ một thao tác mỗi lần: harnix repo-map --query <text> | --impact <path> | --tests <path> | --outline <path> | --refs <symbol> | --context <path> | --changed <base>[..<head>] | --events.",
    );
  validateOutlineFlags(options);
  if (
    options.cached === true &&
    (actions.length === 0 || options.refresh === true || options.events === true || options.workspace !== undefined)
  )
    throw new Error(
      "--cached requires repo-map --query, --outline, --refs, --impact, --tests, --context or --changed, and not --workspace.\nGợi ý: harnix repo-map --refs <symbol> --cached.",
    );
  validateSourceOnlyFlag(options);
  validateScopedFlags(options);
  validateFormatFlag(options);
  if (
    options.workspace !== undefined &&
    actions.length > 0 &&
    options.query === undefined &&
    !options.refresh &&
    !options.events
  )
    throw new Error(
      "--workspace requires repo-map --query, --events, or --refresh.\nGợi ý: --refs, --outline, --tests và --impact chạy trong một project: harnix repo-map --refs <symbol> --path <path>, hoặc đứng trong thư mục project đó.",
    );
  if (options.limit !== undefined && actions.length === 0)
    throw new Error("--limit is not valid without a repo-map query, outline, refs, tests, or impact action.");
}

export interface StatusCliOptions {
  explain?: boolean;
  summary?: boolean;
  criteria?: boolean;
  checks?: boolean;
  limit: string;
  workspace?: boolean | string;
  task?: string;
}
