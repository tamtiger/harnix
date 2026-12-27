import { blockComment, comment, quoted, untilLineEnd, type Token } from "src/core/rules/mask-token.js";

/** After these an expression starts, so a slash opens a regular expression and `<` opens an element. */
const EXPRESSION_AFTER =
  /(?:^|[(,=:[!&|?{};+\-*%~^<>]|(?<![.\w$])(?:return|typeof|case|in|of|delete|void|throw|new|do|else|yield|await|default))$/u;
/** The parenthesis after these holds a condition, and a statement follows it. */
const CONTROL = /(?<![.\w$])(?:if|while|for|with)$/u;

/** The end of a regular expression literal; a slash that does not end on its line is a division. */
function regexEnd(text: string, at: number): number | undefined {
  let inClass = false;
  for (let index = at + 1; index < text.length; index += 1) {
    const character = text[index];
    if (character === "\n") return undefined;
    if (character === "\\") index += 1;
    else if (character === "[") inClass = true;
    else if (character === "]") inClass = false;
    else if (character === "/" && !inClass) return index + 1;
  }
  return undefined;
}

/** Code inside `${}` or a JSX `{}`, the inside of a JSX tag, or the text between JSX tags. */
type Context =
  { kind: "template" | "container"; braces: number } | { kind: "tag"; closing: boolean } | { kind: "children" };

/** JavaScript needs memory: templates and JSX hold code, which may hold another template or element. */
export class JavaScriptReader {
  private readonly contexts: Context[] = [];
  /** For each open parenthesis, whether it holds the condition of a statement. */
  private readonly parentheses: boolean[] = [];
  /** The last few characters of code, to tell where an expression may start. */
  private before = "";
  private afterCondition = false;

  constructor(private readonly jsx: boolean) {}

  /** False when a template or an element never ends. */
  get finished(): boolean {
    return this.contexts.length === 0;
  }

  read = (text: string, at: number): Token | undefined => {
    const context = this.contexts.at(-1);
    if (context?.kind === "children") return this.children(text, at);
    if (context?.kind === "tag") return this.tag(text, at, context);
    const read = this.code(text, at, context);
    if (read === undefined) this.remember(text[at]!);
    // A statement follows a condition, so what comes next is at the start of an expression.
    if (this.afterCondition) this.before = ";";
    this.afterCondition = false;
    if (read === undefined) return undefined;
    if (read.open > 0) this.before = '"';
    return read;
  };

  private remember(character: string): void {
    if (/\S/u.test(character)) this.before = (this.before + character).slice(-12);
    else if (/\w$/u.test(this.before)) this.before += " ";
  }

  private expressionStarts(): boolean {
    const before = this.before.trimEnd();
    return !/(?:\+\+|--)$/u.test(before) && EXPRESSION_AFTER.test(before);
  }

  private code(text: string, at: number, context: { kind: string; braces: number } | undefined): Token | undefined {
    const character = text[at]!;
    switch (character) {
      case "/":
        return this.slash(text, at);
      case '"':
      case "'":
        return quoted(text, at, character, false);
      case "`":
        return this.template(text, at);
      case "<":
        if (this.jsx && this.expressionStarts() && isElement(text, at))
          this.contexts.push({ kind: "tag", closing: false });
        return undefined;
      case "(":
        this.parentheses.push(CONTROL.test(this.before.trimEnd()));
        return undefined;
      case ")":
        this.afterCondition = this.parentheses.pop() === true;
        return undefined;
      case "{":
        if (context !== undefined) context.braces += 1;
        return undefined;
      case "}":
        return context === undefined ? undefined : this.closeBrace(text, at, context);
      default:
        return undefined;
    }
  }

  private slash(text: string, at: number): Token | undefined {
    if (text[at + 1] === "/") return comment(untilLineEnd(text, at));
    if (text[at + 1] === "*") return blockComment(text, at);
    const end = this.expressionStarts() ? regexEnd(text, at) : undefined;
    return end === undefined ? undefined : { end, open: 1, close: 1, complete: true };
  }

  private closeBrace(text: string, at: number, context: { kind: string; braces: number }): Token | undefined {
    if (context.braces > 0) {
      context.braces -= 1;
      return undefined;
    }
    this.contexts.pop();
    return context.kind === "template" ? this.template(text, at) : undefined;
  }

  /** The text of a template from its opening character (a backtick or the brace that ends an expression). */
  private template(text: string, at: number): Token {
    for (let index = at + 1; index < text.length; index += 1) {
      if (text[index] === "\\") index += 1;
      else if (text[index] === "`") return { end: index + 1, open: 1, close: 1, complete: true };
      else if (text[index] === "$" && text[index + 1] === "{") {
        this.openCode("template");
        return { end: index + 2, open: 1, close: 2, complete: true };
      }
    }
    return { end: text.length, open: 1, close: 0, complete: false };
  }

  private openCode(kind: "template" | "container"): void {
    this.contexts.push({ kind, braces: 0 });
    this.before = "{";
  }

  /** Text between tags is not code: an apostrophe or a slash there means nothing. */
  private children(text: string, at: number): Token | undefined {
    let end = at;
    while (end < text.length && text[end] !== "<" && text[end] !== "{") end += 1;
    if (end > at) return comment(end);
    if (text[at] === "{") this.openCode("container");
    else this.contexts.push({ kind: "tag", closing: text[at + 1] === "/" });
    return undefined;
  }

  private tag(text: string, at: number, context: { closing: boolean }): Token | undefined {
    const character = text[at]!;
    if (character === '"' || character === "'") {
      const end = text.indexOf(character, at + 1);
      return end < 0
        ? { end: text.length, open: 1, close: 0, complete: false }
        : { end: end + 1, open: 1, close: 1, complete: true };
    }
    if (text.startsWith("/*", at)) return blockComment(text, at);
    if (text.startsWith("//", at)) return comment(untilLineEnd(text, at));
    if (character === "{") this.openCode("container");
    if (character !== ">" || text[at - 1] === "=") return undefined;
    this.contexts.pop();
    if (context.closing) this.contexts.pop();
    else if (text[at - 1] !== "/") this.contexts.push({ kind: "children" });
    this.before = '"';
    return undefined;
  }
}

/** `<div`, `<A.B` or `<>`, but not the type parameters of an arrow function (`<T,>(x)`, `<T extends U>(x)`). */
function isElement(text: string, at: number): boolean {
  const ahead = text.slice(at + 1, at + 120);
  return /^(?:>|[A-Za-z_$])/u.test(ahead) && !/^(?:const\s+)?[\w$]+\s*(?:,|=[^{"']|extends\s+[^=\s>/])/u.test(ahead);
}
