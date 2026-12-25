import type { ToolDefinition } from "src/core/tools/types.js";

/** A script-kind tool; its code is `src/tools-scripts/browser.mjs`, packaged as `dist/tools/browser.mjs`. */
export const BROWSER_TOOL: ToolDefinition = {
  name: "browser",
  kind: "script",
  summary:
    "Drives Chrome or Edge with Playwright for pages that need a login: login, text, shot and eval (http and https only).",
  requires: ["playwright"],
  details: {
    example: "harnix tool browser text http://localhost:4173/ --sel h1",
    format:
      "browser <login|text|shot|eval> <URL> [expression]; http and https only. Needs the Node package playwright (see requirements). login saves a session below the working directory; for pages without a login prefer e2e-all.",
    exitCodes: "0 done, 1 the page or expression failed, 2 usage error or playwright not found.",
  },
  timeoutMs: 12 * 60 * 1000,
  args: [
    {
      name: "<command>",
      type: "positional",
      required: true,
      description: "login, text, shot or eval; then the URL, then (eval) the expression.",
    },
    { name: "[url]", type: "positional", description: "The page to open." },
    { name: "[value]", type: "positional", description: "eval: the expression to run." },
    { name: "--sel", type: "string", description: "text: CSS selector whose matches are listed." },
    { name: "--rows", type: "string", description: "text: most matches listed (default 20)." },
    { name: "--max", type: "string", description: "text: most characters of page text (default 4000)." },
    { name: "--wait", type: "string", description: "Milliseconds to wait after load (default 5000)." },
    { name: "--out", type: "string", description: "shot: the PNG file to write, inside the working directory." },
    {
      name: "--profile",
      type: "string",
      description: "Profile directory inside the working directory (default .browser-profile).",
    },
    { name: "--browser", type: "string", description: "chrome, msedge or chromium." },
    { name: "--show", type: "boolean", description: "Show the window." },
    { name: "--no-profile", type: "boolean", description: "Use a temporary session; nothing is saved." },
    { name: "--raw", type: "boolean", description: "Do not mask sensitive data (local viewing only)." },
  ],
};
