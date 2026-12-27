/** A comment or a string: `open` and `close` characters stay (the quotes), the rest is blanked. */
export interface Token {
  end: number;
  open: number;
  close: number;
  complete: boolean;
}

export function untilLineEnd(text: string, from: number): number {
  const end = text.indexOf("\n", from);
  return end < 0 ? text.length : end;
}

export const comment = (end: number, complete = true): Token => ({ end, open: 0, close: 0, complete });

/** From `start` to just after `mark`, which is looked for from `from`. */
export function until(text: string, from: number, mark: string, open: number): Token {
  const at = text.indexOf(mark, from);
  if (at < 0) return { end: text.length, open, close: 0, complete: false };
  return { end: at + mark.length, open, close: open === 0 ? 0 : mark.length, complete: true };
}

/** A quoted string with backslash escapes; one that must end on its line stops there, as the compiler would. */
export function quoted(text: string, start: number, quote: string, multiline: boolean): Token {
  for (let index = start + 1; index < text.length; index += 1) {
    const character = text[index];
    if (character === "\\") {
      if (text[index + 1] === "\r" && text[index + 2] === "\n") index += 1;
      index += 1;
    } else if (character === quote) return { end: index + 1, open: 1, close: 1, complete: true };
    else if (character === "\n" && !multiline) return { end: index, open: 1, close: 0, complete: true };
  }
  return { end: text.length, open: 1, close: 0, complete: !multiline };
}

export const blockComment = (text: string, at: number): Token => until(text, at + 2, "*/", 0);
