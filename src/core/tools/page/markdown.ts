/**
 * A small Markdown renderer for pages Harnix writes: headings, lists, check boxes, tables, quotes, fenced code and
 * inline marks. The text is untrusted, so every character is escaped before a tag is added, raw HTML stays text and a
 * link is made only for `http`, `https` and an anchor of the same page.
 */

const ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/gu, (character) => ESCAPES[character]!);
}

export function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/gu, "") || "section"
  );
}

const MARKS =
  /`([^`\n]+)`|\*\*([^*\n]+)\*\*|\[([^[\]\n]{1,500})\]\(([^()\s]{1,2000})\)|(?<![\w*])\*(?!\s)([^*\n]+)(?<!\s)\*(?![\w*])/gu;

function safeHref(target: string, prefix: string): string | undefined {
  if (target.startsWith("#")) return `#${prefix}-${slug(target.slice(1))}`;
  try {
    const url = new URL(target);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function renderInline(text: string, prefix: string): string {
  let html = "";
  let last = 0;
  for (const match of text.matchAll(MARKS)) {
    const [whole, code, bold, label, target, italic] = match;
    html += escapeHtml(text.slice(last, match.index));
    last = match.index + whole.length;
    if (code !== undefined) html += `<code>${escapeHtml(code)}</code>`;
    else if (bold !== undefined) html += `<strong>${renderInline(bold, prefix)}</strong>`;
    else if (italic !== undefined) html += `<em>${renderInline(italic, prefix)}</em>`;
    else {
      const href = safeHref(target ?? "", prefix);
      const external = href?.startsWith("#") === true ? "" : ' target="_blank" rel="noopener noreferrer"';
      html +=
        href === undefined
          ? escapeHtml(whole)
          : `<a href="${escapeHtml(href)}"${external}>${escapeHtml(label ?? "")}</a>`;
    }
  }
  return html + escapeHtml(text.slice(last));
}

const FENCE = /^ {0,3}(`{3,}|~{3,})/u;
const HEADING = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/u;
const ITEM = /^(\s*)(?:[-*+]|\d{1,9}[.)])\s+(.*)$/u;
const ORDERED = /^\s*\d/u;
const RULE = /^ {0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/u;
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/u;

export interface MarkdownHeading {
  id: string;
  text: string;
  level: number;
}

export interface RenderedMarkdown {
  html: string;
  headings: MarkdownHeading[];
}

/** `prefix` keeps the ids of two documents on one page apart; `label` names the document in the ref of a heading. */
export function renderMarkdown(source: string, prefix: string, label: string): RenderedMarkdown {
  return new Renderer(source, prefix, label).render();
}

class Renderer {
  private readonly lines: string[];
  private readonly headings: MarkdownHeading[] = [];
  private readonly ids = new Set<string>();
  private index = 0;

  constructor(
    source: string,
    private readonly prefix: string,
    private readonly label: string,
  ) {
    this.lines = source.replace(/^\uFEFF/u, "").split(/\r?\n/u);
  }

  render(): RenderedMarkdown {
    const html: string[] = [];
    while (this.index < this.lines.length) html.push(this.block());
    return { html: html.filter((part) => part !== "").join("\n"), headings: this.headings };
  }

  private peek(offset = 0): string | undefined {
    return this.lines[this.index + offset];
  }

  private inline(text: string): string {
    return renderInline(text, this.prefix);
  }

  private block(): string {
    const line = this.peek()!;
    if (line.trim() === "") {
      this.index += 1;
      return "";
    }
    if (FENCE.test(line)) return this.fence(FENCE.exec(line)![1]!);
    const heading = HEADING.exec(line);
    if (heading !== null) {
      this.index += 1;
      return this.heading(heading[1]!.length, heading[2]!);
    }
    if (RULE.test(line)) {
      this.index += 1;
      return "<hr>";
    }
    if (line.trimStart().startsWith(">")) return this.quote();
    if (ITEM.test(line)) return this.list();
    if (line.includes("|") && this.peek(1)?.includes("|") === true && TABLE_RULE.test(this.peek(1)!))
      return this.table();
    return this.paragraph();
  }

  private fence(mark: string): string {
    const body: string[] = [];
    // The code of a block that is indented with its list item starts where the block starts.
    const indent = new RegExp(`^[ \\t]{0,${/^\s*/u.exec(this.peek()!)![0].length}}`, "u");
    this.index += 1;
    while (this.peek() !== undefined && !this.peek()!.trim().startsWith(mark)) {
      body.push(this.peek()!.replace(indent, ""));
      this.index += 1;
    }
    this.index += 1;
    return `<pre><code>${escapeHtml(body.join("\n"))}</code></pre>`;
  }

  private heading(level: number, text: string): string {
    const base = `${this.prefix}-${slug(text)}`;
    let id = base;
    for (let copy = 2; this.ids.has(id); copy += 1) id = `${base}-${copy}`;
    this.ids.add(id);
    const plain = text.replace(/[`*]/gu, "");
    this.headings.push({ id, text: plain, level });
    const tag = `h${Math.min(level + 2, 6)}`;
    const ref = escapeHtml(`${this.label} › ${plain}`);
    return `<${tag} id="${escapeHtml(id)}">${this.inline(text)} <button type="button" class="add" data-ref="${ref}">Góp ý</button></${tag}>`;
  }

  private quote(): string {
    const body: string[] = [];
    while (this.peek()?.trimStart().startsWith(">") === true) {
      body.push(this.peek()!.trimStart().replace(/^>\s?/u, ""));
      this.index += 1;
    }
    return `<blockquote><p>${this.inline(body.join(" "))}</p></blockquote>`;
  }

  /** A list and what is indented below its items; a deeper indent opens a nested list, a blank line does not end it. */
  private list(): string {
    const first = ITEM.exec(this.peek()!)!;
    const indent = first[1]!.length;
    const ordered = ORDERED.test(this.peek()!);
    const start = Number.parseInt(this.peek()!.trim(), 10);
    const items: string[] = [];
    while (this.peek() !== undefined) {
      const blanks = this.blankLines();
      const line = this.peek(blanks);
      if (line === undefined) break;
      const item = ITEM.exec(line);
      const depth = /^\s*/u.exec(line)![0].length;
      const nested = items.length > 0 && depth > indent + 1;
      const sibling = item !== null && !nested && depth >= indent && ORDERED.test(line) === ordered;
      if (!nested && !sibling) break;
      this.index += blanks;
      if (nested) items.push(`${items.pop()!}${this.nested(item !== null, blanks > 0)}`);
      else {
        this.index += 1;
        items.push(this.item(item![2]!));
      }
    }
    const tag = ordered ? "ol" : "ul";
    const from = ordered && start > 1 ? ` start="${start}"` : "";
    return `<${tag}${from}>${items.map((text) => `<li>${text}</li>`).join("")}</${tag}>`;
  }

  private blankLines(): number {
    let count = 0;
    while (this.peek(count)?.trim() === "") count += 1;
    return count;
  }

  /** What stands below an item: a list, a code block, a new paragraph or the rest of its text. */
  private nested(isItem: boolean, afterBlank: boolean): string {
    if (isItem) return this.list();
    const line = this.peek()!.trim();
    const mark = FENCE.exec(line)?.[1];
    if (mark !== undefined) return this.fence(mark);
    this.index += 1;
    return afterBlank ? `<p>${this.inline(line)}</p>` : ` ${this.inline(line)}`;
  }

  private item(text: string): string {
    const box = /^\[([ xX])\]\s+(.*)$/u.exec(text);
    if (box === null) return this.inline(text);
    const checked = box[1] === " " ? "" : " checked";
    return `<input type="checkbox" disabled${checked}> ${this.inline(box[2]!)}`;
  }

  private table(): string {
    const row = (line: string, tag: "td" | "th"): string => {
      const cells = splitCells(line).map((cell) => `<${tag}>${this.inline(cell)}</${tag}>`);
      return `<tr>${cells.join("")}</tr>`;
    };
    const head = row(this.peek()!, "th");
    this.index += 2;
    const body: string[] = [];
    while (this.peek()?.includes("|") === true) {
      body.push(row(this.peek()!, "td"));
      this.index += 1;
    }
    return `<div class="scroll"><table class="md"><thead>${head}</thead><tbody>${body.join("")}</tbody></table></div>`;
  }

  private paragraph(): string {
    const body: string[] = [];
    do {
      body.push(this.peek()!.trim());
      this.index += 1;
    } while (this.peek() !== undefined && !this.startsBlock(this.peek()!));
    return `<p>${this.inline(body.join(" "))}</p>`;
  }

  private startsBlock(line: string): boolean {
    return (
      line.trim() === "" ||
      FENCE.test(line) ||
      HEADING.test(line) ||
      RULE.test(line) ||
      ITEM.test(line) ||
      line.trimStart().startsWith(">")
    );
  }
}

/** Cells of a table row; an escaped pipe and a pipe inside a code span stay in their cell. */
function splitCells(line: string): string[] {
  const inner = line
    .trim()
    .replace(/^\|/u, "")
    .replace(/(?<!\\)\|$/u, "");
  const cells = [""];
  let code = false;
  for (let index = 0; index < inner.length; index += 1) {
    const character = inner[index]!;
    if (character === "\\" && inner[index + 1] === "|") {
      cells[cells.length - 1] += "|";
      index += 1;
    } else if (character === "|" && !code) cells.push("");
    else {
      if (character === "`") code = !code;
      cells[cells.length - 1] += character;
    }
  }
  return cells.map((cell) => cell.trim());
}
