import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { delimiter, dirname, join, sep } from "node:path";

export interface DependencyHit {
  /** Which place answered: `cwd`, the `<NAME>_MODULE_PATH` variable name, `NODE_PATH` or `npm-global`. */
  source: string;
  /** The resolved entry file of the package; never printed, only handed to the tool's child process. */
  entry: string;
}

export interface LookupDependencies {
  platform: NodeJS.Platform;
  env: Readonly<Record<string, string | undefined>>;
  execPath: string;
}

const envKey = (name: string): string => name.toUpperCase().replace(/[^A-Z0-9]/gu, "_");

/** The variable naming a `node_modules` folder that holds the dependency (`PLAYWRIGHT_MODULE_PATH`). */
export const moduleEnvName = (name: string): string => `${envKey(name)}_MODULE_PATH`;

/** The variable that carries the resolved entry to the tool's child process (`HARNIX_TOOL_DEP_PLAYWRIGHT`). */
export const dependencyEnvName = (name: string): string => `HARNIX_TOOL_DEP_${envKey(name)}`;

/** The kinds of place searched, for an error message: never an absolute path. */
export const searchedPlaces = (name: string): string[] => ["cwd", moduleEnvName(name), "NODE_PATH", "npm global"];

/** The global `node_modules` of npm, inferred from the platform and `execPath` (never by running `npm root -g`). */
function globalModules({ platform, env, execPath }: LookupDependencies): string | undefined {
  if (platform === "win32") return env.APPDATA === undefined ? undefined : join(env.APPDATA, "npm", "node_modules");
  return join(dirname(dirname(execPath)), "lib", "node_modules");
}

const inside = (child: string, parent: string, platform: NodeJS.Platform): boolean => {
  const base = parent.endsWith(sep) ? parent : parent + sep;
  const [a, b] = platform === "win32" ? [child.toLowerCase(), base.toLowerCase()] : [child, base];
  return a.startsWith(b);
};

/**
 * A candidate `node_modules` folder is accepted only when its `<name>/package.json` is named `name` and the resolved
 * entry really lives inside the folder (a link that leaves it, or another package of the same name higher up, is skipped).
 */
function acceptCandidate(name: string, modules: string, platform: NodeJS.Platform): string | undefined {
  try {
    const manifest = JSON.parse(readFileSync(join(modules, name, "package.json"), "utf8")) as { name?: unknown };
    if (manifest.name !== name) return undefined;
    // Resolved from inside the package folder, so a folder that is not called node_modules (NODE_PATH) works too.
    const entry = createRequire(join(modules, name, "noop.js")).resolve(".");
    return inside(realpathSync(entry), realpathSync(modules), platform) ? entry : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Finds a package a tool needs, read-only: the working directory first (as always), then `<NAME>_MODULE_PATH`, each
 * `NODE_PATH` entry and the npm global folder. Nothing is installed and no process or network is used.
 */
export function findDependency(name: string, cwd: string, dependencies: LookupDependencies): DependencyHit | undefined {
  try {
    return { source: "cwd", entry: createRequire(join(cwd, "noop.js")).resolve(name) };
  } catch {
    /* not in the project: look at the other places */
  }
  const explicit = dependencies.env[moduleEnvName(name)];
  const nodePath = (dependencies.env.NODE_PATH ?? "").split(delimiter).filter((entry) => entry !== "");
  const places: [string, string | undefined][] = [
    [moduleEnvName(name), explicit],
    ...nodePath.map((entry): [string, string] => ["NODE_PATH", entry]),
    ["npm-global", globalModules(dependencies)],
  ];
  for (const [source, modules] of places) {
    if (modules === undefined || modules === "" || !existsSync(modules)) continue;
    const entry = acceptCandidate(name, modules, dependencies.platform);
    if (entry !== undefined) return { source, entry };
  }
  return undefined;
}
