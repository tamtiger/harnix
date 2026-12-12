import { homedir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { TOOLS } from "src/core/tools/registry.js";
import { runTool, type ToolRunResult } from "src/core/tools/run.js";
import type { ToolDefinition } from "src/core/tools/types.js";
import { probePort } from "src/utils/tool-port.js";
import {
  runToolProcess,
  startToolProcess,
  type ToolProcessRunner,
  type ToolProcessStarter,
} from "src/utils/tool-process.js";

export interface ToolCommandDependencies {
  registry?: readonly ToolDefinition[];
  runProcess?: ToolProcessRunner;
  startProcess?: ToolProcessStarter;
  probePort?: (port: number) => Promise<boolean>;
  home?: string;
  env?: NodeJS.ProcessEnv;
  readStdin?: () => Promise<string>;
  toolsDir?: string;
}

async function readProcessStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk as Uint8Array));
  return Buffer.concat(chunks).toString("utf8");
}

/** `harnix tool [name] [arguments...]`: the packaged tools; the packaged scripts sit in `dist/tools` beside the bundle. */
export function toolCommand(
  cwd: string,
  argv: readonly string[],
  dependencies: ToolCommandDependencies = {},
): Promise<ToolRunResult> {
  return runTool({
    registry: dependencies.registry ?? TOOLS,
    argv,
    context: {
      cwd: resolve(cwd),
      runProcess: dependencies.runProcess ?? ((executable, args, options) => runToolProcess(executable, args, options)),
      startProcess:
        dependencies.startProcess ?? ((executable, args, options) => startToolProcess(executable, args, options)),
      probePort: dependencies.probePort ?? ((port) => probePort(port)),
      platform: process.platform,
      home: dependencies.home ?? homedir(),
      env: dependencies.env ?? process.env,
      readStdin: dependencies.readStdin ?? readProcessStdin,
      toolsDir: dependencies.toolsDir ?? fileURLToPath(new URL("./tools/", import.meta.url)),
    },
  });
}
