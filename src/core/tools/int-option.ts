import { ToolUsageError } from "src/core/tools/types.js";

/** Reads an integer option inside `min..max`; an absent option takes `fallback` or is a usage error. */
export function intOption(
  value: string | true | undefined,
  name: string,
  min: number,
  max: number,
  fallback?: number,
): number {
  // A flag given without a value arrives as `true`, which Number() would read as 1.
  const number = value === undefined ? (fallback ?? NaN) : value === true ? NaN : Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new ToolUsageError(`${name} must be an integer from ${min} to ${max}.`, `${name} <${min}-${max}>`);
  }
  return number;
}
