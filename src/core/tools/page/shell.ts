import { createHash } from "node:crypto";

import { escapeHtml } from "src/core/tools/page/markdown.js";

export interface PageParts {
  title: string;
  /** Names the saved state of this page in the browser; never a path. */
  key: string;
  style: string;
  script: string;
  /** HTML that is already escaped. */
  body: string;
  /** Adds sources, and replaces the hash of the style for a page that embeds mock-ups with their own styles. */
  policy?: { style?: string; more: readonly string[] };
}

const hashOf = (text: string): string => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

/** One self-contained file: nothing is loaded from anywhere and only the packaged script runs. */
export function renderPage(parts: PageParts): string {
  const policy = [
    "default-src 'none'",
    `script-src ${hashOf(parts.script)}`,
    `style-src ${parts.policy?.style ?? hashOf(parts.style)}`,
    "base-uri 'none'",
    "form-action 'none'",
    ...(parts.policy?.more ?? []),
  ].join("; ");
  const title = escapeHtml(parts.title);
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${title}</title>
<style>${parts.style}</style>
</head>
<body data-key="${escapeHtml(parts.key)}" data-title="${title}">
${parts.body}
<script>${parts.script}</script>
</body>
</html>
`;
}

/** Where the copied text goes when the browser refuses the clipboard, and what happened. */
export const COPY_FALLBACK = `<p id="copy-status" role="status"></p>
<textarea id="copy-box" rows="8" readonly hidden aria-label="Nội dung để chép tay"></textarea>`;

export const BASE_STYLE = `
:root{color-scheme:light dark;--bg:#fff;--fg:#1c2024;--soft:#5b6470;--line:#d9dde3;--panel:#f5f7f9;--accent:#1f5fbf;--on-accent:#fff;--add:#e3f5e6;--del:#fde8e7;--hunk:#eaf0f9}
@media (prefers-color-scheme:dark){:root{--bg:#15181c;--fg:#e4e7eb;--soft:#9da7b3;--line:#333a42;--panel:#1d2126;--accent:#7eb0ff;--on-accent:#10141a;--add:#17341f;--del:#411f20;--hunk:#1f2a3a}}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,sans-serif}
code,pre,textarea{font-family:ui-monospace,Consolas,Menlo,monospace}
a{color:var(--accent)}
button{font:inherit;font-size:.875rem;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:.25rem .65rem;cursor:pointer}
button:hover{border-color:var(--accent)}
button:focus-visible,textarea:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
button:disabled{opacity:.5;cursor:not-allowed}
button.main{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
textarea{width:100%;font-size:.875rem;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:.5rem}
h1{font-size:1.5rem;line-height:1.3;margin:0 0 .5rem;text-wrap:balance}
.soft{color:var(--soft);font-size:.875rem}
`;

export const REVIEW_STYLE = `${BASE_STYLE}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 21rem;min-height:100vh}
main{padding:1.5rem 2rem 4rem;min-width:0;overflow-wrap:anywhere}
main>section{margin-top:2.5rem}
h2{font-size:1.25rem;border-bottom:1px solid var(--line);padding-bottom:.35rem}
h3,h4,h5,h6{line-height:1.35;margin:1.5rem 0 .5rem}
.doc{max-width:78ch}
.doc .add{opacity:.35;padding:0 .45rem;font-weight:400;font-size:.75rem}
.doc :hover>.add,.doc .add:focus{opacity:1}
.doc code{background:var(--panel);border-radius:4px;padding:.1em .3em;font-size:.875em;overflow-wrap:anywhere}
.doc pre{background:var(--panel);border-radius:6px;padding:.75rem 1rem;overflow:auto}
.doc pre code{background:none;padding:0}
.doc blockquote{margin:1rem 0;padding-left:1rem;border-left:2px solid var(--line);color:var(--soft)}
.scroll{overflow-x:auto}
table.md{border-collapse:collapse;font-size:.9375rem}
.md th,.md td{border:1px solid var(--line);padding:.35rem .6rem;text-align:left;vertical-align:top}
nav ul{columns:2;padding-left:1.1rem;font-size:.875rem}
nav a{overflow-wrap:anywhere}
details.file{border:1px solid var(--line);border-radius:6px;margin:.75rem 0;overflow:hidden}
.file>summary{cursor:pointer;background:var(--panel);padding:.45rem .75rem;overflow-wrap:anywhere;font-size:.875rem}
.note{margin:.6rem .75rem;font-size:.875rem;color:var(--soft)}
table.diff{border-collapse:collapse;width:100%;font:.8125rem/1.5 ui-monospace,Consolas,Menlo,monospace}
.diff td{padding:0 .5rem;white-space:pre;vertical-align:top}
.diff td:first-child{width:1%;text-align:right}
.diff .n{border:0;background:none;padding:0 .25rem;font:inherit;color:var(--soft)}
.diff .n:hover{color:var(--accent);text-decoration:underline}
.a{background:var(--add)}.d{background:var(--del)}.h{background:var(--hunk);color:var(--soft)}
.a td:last-child::before{content:"+ "}.d td:last-child::before{content:"- "}.s td:last-child::before{content:"  "}
aside{position:sticky;top:0;height:100vh;overflow:auto;border-left:1px solid var(--line);background:var(--panel);padding:1.25rem}
aside h2{margin:0 0 .5rem;font-size:1.0625rem;border:0;padding:0}
aside ol{padding-left:1.2rem}aside li{margin-bottom:1rem}
aside li p{margin:.25rem 0 .4rem;white-space:pre-wrap;overflow-wrap:anywhere}
aside li button{margin-right:.35rem}
aside code{overflow-wrap:anywhere;font-size:.8125rem}
.shot{margin:1.5rem 0}
.shot figcaption{margin-bottom:.5rem;font-size:.875rem;overflow-wrap:anywhere}
.frame{position:relative;display:inline-block;max-width:100%;vertical-align:top;cursor:crosshair;outline:1px solid var(--line)}
.frame:focus-visible{outline:2px solid var(--accent)}
.frame img{display:block;max-width:100%;height:auto}
.pin{position:absolute;transform:translate(-50%,-50%);min-width:1.75rem;height:1.75rem;padding:0 .3rem;border:2px solid var(--on-accent);border-radius:1rem;background:var(--accent);color:var(--on-accent);font-weight:600;line-height:1}
.pin.aim{pointer-events:none;opacity:.75}
#composer{margin:1rem 0;display:grid;gap:.5rem}
#composer div{display:flex;gap:.5rem}
@media (max-width:60rem){.layout{display:block}main{padding:1rem 1rem 55vh}aside{position:fixed;inset:auto 0 0;height:auto;max-height:50vh;border:0;border-top:1px solid var(--line)}nav ul{columns:1}}
@media print{aside,.add{display:none}.layout{display:block}}
`;

export const COMPARE_STYLE = `${BASE_STYLE}
main{padding:1.5rem 2rem 14rem}
.bar{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:1rem 0}
button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
#options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));gap:1.5rem}
#options.alone{grid-template-columns:minmax(0,1fr)}
.option{min-width:0;margin:0;border:0;padding:0}
.option header{display:flex;justify-content:space-between;align-items:center;gap:.75rem;margin-bottom:.5rem}
.option label{font-weight:600;cursor:pointer;overflow-wrap:anywhere}
.stage{overflow:hidden;border:1px solid var(--line);border-radius:6px;background:#fff}
.option:has(input:checked) .stage{outline:3px solid var(--accent);outline-offset:1px}
.stage iframe{display:block;border:0;transform-origin:0 0;background:#fff}
.stage img{display:block;width:100%;height:auto;margin:0 auto}
footer{position:fixed;inset:auto 0 0;background:var(--panel);border-top:1px solid var(--line);padding:1rem 2rem;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.5rem 1rem;align-items:end}
footer label{font-size:.875rem}
footer p,footer #copy-box{grid-column:1/-1;margin:0}
@media (max-width:40rem){main{padding:1rem 1rem 16rem}footer{padding:.75rem 1rem;grid-template-columns:minmax(0,1fr)}}
`;
