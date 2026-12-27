import type { Command } from "commander";

import { DEFAULT_LEFTOVERS_LIMIT, runLeftovers } from "./commands/leftovers.js";

function parseCount(flag: string, value: string | undefined, maximum: number): number | undefined {
  if (value === undefined) return undefined;
  const count = Number(value);
  if (!/^\d+$/u.test(value) || count < 1 || count > maximum)
    throw new Error(`${flag} must be an integer between 1 and ${maximum}.`);
  return count;
}

export function registerLeftoversCommand(program: Command): void {
  program
    .command("leftovers")
    .description("Answer 'what is left?': open tasks, owed work, unproven checks and Git changes not yet saved")
    .option("--days <count>", "Only what tasks completed in the last days left behind (1-3650, default: all)")
    .option("--limit <count>", `Maximum items per group (1-100, default ${DEFAULT_LEFTOVERS_LIMIT})`)
    .option("--include-done", "List the items already marked as done too")
    .option("--done <ref...>", "Mark these items as done; needs --note")
    .option("--note <text>", "With --done: the evidence that it is done (3-500 characters)")
    .option("--reopen <ref...>", "List these items again")
    .action(
      async (options: {
        days?: string;
        limit?: string;
        includeDone?: boolean;
        done?: string[];
        note?: string;
        reopen?: string[];
      }) => {
        const result = await runLeftovers(process.cwd(), {
          ...options,
          days: parseCount("--days", options.days, 3650),
          limit: parseCount("--limit", options.limit, 100),
        });
        process.stdout.write(`${JSON.stringify(result)}\n`);
      },
    );
}
