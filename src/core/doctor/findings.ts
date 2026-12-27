import { compareCodeUnits } from "src/utils/order.js";

/** The single finding shape shared by project and user-global diagnostics. */
export interface DoctorFinding {
  code: string;
  severity: "error" | "warning" | "info";
  path?: string;
  message: string;
  fixable: boolean;
}

export function finding(
  code: string,
  severity: DoctorFinding["severity"],
  path: string | undefined,
  message: string,
  fixable: boolean,
): DoctorFinding {
  return { code, severity, ...(path === undefined ? {} : { path }), message, fixable };
}

export function sortFindings(findings: readonly DoctorFinding[]): DoctorFinding[] {
  const order = { error: 0, warning: 1, info: 2 } as const;
  return [...findings].sort(
    (left, right) =>
      order[left.severity] - order[right.severity] ||
      compareCodeUnits(left.code, right.code) ||
      compareCodeUnits(left.path ?? "", right.path ?? ""),
  );
}

/** Strips the project root and secret-looking assignments from an error before it reaches a report. */
export function redact(value: unknown, root: string): string {
  return String(value instanceof Error ? value.message : value)
    .replaceAll(root, "[PROJECT]")
    .replace(/(token|secret|password|api[_-]?key)\s*[=:]\s*[^\s,]+/giu, "$1=[REDACTED]");
}

/** Why a stored record is not usable, in a few words: never its content, and never a machine path. */
export function recordProblem(error: unknown, root: string): string {
  if (error instanceof SyntaxError || (error instanceof Error && error.cause instanceof SyntaxError))
    return "it is not valid JSON";
  const code = errnoCode(error);
  if (code !== undefined) return `it cannot be read (${code})`;
  return redact(error, root).split("\n")[0]!.replace(/\.$/u, "");
}

/** The code of a file-system failure; parse and validation errors have none. */
export function errnoCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) return undefined;
  return typeof error.code === "string" && /^E[A-Z]+$/u.test(error.code) ? error.code : undefined;
}

export function containsSecret(value: string): boolean {
  return /(?:token|secret|password|api[_-]?key)\s*[=:]\s*['"]?[^\s,'"]{8,}/iu.test(value);
}
