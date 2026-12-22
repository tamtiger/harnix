import { normalizeRepositoryPath } from "src/utils/paths.js";

export class TaskValidationError extends Error {
  override name = "TaskValidationError";
}

export const taskIdPattern = /^\d{8}-\d{6}-[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function validateTaskId(value: string): void {
  if (!taskIdPattern.test(value)) throw new TaskValidationError("Task ID is unsafe.");
}
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function isIsoTimestamp(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}
export function isCancellationReason(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 1_000 &&
    value === value.trim() &&
    [...value].every((character) => {
      const codePoint = character.codePointAt(0)!;
      return codePoint > 31 && codePoint !== 127;
    })
  );
}
export function validId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/u.test(value);
}
export function isSafeRepositoryPath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return normalizeRepositoryPath(value, { allowRoot: true }) === value;
  } catch {
    return false;
  }
}
/** Names the first rejected path, so it can be resent; an absolute path is never echoed. */
export function assertSafeTaskPaths(task: { relevantPaths?: unknown; relevantSpecs?: unknown }): void {
  for (const field of ["relevantPaths", "relevantSpecs"] as const) {
    const bad = (task[field] as unknown[]).find((path) => !isSafeRepositoryPath(path));
    if (bad !== undefined) throw new TaskValidationError(`Task path is unsafe: ${field} ${describePath(bad)}.`);
  }
}

function describePath(value: unknown): string {
  if (typeof value !== "string") return "has an entry that is not text";
  if (/^(?:[\\/]|[A-Za-z]:)/u.test(value.trim())) return "has an absolute path";
  const shown = JSON.stringify(value.slice(0, 120));
  try {
    const normalized = normalizeRepositoryPath(value);
    return normalized.length > 120 ? shown : `${shown} (normalized: ${JSON.stringify(normalized)})`;
  } catch {
    return shown;
  }
}

export function ensureUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new TaskValidationError(`Duplicate ${label} ID.`);
}
/** Names the offending fields (bounded, JSON-quoted) so one resend fixes them. */
export function unknownFieldsMessage(label: string, unknown: readonly string[]): string {
  const shown = unknown.slice(0, 5).map((key) => JSON.stringify(key.slice(0, 40)));
  return `${label} contains an unknown schema field. Unknown: ${shown.join(", ")}${unknown.length > 5 ? ", ..." : ""}.`;
}
export function assertExactKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>, label: string): void {
  const unknown = Object.keys(value).filter((key) => !allowed.has(key));
  if (unknown.length > 0) throw new TaskValidationError(unknownFieldsMessage(label, unknown));
}
export const isOneOf = (allowed: readonly string[], value: unknown): boolean => allowed.includes(String(value));

export function isSortedUnique(values: readonly string[]): boolean {
  return (
    new Set(values).size === values.length && values.every((value, index) => index === 0 || values[index - 1]! < value)
  );
}
export function isBoundedText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 2_000;
}
export function isInputDigest(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
}
