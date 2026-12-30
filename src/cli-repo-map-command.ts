import { type Command } from "commander";

import { runRepoMapCommand } from "./commands/repo-map-internal.js";
import { type RepoMapCliOptions } from "./cli-helpers.js";

/** The `repo-map` command and its options; every mode prints one line of JSON. */
export function registerRepoMapCommand(program: Command): void {
  program
    .command("repo-map")
    .description("Query the structural repository map, or rebuild it with --refresh")
    .option("--query <text>", "Search the structural repository map")
    .option("--impact <path>", "Show cached dependency impact for an exact path")
    .option("--tests <path>", "Show affected test files for an exact path")
    .option(
      "--context <path>",
      "Outline, dependents and tests of one file in a single result (--limit 1-20, default 10)",
    )
    .option(
      "--changed <range>",
      "Files that differ from a ref (<base>) or between two refs (<base>..<head>), with the symbols each change touches",
    )
    .option("--outline <path>", "Show structural symbol outline and line spans for an exact path")
    .option("--refs <symbol>", "Find bounded symbol references across the repository map")
    .option("--symbol <name>", "Filter symbols by name when using --outline")
    .option("--ref <git-ref>", "Read --refs or --outline at another Git ref, such as origin/main, without a checkout")
    .option("--body", "Include the source lines of the matched symbol (with --outline and --symbol)")
    .option("--path <path>", "Scope symbol reference lookup to a file and its dependents when using --refs")
    .option("--limit <count>", "Maximum results (1-20, default 20; 1-50 for --outline)")
    .option(
      "--offset <count>",
      "Results to skip, to list the next page of --refs, --outline or --changed (the nextOffset of the last page)",
    )
    .option("--depth <count>", "Reverse-dependent traversal depth for --impact or --context (1-3, default 2)")
    .option(
      "--format <format>",
      "Output is always one line of JSON; --format compact makes the entries shorter strings (outline also for --query)",
    )
    .option("--events", "Generate cross-service event matrix of publishers and subscribers by topic")
    .option("--workspace [path]", "Index and query across sub-repositories in a workspace")
    .option("--source-only", "Leave documentation, manifest and config files out of --query results")
    .option("--cached", "Use the cached map as it is: skip the freshness check and the automatic refresh")
    .option("--refresh", "Rebuild the structural repository map (with --workspace, every sub-repository)")
    .action(async (options: RepoMapCliOptions) => {
      process.stdout.write(`${JSON.stringify(await runRepoMapCommand(process.cwd(), options))}\n`);
    });
}
