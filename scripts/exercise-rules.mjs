/**
 * Runs `harnix tool rules` of the built CLI on a disposable C# project and a disposable TypeScript project, each from
 * clean to a violation and back, asks `verify-plan` for the command, and checks three real layering rules against a copy
 * of the source of this repository, which must be clean and take less than ten seconds. Needs `pnpm build` and `git`.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
assertBuilt(root);
const cli = join(root, "dist", "cli.js");
const work = realpathSync(mkdtempSync(join(tmpdir(), "harnix-rules-")));
const steps = [];
const step = (name, held) => steps.push({ name, held });

function harnix(cwd, ...args) {
  const run = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8", windowsHide: true });
  return { status: run.status, output: JSON.parse(run.stdout.trim().split("\n").at(-1)), stderr: run.stderr };
}
function createProject(name, files) {
  const cwd = join(work, name);
  const write = (path, text) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  };
  write(".harnix/config.yaml", "schemaVersion: 1\nlanguages: []\ntechnologies: []\n");
  for (const [path, text] of Object.entries(files)) write(path, text);
  return { cwd, write };
}
const at = (result) => result.output.violations?.map((item) => `${item.rule} ${item.file}:${item.line}`).join(", ");

const RULES = {
  csharp: `schemaVersion: 1
rules:
  - id: domain-no-infra
    reason: Domain không được biết hạ tầng
    files: ["src/Shop.Domain/**"]
    except: ["**/*.csproj"]
    forbidImport: ["Shop.Infrastructure", "Microsoft.EntityFrameworkCore"]
`,
  typescript: `schemaVersion: 1
rules:
  - id: core-no-ui
    reason: Lõi không được phụ thuộc giao diện
    files: ["src/core/**"]
    forbidImport: ["src/ui/**", "react"]
  - id: no-console
    reason: Dùng logger của dự án
    files: ["src/**"]
    except: ["src/logger.ts"]
    forbidText: ["console.log("]
`,
  self: `schemaVersion: 1
rules:
  - id: core-no-commands
    reason: Core stays free of commands and platform adapters
    files: ["src/core/**"]
    forbidImport: ["src/commands/**", "src/configurators/**", "commander", "inquirer"]
  - id: utils-no-core
    reason: Utils hold shared helpers only
    files: ["src/utils/**"]
    forbidImport: ["src/core/**", "src/commands/**"]
  - id: tools-no-process
    reason: A tool starts a process only through src/utils/tool-process.ts
    files: ["src/core/tools/**"]
    forbidImport: ["node:child_process", "node:net"]
`,
};

try {
  const cs = createProject("csharp", {
    "src/Shop.Domain/Order.cs": "using System;\n\nnamespace Shop.Domain;\n\npublic class Order { }\n",
    "src/Shop.Domain/Shop.Domain.csproj": "<Project />\n",
    "src/Shop.Infrastructure/Db.cs": "namespace Shop.Infrastructure;\n",
  });
  step("no rules file: exit 2 and nothing created", harnix(cs.cwd, "tool", "rules").status === 2);
  step("no file was written", !existsSync(join(cs.cwd, ".harnix", "spec")));
  step("verify-plan is silent without the file", harnix(cs.cwd, "verify-plan").output.rules === undefined);
  cs.write(".harnix/spec/rules.yaml", RULES.csharp);
  step("verify-plan names the command", harnix(cs.cwd, "verify-plan").output.rules === "harnix tool rules");
  step("C# starts clean", harnix(cs.cwd, "tool", "rules").status === 0);
  const clean = "using System;\n// using Shop.Infrastructure;\nnamespace Shop.Domain;\npublic class Order { }\n";
  cs.write("src/Shop.Domain/Order.cs", clean.replace("System;", "System;\nusing Shop.Infrastructure.Data;"));
  const broken = harnix(cs.cwd, "tool", "rules");
  step("C# violation", broken.status === 1 && at(broken) === "domain-no-infra src/Shop.Domain/Order.cs:2");
  cs.write("src/Shop.Domain/Order.cs", clean);
  step("C# is clean again, a comment does not count", harnix(cs.cwd, "tool", "rules").status === 0);

  const ts = createProject("typescript", {
    ".harnix/spec/rules.yaml": RULES.typescript,
    "src/core/price.ts": 'import { round } from "./round.js";\n',
    "src/core/round.ts": "export const round = Math.round;\n",
    "src/ui/button.tsx": 'import React from "react";\n',
    "src/logger.ts": "console.log(1);\n",
  });
  step("TypeScript starts clean", harnix(ts.cwd, "tool", "rules").status === 0);
  ts.write("src/core/price.ts", 'import {\n  Button,\n} from "../ui/button.js";\nconsole.log(Button);\n');
  const both = harnix(ts.cwd, "tool", "rules");
  step("TypeScript violations", at(both) === "no-console src/core/price.ts:4, core-no-ui src/core/price.ts:3");
  const git = (...args) =>
    spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], {
      cwd: ts.cwd,
    });
  git("init", "--quiet");
  git("add", "-A");
  git("commit", "--quiet", "-m", "start");
  step("--changed is clean on a clean tree", harnix(ts.cwd, "tool", "rules", "--changed").output.checkedFiles === 0);
  ts.write("src/ui/new.ts", "console.log(2);\n");
  step("--changed sees a new file", at(harnix(ts.cwd, "tool", "rules", "--changed")) === "no-console src/ui/new.ts:1");
  ts.write("src/ui/new.ts", "");
  ts.write("src/core/price.ts", "");
  step("TypeScript is clean again", harnix(ts.cwd, "tool", "rules").status === 0);

  const self = createProject("self", { ".harnix/spec/rules.yaml": RULES.self });
  cpSync(join(root, "src"), join(self.cwd, "src"), { recursive: true });
  const started = performance.now();
  const own = harnix(self.cwd, "tool", "rules");
  const seconds = (performance.now() - started) / 1000;
  step(`own source is clean (${at(own) ?? own.stderr})`, own.status === 0 && own.output.checkedFiles > 200);
  step("own source takes less than ten seconds", seconds < 10);
  self.write("src/core/zz.ts", 'import { x } from "src/commands/init.js";\n');
  step(
    "own source: a planted import is found",
    at(harnix(self.cwd, "tool", "rules")) === "core-no-commands src/core/zz.ts:1",
  );
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
const failed = steps.filter((item) => !item.held).map((item) => item.name);
process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, steps: steps.length }, null, 2)}\n`);
if (failed.length > 0) process.exitCode = 1;
