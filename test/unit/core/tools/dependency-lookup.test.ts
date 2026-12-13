import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { dependencyEnvName, findDependency, moduleEnvName, searchedPlaces } from "src/core/tools/dependency-lookup.js";

const NAME = "harnix-fake-dep";
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const temp = (): string => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "harnix-dep-")));
  dirs.push(dir);
  return dir;
};

/** `<modules>/<name>/{package.json,index.js}`; returns the `<modules>` directory. */
function install(modules: string, packageName = NAME): string {
  const folder = join(modules, NAME);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "package.json"), JSON.stringify({ name: packageName, main: "index.js" }));
  writeFileSync(join(folder, "index.js"), "module.exports = {};");
  return modules;
}

describe("findDependency order", () => {
  it("prefers the working directory over every other place", () => {
    const root = temp();
    const cwd = join(root, "project");
    install(join(cwd, "node_modules"));
    install(join(root, "env", "node_modules"));
    const hit = findDependency(NAME, cwd, {
      platform: process.platform,
      env: { [moduleEnvName(NAME)]: join(root, "env", "node_modules") },
      execPath: join(root, "prefix", "bin", "node"),
    });
    expect(hit?.source).toBe("cwd");
    expect(hit?.entry.startsWith(cwd)).toBe(true);
  });

  it("then the <NAME>_MODULE_PATH folder, then each NODE_PATH entry, then the npm global folder", () => {
    const root = temp();
    const cwd = join(root, "project");
    mkdirSync(cwd);
    const moduleDir = install(join(root, "module", "node_modules"));
    const nodePathA = join(root, "a", "node_modules");
    mkdirSync(nodePathA, { recursive: true });
    const nodePathB = install(join(root, "b", "node_modules"));
    const prefix = join(root, "prefix");
    install(join(prefix, "lib", "node_modules"));
    const base = { platform: "linux" as const, execPath: join(prefix, "bin", "node") };
    const NODE_PATH = [nodePathA, nodePathB].join(delimiter);

    expect(findDependency(NAME, cwd, { ...base, env: { [moduleEnvName(NAME)]: moduleDir, NODE_PATH } })?.source).toBe(
      moduleEnvName(NAME),
    );
    const viaNodePath = findDependency(NAME, cwd, { ...base, env: { NODE_PATH } });
    expect(viaNodePath).toMatchObject({ source: "NODE_PATH" });
    expect(viaNodePath?.entry.startsWith(nodePathB)).toBe(true);
    expect(findDependency(NAME, cwd, { ...base, env: {} })?.source).toBe("npm-global");
  });

  it("derives the npm global folder per platform without running npm", () => {
    const root = temp();
    const cwd = join(root, "project");
    mkdirSync(cwd);
    install(join(root, "appdata", "npm", "node_modules"));
    install(join(root, "usr", "lib", "node_modules"));
    const win = findDependency(NAME, cwd, {
      platform: "win32",
      env: { APPDATA: join(root, "appdata") },
      execPath: join(root, "nowhere", "node.exe"),
    });
    expect(win?.source).toBe("npm-global");
    for (const platform of ["linux", "darwin"] as const) {
      const hit = findDependency(NAME, cwd, { platform, env: {}, execPath: join(root, "usr", "bin", "node") });
      expect(hit?.source, platform).toBe("npm-global");
    }
    expect(
      findDependency(NAME, cwd, { platform: "win32", env: {}, execPath: join(root, "usr", "bin", "node") }),
    ).toBeUndefined();
  });

  it("finds nothing when no place has it", () => {
    const root = temp();
    expect(
      findDependency(NAME, root, { platform: "linux", env: {}, execPath: join(root, "bin", "node") }),
    ).toBeUndefined();
  });
});

describe("findDependency folders not named node_modules", () => {
  it("finds a package directly inside a NODE_PATH or module-path folder with any name", () => {
    const root = temp();
    const libs = join(root, "opt-libs");
    install(libs);
    const base = { platform: "linux" as const, execPath: join(root, "bin", "node") };
    const viaNodePath = findDependency(NAME, root, { ...base, env: { NODE_PATH: libs } });
    expect(viaNodePath?.source).toBe("NODE_PATH");
    expect(viaNodePath?.entry.startsWith(libs)).toBe(true);
    expect(findDependency(NAME, root, { ...base, env: { [moduleEnvName(NAME)]: libs } })?.source).toBe(
      moduleEnvName(NAME),
    );
  });
});

describe("findDependency accepts only the real package", () => {
  it("skips a candidate whose package.json names another package", () => {
    const root = temp();
    const modules = install(join(root, "m", "node_modules"), "something-else");
    const hit = findDependency(NAME, root, {
      platform: "linux",
      env: { [moduleEnvName(NAME)]: modules },
      execPath: join(root, "bin", "node"),
    });
    expect(hit).toBeUndefined();
  });

  it("skips a candidate that is a link leaving the candidate folder", () => {
    const root = temp();
    const outside = install(join(root, "outside", "node_modules"));
    const modules = join(root, "m", "node_modules");
    mkdirSync(modules, { recursive: true });
    symlinkSync(join(outside, NAME), join(modules, NAME), "junction");
    const hit = findDependency(NAME, root, {
      platform: "linux",
      env: { [moduleEnvName(NAME)]: modules },
      execPath: join(root, "bin", "node"),
    });
    expect(hit).toBeUndefined();
  });
});

describe("names", () => {
  it("builds the environment variable names and the places searched without any path", () => {
    expect(moduleEnvName("playwright")).toBe("PLAYWRIGHT_MODULE_PATH");
    expect(dependencyEnvName("playwright")).toBe("HARNIX_TOOL_DEP_PLAYWRIGHT");
    expect(searchedPlaces("playwright")).toEqual(["cwd", "PLAYWRIGHT_MODULE_PATH", "NODE_PATH", "npm global"]);
  });
});
