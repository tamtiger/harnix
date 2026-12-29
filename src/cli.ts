#!/usr/bin/env node

import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { runInternalContextCommand } from "./commands/internal-context-cli.js";
import type { InternalContextPlatform } from "./commands/internal-context.js";
import { isPlatformId } from "./core/platform/registry.js";
import { exitOnBrokenPipe } from "./utils/broken-pipe.js";
import { maximumHookInputBytes, readBoundedInput } from "./utils/bounded-input.js";

/**
 * Returns a platform only for the fixed command shape emitted by Harnix's
 * global hooks. Other spellings keep using Commander in the regular CLI so
 * user-facing parsing and diagnostics remain unchanged.
 */
export function canonicalInternalContextPlatform(argv: readonly string[]): InternalContextPlatform | undefined {
  const args = argv.slice(2);
  if (args.length !== 3 || args[0] !== "context" || args[1] !== "--platform") return undefined;
  const platform = args[2];
  return isPlatformId(platform) ? platform : undefined;
}

/**
 * A hook host that writes the event payload but never closes the child's
 * stdin (observed with some Claude Code invocation paths) must not hang this
 * command forever; the hook's own timeout cannot save us from that because
 * the process would still be blocked reading, not merely slow.
 */
const contextHookStdinIdleTimeoutMs = 2_000;

export async function runEntrypoint(argv = process.argv): Promise<number> {
  const platform = canonicalInternalContextPlatform(argv);
  if (platform !== undefined) {
    try {
      const hookInput =
        process.stdin.isTTY === true
          ? ""
          : await readBoundedInput(process.stdin, maximumHookInputBytes, contextHookStdinIdleTimeoutMs);
      await runInternalContextCommand({ hookInput, platform, elapsedMs: () => process.uptime() * 1_000 });
    } catch {
      // The fixed command shape is emitted only by global hooks. A broken
      // stream or inaccessible cwd must not block a prompt in every workspace.
    }
    return 0;
  }

  const { runCli } = await import("./cli-program.js");
  return runCli(argv);
}

if (isCliEntryPoint()) {
  exitOnBrokenPipe(process.stdout);
  exitOnBrokenPipe(process.stderr);
  process.exitCode = await runEntrypoint();
}

function isCliEntryPoint(): boolean {
  const entryPath = process.argv[1];
  if (entryPath === undefined) return false;
  try {
    return realpathSync(entryPath) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}
