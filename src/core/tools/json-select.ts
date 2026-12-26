import { ToolUsageError, type ToolOutput } from "src/core/tools/types.js";
import { redactCheckOutput } from "src/core/workflow/output-redaction.js";

/** Longest selected value printed; a longer one is refused so an agent's context is not flooded by one call. */
const MAX_VALUE_CHARS = 64 * 1024;
const MAX_KEYS = 30;
const SELECT_HINT = '--select "checks[0].id", "checks[].id" for every element, or \'["key.with.dot"]\'';

type Step = { kind: "key"; key: string } | { kind: "index"; index: number } | { kind: "each" };
interface Miss {
  at: string;
  value: unknown;
}

const STEP = /^(?:\.?([^.[\]"]+)|\.?\[(-?\d{1,9})\]|\.?\[\]|\.?\[("(?:[^"\\]|\\.)*")\])/u;

export function parseSelect(path: string): { step: Step; text: string }[] {
  const steps: { step: Step; text: string }[] = [];
  let rest = path.trim();
  while (rest !== "") {
    const match = STEP.exec(rest);
    if (match === null) throw new ToolUsageError(`--select cannot read ${JSON.stringify(path)}.`, SELECT_HINT);
    const [text, key, index, quoted] = match;
    let step: Step = { kind: "each" };
    if (key !== undefined) step = { kind: "key", key };
    else if (index !== undefined) step = { kind: "index", index: Number(index) };
    else if (quoted !== undefined) step = { kind: "key", key: JSON.parse(quoted) as string };
    steps.push({ step, text });
    rest = rest.slice(text.length);
  }
  if (steps.length === 0) throw new ToolUsageError("--select needs a path.", SELECT_HINT);
  return steps;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function child(value: unknown, step: Step): { found: boolean; value?: unknown } {
  if (step.kind === "key")
    return isObject(value) && Object.hasOwn(value, step.key)
      ? { found: true, value: value[step.key] }
      : { found: false };
  if (step.kind === "index" && Array.isArray(value)) {
    const at = step.index < 0 ? value.length + step.index : step.index;
    return at >= 0 && at < value.length ? { found: true, value: value[at] as unknown } : { found: false };
  }
  return { found: false };
}

/** Walks the path. After `[]` an element without the rest of the path gives null; when no element has it, it is a miss. */
function walk(value: unknown, steps: readonly { step: Step; text: string }[], at: string): { value: unknown } | Miss {
  const [head, ...rest] = steps;
  if (head === undefined) return { value };
  if (head.step.kind !== "each") {
    const next = child(value, head.step);
    return next.found ? walk(next.value, rest, at + head.text) : { at, value };
  }
  if (!Array.isArray(value)) return { at, value };
  const results = value.map((item) => walk(item, rest, at + head.text));
  const miss = results.find((result): result is Miss => "at" in result);
  if (miss !== undefined && results.every((result) => "at" in result)) return miss;
  const nested = rest.some(({ step }) => step.kind === "each");
  const values = results.flatMap((result) => {
    if ("at" in result) return nested ? [] : [null];
    return nested ? result.value : [result.value];
  });
  return { value: values };
}

const isSecretField = (name: string | undefined, value: string): boolean =>
  name !== undefined && redactCheckOutput(`${name}=${value}`) !== `${name}=${redactCheckOutput(value)}`;

/** Masks secrets, not paths (a route like `/api/users` is the answer, not a leak), in every string and number; the name of a field counts, because `password` says more than its value. */
function mask(value: unknown, name?: string): unknown {
  if (typeof value === "string") return isSecretField(name, value) ? "<redacted>" : redactCheckOutput(value);
  if (typeof value === "number") return isSecretField(name, String(value)) ? "<redacted>" : value;
  // A list is named in the plural (`tokens`); its strings are judged by the singular, its numbers are usually counts.
  if (Array.isArray(value))
    return value.map((item) => mask(item, typeof item === "string" ? name?.replace(/s$/iu, "") : name));
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, mask(inner, key)]));
  return value;
}

const typeOf = (value: unknown): string => (value === null ? "null" : Array.isArray(value) ? "array" : typeof value);

function describeMiss({ at, value }: Miss, select: string): ToolOutput {
  const place = at.replace(/^\./u, "");
  return {
    ok: false,
    select,
    reason: "The path is not in this JSON; `at` is the deepest part that is.",
    at: place,
    type: typeOf(value),
    ...(isObject(value) ? { keys: Object.keys(value).slice(0, MAX_KEYS) } : {}),
    ...(Array.isArray(value) ? { length: value.length } : {}),
  };
}

/** One value of a parsed JSON document, by path. */
export function selectValue(document: unknown, select: string): ToolOutput {
  const steps = parseSelect(select);
  const result = walk(document, steps, "");
  if ("at" in result) return describeMiss(result, select);
  const field = steps.flatMap(({ step }) => (step.kind === "key" ? [step.key] : [])).at(-1);
  const value = mask(result.value, field);
  if ((JSON.stringify(result.value) ?? "").length > MAX_VALUE_CHARS)
    throw new ToolUsageError("The selected value is longer than 64 KB; select a deeper path.", SELECT_HINT);
  return { ok: true, select, type: typeOf(value), value };
}
