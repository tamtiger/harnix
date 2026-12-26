import { readTextFile } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

/** `KEY` to its value for a dotenv file (comments, `export`, quotes); the values stay inside this module. */
export function parseEnv(text: string): Map<string, string> {
  const entries = new Map<string, string>();
  for (const raw of text.split(/\r?\n/u)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)$/u.exec(line);
    if (match === null) continue;
    let value = (match[2] ?? "").trim();
    const quote = value[0];
    if ((quote === '"' || quote === "'") && value.lastIndexOf(quote) > 0)
      value = value.slice(1, value.lastIndexOf(quote));
    else value = value.replace(/\s+#.*$/u, "");
    entries.set(match[1]!, value);
  }
  return entries;
}

export const ENV_CHECK_TOOL: ToolDefinition = {
  name: "env-check",
  kind: "builtin",
  summary: "Compares a .env file with its .env.example: missing, extra and empty keys, never their values.",
  details: { example: "harnix tool env-check --env .env --example .env.example" },
  requires: [],
  args: [
    { name: "--env", type: "string", description: "The env file (default .env)." },
    { name: "--example", type: "string", description: "The example file (default .env.example)." },
  ],
  run: (context): Promise<ToolOutput> => {
    const envName = String(context.parsed.options["--env"] ?? ".env");
    const exampleName = String(context.parsed.options["--example"] ?? ".env.example");
    const example = readTextFile(context.cwd, exampleName);
    if (example === undefined) {
      throw new ToolUsageError(`Cannot read ${exampleName}.`, "harnix tool env-check --example <file>");
    }
    const env = readTextFile(context.cwd, envName);
    const wanted = parseEnv(example.text);
    const present = env === undefined ? new Map<string, string>() : parseEnv(env.text);
    const missing = [...wanted.keys()].filter((key) => !present.has(key)).sort();
    const extra = [...present.keys()].filter((key) => !wanted.has(key)).sort();
    const empty = [...present]
      .filter(([, value]) => value === "")
      .map(([key]) => key)
      .sort();
    return Promise.resolve({ ok: missing.length === 0, envFound: env !== undefined, missing, extra, empty });
  },
};
