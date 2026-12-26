import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach } from "vitest";

import { TOOLS } from "src/core/tools/registry.js";
import { runTool, type ToolRunResult } from "src/core/tools/run.js";
import type { ToolDefinition } from "src/core/tools/types.js";
import type { ToolProcessRunner, ToolProcessStarter } from "src/utils/tool-process.js";

export interface ToolWorkspace {
  cwd: string;
  write: (path: string, content: string | Buffer) => void;
  run: (
    argv: string[],
    overrides?: {
      stdin?: string;
      runProcess?: ToolProcessRunner;
      startProcess?: ToolProcessStarter;
      probePort?: (port: number) => Promise<boolean>;
      platform?: NodeJS.Platform;
      home?: string;
      env?: NodeJS.ProcessEnv;
      cwd?: string;
    },
  ) => Promise<ToolRunResult>;
}

/** A temporary working directory per test, with a helper that runs a packaged tool as `harnix tool` would. */
export function useToolWorkspace(registry: readonly ToolDefinition[] = TOOLS): () => ToolWorkspace {
  const directories: string[] = [];
  afterEach(() => {
    for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
  });
  return () => {
    const cwd = mkdtempSync(join(tmpdir(), "harnix-tool-ws-"));
    directories.push(cwd);
    return {
      cwd,
      write: (path, content) => {
        mkdirSync(dirname(join(cwd, path)), { recursive: true });
        writeFileSync(join(cwd, path), content);
      },
      run: (argv, overrides = {}) =>
        runTool({
          registry,
          argv,
          context: {
            cwd: overrides.cwd ?? cwd,
            toolsDir: cwd,
            platform: overrides.platform ?? process.platform,
            home: overrides.home ?? cwd,
            env: overrides.env ?? {},
            startProcess:
              overrides.startProcess ??
              (() => {
                throw new Error("this test starts no process");
              }),
            probePort: overrides.probePort ?? (() => Promise.resolve(false)),
            readStdin: () => Promise.resolve(overrides.stdin ?? ""),
            runProcess: overrides.runProcess ?? (() => Promise.reject(new Error("this test starts no process"))),
          },
        }),
    };
  };
}
