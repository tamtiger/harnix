#!/usr/bin/env node
// Forwarding entry: this script was renamed to audit-agent-usage.mjs (2.41.1). It runs the same audit.
import { main } from "./audit-agent-usage.mjs";

export { main };

if (process.argv[1] !== undefined && /audit-skill-usage\.mjs$/u.test(process.argv[1].split("\\").join("/"))) {
  process.stderr.write("notice: audit-skill-usage.mjs was renamed to audit-agent-usage.mjs\n");
  process.exitCode = main();
}
