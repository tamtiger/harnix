// Runs every e2e script of one directory in a real browser through the browser tool and summarizes pass and fail.
//   e2e-all --dir=<dir inside the working directory> [--only=a,b] [--helpers=x.mjs,y.mjs] [--timeout=600]
// Each script exports `default async ({ page, ctx, open, args })`; it runs in its own temporary browser session (no saved
// login). Build your project first: this tool does not run a build. Exit code: 0 all passed, 1 some failed.
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { insideCwd, runPageScript } from "./browser.mjs";
import { maskTextOnly } from "./mask.mjs";

export function parseE2eArgs(argv) {
  const out = { dir: undefined, only: undefined, helpers: [], timeout: 600 };
  const list = (value) => String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  for (let index = 0; index < argv.length; index += 1) {
    const match = /^--([\w-]+)(?:=(.*))?$/u.exec(argv[index]);
    if (match === null) throw new Error(`Unexpected argument ${argv[index]}`);
    const [, name, inline] = match;
    const value = inline ?? argv[++index];
    if (name === "dir") out.dir = value;
    else if (name === "only") out.only = list(value);
    else if (name === "helpers") out.helpers = list(value);
    else if (name === "timeout") out.timeout = Number(value);
    else throw new Error(`Unknown option --${name}`);
  }
  if (!out.dir) throw new Error("e2e-all needs --dir=<directory of e2e scripts>");
  if (!Number.isInteger(out.timeout) || out.timeout < 1 || out.timeout > 3600) throw new Error("--timeout must be an integer from 1 to 3600");
  return out;
}

/** Script names (no extension) of a directory, without the helper files, sorted. */
export function listE2eScripts(dir, helpers = []) {
  const skip = new Set(helpers.map((name) => (name.endsWith(".mjs") ? name : `${name}.mjs`)));
  return readdirSync(dir).filter((name) => name.endsWith(".mjs") && !skip.has(name)).map((name) => name.slice(0, -4)).sort();
}

const withTimeout = (promise, seconds) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`timed out after ${seconds}s`)), seconds * 1000).unref())]);

/** Runs the named scripts one after another; one failure never stops the rest. `run(file)` is replaceable for tests. */
export async function runAll({ dir, names, timeout = 600, run = (file) => runPageScript(file), now = Date.now }) {
  const results = [];
  for (const name of names) {
    const started = now();
    try {
      await withTimeout(run(path.join(dir, `${name}.mjs`)), timeout);
      results.push({ name, status: "ok", ms: now() - started });
    } catch (error) {
      results.push({ name, status: "fail", ms: now() - started, error: maskTextOnly(String(error?.message ?? error).split("\n")[0]).slice(0, 300) });
    }
  }
  const failed = results.filter((result) => result.status === "fail").length;
  return { ok: failed === 0, passed: results.length - failed, failed, results };
}

export async function main(argv) {
  const args = parseE2eArgs(argv);
  const dir = insideCwd(args.dir);
  const all = listE2eScripts(dir, args.helpers);
  const names = args.only ?? all;
  const unknown = names.filter((name) => !all.includes(name));
  if (unknown.length > 0) throw new Error(`No such e2e script: ${unknown.join(", ")}. Available: ${all.join(", ")}`);
  const summary = await runAll({ dir: path.relative(process.cwd(), dir) || ".", names, timeout: args.timeout });
  process.stdout.write(`${JSON.stringify(summary)}\n`);
  return summary.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      process.stdout.write(`${JSON.stringify({ ok: false, error: String(error?.message ?? error).split("\n")[0].slice(0, 300) })}\n`);
      process.exitCode = 1;
    },
  );
}
