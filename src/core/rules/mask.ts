import { JavaScriptReader } from "src/core/rules/mask-javascript.js";
import { blockComment, comment, quoted, until, untilLineEnd, type Token } from "src/core/rules/mask-token.js";

/**
 * Source text of the same length and lines with every comment and the inside of every string blanked, so a pattern for an
 * import never reads one out of a comment or a string. `complete` is false when a comment or a string never ends: what
 * follows it was not read as code, so the file cannot be called clean.
 */
export interface MaskedSource {
  code: string;
  complete: boolean;
}

export type Language = "javascript" | "jsx" | "component" | "csharp" | "python" | "php";

/** By UTF-16 unit, not by character: an emoji must leave as many blanks as it took, or every position after it moves. */
const blank = (text: string): string => text.replace(/[^\r\n]/g, " ");

function csharpToken(text: string, at: number): Token | undefined {
  if (text.startsWith("//", at)) return comment(untilLineEnd(text, at));
  if (text.startsWith("/*", at)) return blockComment(text, at);
  const character = text[at];
  if (character === "'") return quoted(text, at, "'", false);
  if (character !== '"') return undefined;
  const raw = /^"{3,}/u.exec(text.slice(at, at + 32))?.[0];
  if (raw !== undefined) return until(text, at + raw.length, raw, raw.length);
  const verbatim = text[at - 1] === "@" || (text[at - 1] === "$" && text[at - 2] === "@");
  if (!verbatim) return quoted(text, at, '"', false);
  for (let index = at + 1; index < text.length; index += 1) {
    if (text[index] !== '"') continue;
    if (text[index + 1] !== '"') return { end: index + 1, open: 1, close: 1, complete: true };
    index += 1;
  }
  return { end: text.length, open: 1, close: 0, complete: false };
}

function pythonToken(text: string, at: number): Token | undefined {
  const character = text[at];
  if (character === "#") return comment(untilLineEnd(text, at));
  if (character !== '"' && character !== "'") return undefined;
  const triple = character.repeat(3);
  if (!text.startsWith(triple, at)) return quoted(text, at, character, false);
  for (let index = at + 3; index < text.length; index += 1) {
    if (text[index] === "\\") index += 1;
    else if (text.startsWith(triple, index)) return { end: index + 3, open: 3, close: 3, complete: true };
  }
  return { end: text.length, open: 3, close: 0, complete: false };
}

const HEREDOC = /^<<<[ \t]*(["']?)([A-Za-z_]\w*)\1\r?\n/u;

function phpToken(text: string, at: number): Token | undefined {
  const character = text[at];
  if (text.startsWith("?>", at)) {
    // Back to HTML until the next opening tag; the end of the file is a normal place to stop.
    const next = /<\?(?:php\b|=)?/giu;
    next.lastIndex = at + 2;
    const open = next.exec(text);
    return comment(open === null ? text.length : open.index + open[0].length);
  }
  if (text.startsWith("//", at) || (character === "#" && text[at + 1] !== "[")) {
    const line = untilLineEnd(text, at);
    const close = text.indexOf("?>", at);
    return comment(close >= 0 && close < line ? close : line);
  }
  if (text.startsWith("/*", at)) return blockComment(text, at);
  if (character === '"' || character === "'" || character === "`") return quoted(text, at, character, true);
  if (character !== "<") return undefined;
  const heredoc = HEREDOC.exec(text.slice(at, at + 200));
  if (heredoc === null) return undefined;
  const end = new RegExp(`^[ \\t]*${heredoc[2]!}\\b`, "gmu");
  end.lastIndex = at + heredoc[0].length;
  const close = end.exec(text);
  return close === null ? comment(text.length, false) : comment(close.index + close[0].length);
}

function maskTokens(text: string, from: number, read: (text: string, at: number) => Token | undefined): MaskedSource {
  const parts: string[] = [blank(text.slice(0, from))];
  let complete = true;
  let kept = from;
  let index = from;
  while (index < text.length) {
    const token = read(text, index);
    if (token === undefined) {
      index += 1;
      continue;
    }
    parts.push(text.slice(kept, index + token.open), blank(text.slice(index + token.open, token.end - token.close)));
    kept = token.end - token.close;
    index = Math.max(token.end, index + 1);
    complete &&= token.complete;
  }
  parts.push(text.slice(kept));
  return { code: parts.join(""), complete };
}

/** A Vue or Svelte file with everything outside its `<script>` blocks blanked. */
function onlyScripts(text: string): string {
  const parts: string[] = [];
  let cursor = 0;
  for (const match of text.matchAll(/<script\b[^>]{0,2000}>/giu)) {
    const start = match.index + match[0].length;
    if (start < cursor) continue;
    const close = text.indexOf("</script", start);
    const end = close < 0 ? text.length : close;
    parts.push(blank(text.slice(cursor, start)), text.slice(start, end));
    cursor = end;
  }
  parts.push(blank(text.slice(cursor)));
  return parts.join("");
}

export function maskSource(text: string, language: Language): MaskedSource {
  if (language === "csharp") return maskTokens(text, 0, csharpToken);
  if (language === "python") return maskTokens(text, 0, pythonToken);
  if (language === "php") {
    const open = /<\?(?:php\b|=)?/iu.exec(text);
    return open === null
      ? { code: blank(text), complete: true }
      : maskTokens(text, open.index + open[0].length, phpToken);
  }
  const reader = new JavaScriptReader(language === "jsx");
  const masked = maskTokens(language === "component" ? onlyScripts(text) : text, 0, reader.read);
  return { code: masked.code, complete: masked.complete && reader.finished };
}
