import { readTextFile, MAX_TEXT_BYTES } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { scrubCheckOutput } from "src/core/workflow/check-output.js";
import { redactCheckOutput } from "src/core/workflow/output-redaction.js";

const count = (text: string, token: string): number => text.split(token).length - 1;

/** How many more times `token` occurs after a masking pass than before it. */
const added = (after: string, before: string, token: string): number =>
  Math.max(0, count(after, token) - count(before, token));

/** The text with secrets, machine paths and terminal colors removed, and how many of each kind went. */
export function redactText(text: string): { text: string; redactions: { secret: number; "machine-path": number } } {
  const secretFree = redactCheckOutput(text);
  const clean = scrubCheckOutput(secretFree);
  return {
    text: clean,
    redactions: {
      // A helper used twice stays a call: the bundler inlines a single-use name, and the field followed by a long call in the
      // built file would look like a credential to the release secret scan.
      secret: added(secretFree, text, "<redacted>"),
      "machine-path": added(clean, secretFree, "<path>"),
    },
  };
}

export const REDACT_TOOL: ToolDefinition = {
  name: "redact",
  kind: "builtin",
  summary: "Masks secrets and machine paths in a file or in stdin and counts what it masked; writes nothing.",
  details: { example: "harnix tool redact build.log" },
  requires: [],
  args: [{ name: "[file]", type: "positional", description: "File to read; default: stdin." }],
  run: async (context): Promise<ToolOutput> => {
    const [path] = context.parsed.positionals;
    let input: string;
    if (path === undefined) input = (await context.readStdin()).slice(0, MAX_TEXT_BYTES);
    else {
      const file = readTextFile(context.cwd, path);
      if (file === undefined)
        throw new ToolUsageError(`Cannot read ${path}.`, "Pass a text file below the working directory.");
      input = file.text;
    }
    const result = redactText(input);
    return { ok: true, ...result };
  },
};
