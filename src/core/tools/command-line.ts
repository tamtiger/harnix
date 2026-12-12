import { ToolUsageError } from "src/core/tools/types.js";

/** Splits a command line into an executable and its arguments, honoring quotes; never starts a shell. */
export function splitCommandLine(text: string): { executable: string; args: string[] } {
  const tokens: string[] = [];
  let current = "";
  let quote: string | undefined;
  let started = false;
  for (const char of text) {
    if (quote !== undefined) {
      if (char === quote) quote = undefined;
      else current += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      started = true;
    } else if (/\s/u.test(char)) {
      if (started || current !== "") tokens.push(current);
      current = "";
      started = false;
    } else {
      current += char;
    }
  }
  if (quote !== undefined)
    throw new ToolUsageError("The command has an unclosed quote.", "Close the quote or pass the arguments after --.");
  if (started || current !== "") tokens.push(current);
  const [executable, ...args] = tokens;
  if (executable === undefined || executable === "")
    throw new ToolUsageError("The command is empty.", "Name the program to run.");
  return { executable, args };
}
