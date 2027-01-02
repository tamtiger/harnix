import type { ToolDefinition } from "src/core/tools/types.js";

/** A script-kind tool; its code is `src/tools-scripts/browser.mjs`, packaged as `dist/tools/browser.mjs`. */
export const BROWSER_TOOL: ToolDefinition = {
  name: "browser",
  kind: "script",
  summary:
    "Drives Chrome or Edge with Playwright: check a page at desktop and phone sizes, or login, text, shot and eval (http and https only).",
  requires: ["playwright"],
  flagHiddenCharacters: true,
  details: {
    example: "harnix tool browser check http://localhost:4173/ --out .harnix/tmp/shots",
    format:
      "browser <check|login|text|shot|eval> <URL> [expression]; http and https only. check opens the page at 1440x900, 1366x768 and 390x844, saves one screenshot per size and lists per size: errors (uncaught JavaScript), bad (responses of 400 and above), brokenImages and overflow (the page scrolls sideways, with the elements that cause it); open the screenshots too, looks are not measured. Needs the Node package playwright (see requirements). login saves a session below the working directory; for pages without a login prefer e2e-all.",
    exitCodes:
      "0 done, 1 the page or expression failed or check found a problem, 2 usage error or playwright not found.",
  },
  timeoutMs: 12 * 60 * 1000,
  args: [
    {
      name: "<command>",
      type: "positional",
      required: true,
      description: "check, login, text, shot or eval; then the URL, then (eval) the expression.",
    },
    { name: "[url]", type: "positional", description: "The page to open." },
    { name: "[value]", type: "positional", description: "eval: the expression to run." },
    { name: "--sel", type: "string", description: "text: CSS selector whose matches are listed." },
    { name: "--rows", type: "string", description: "text: most matches listed (default 20)." },
    { name: "--max", type: "string", description: "text: most characters of page text (default 4000)." },
    {
      name: "--wait",
      type: "string",
      description: "Milliseconds to wait after load (default 5000); for check the longest wait.",
    },
    {
      name: "--out",
      type: "string",
      description: "shot: the PNG file; check: the directory; inside the working directory.",
    },
    {
      name: "--viewport",
      type: "string",
      repeatable: true,
      description: "check: a window size such as 390x844 instead of the three defaults; repeatable.",
    },
    {
      name: "--until",
      type: "string",
      description: "check: wait until this CSS selector is visible (default limit 15000 ms).",
    },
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
