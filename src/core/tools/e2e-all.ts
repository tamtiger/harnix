import type { ToolDefinition } from "src/core/tools/types.js";

/** A script-kind tool; its code is `src/tools-scripts/e2e-all.mjs`, which runs scripts through the browser script. */
export const E2E_ALL_TOOL: ToolDefinition = {
  name: "e2e-all",
  kind: "script",
  summary: "Runs every e2e script of a directory in a real browser (no saved login) and summarizes pass and fail.",
  requires: ["playwright"],
  timeoutMs: 30 * 60 * 1000,
  args: [
    {
      name: "--dir",
      type: "string",
      required: true,
      description: "Directory of e2e scripts, inside the working directory.",
    },
    { name: "--only", type: "string", description: "Comma-separated script names to run." },
    { name: "--helpers", type: "string", description: "Comma-separated helper files to skip." },
    { name: "--timeout", type: "string", description: "Seconds allowed per script (default 600)." },
  ],
};
