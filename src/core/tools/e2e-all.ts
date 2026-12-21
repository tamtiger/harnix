import type { ToolDefinition } from "src/core/tools/types.js";

/** A script-kind tool; its code is `src/tools-scripts/e2e-all.mjs`, which runs scripts through the browser script. */
export const E2E_ALL_TOOL: ToolDefinition = {
  name: "e2e-all",
  kind: "script",
  summary: "Runs every e2e script of a directory in a real browser (no saved login) and summarizes pass and fail.",
  requires: ["playwright"],
  details: {
    example: 'harnix tool with-server --server "npm run preview" --port 4173 -- harnix tool e2e-all --dir e2e',
    format:
      "Each .mjs file in --dir exports default async ({ page, ctx, open, args }) and throws to fail; helper files go in --helpers. Needs the Node package playwright (see requirements); a Python Playwright does not count. It does not build or start your app: build first and start the server with with-server.",
    exitCodes: "0 every script passed, 1 some failed, 2 usage error or playwright not found.",
  },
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
