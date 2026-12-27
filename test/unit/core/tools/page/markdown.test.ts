import { describe, expect, it } from "vitest";

import { escapeHtml, renderInline, renderMarkdown, slug } from "src/core/tools/page/markdown.js";

const html = (source: string): string => renderMarkdown(source, "p", "plan.md").html;

describe("page markdown", () => {
  it("renders headings with a stable id, a comment button and a ref that names the document", () => {
    const { html: page, headings } = renderMarkdown("# Kế hoạch\n\n## Các `bước` #\n\n## Các bước\n", "p", "plan.md");
    expect(headings).toEqual([
      { id: "p-kế-hoạch", text: "Kế hoạch", level: 1 },
      { id: "p-các-bước", text: "Các bước", level: 2 },
      { id: "p-các-bước-2", text: "Các bước", level: 2 },
    ]);
    expect(page).toContain(
      '<h3 id="p-kế-hoạch">Kế hoạch <button type="button" class="add" data-ref="plan.md › Kế hoạch">',
    );
    expect(page).toContain("<h4");
  });

  it("renders paragraphs, marks, quotes, rules and code fences", () => {
    expect(html("một\nhai **đậm** và *nghiêng* `a*b*c`")).toBe(
      "<p>một hai <strong>đậm</strong> và <em>nghiêng</em> <code>a*b*c</code></p>",
    );
    expect(html("> trích\n> tiếp")).toBe("<blockquote><p>trích tiếp</p></blockquote>");
    expect(html("---")).toBe("<hr>");
    expect(html("```ts\nif (a < b) {}\n# không phải tiêu đề\n```\nsau")).toBe(
      "<pre><code>if (a &lt; b) {}\n# không phải tiêu đề</code></pre>\n<p>sau</p>",
    );
    expect(html("~~~\nkhông đóng")).toBe("<pre><code>không đóng</code></pre>");
    expect(html("2 * 3 * 4")).toBe("<p>2 * 3 * 4</p>");
  });

  it("renders nested lists, numbers, continuation lines and check boxes", () => {
    expect(html("- a\n  - b\n  - c\n- d")).toBe("<ul><li>a<ul><li>b</li><li>c</li></ul></li><li>d</li></ul>");
    expect(html("1. a\n2. b")).toBe("<ol><li>a</li><li>b</li></ol>");
    expect(html("- a\n  tiếp")).toBe("<ul><li>a tiếp</li></ul>");
    expect(html("- [ ] chưa\n- [x] xong")).toBe(
      '<ul><li><input type="checkbox" disabled> chưa</li><li><input type="checkbox" disabled checked> xong</li></ul>',
    );
    expect(html("- a\n1. b")).toBe("<ul><li>a</li></ul>\n<ol><li>b</li></ol>");
  });

  it("keeps one list over blank lines, its first number, and code inside an item", () => {
    expect(html("1. a\n\n2. b\n\n   more\n\nend")).toBe("<ol><li>a</li><li>b<p>more</p></li></ol>\n<p>end</p>");
    expect(html("3. c\n4. d")).toBe('<ol start="3"><li>c</li><li>d</li></ol>');
    expect(html("- a\n  ```bash\n  npm ci\n    - x\n  ```\n- b")).toBe(
      "<ul><li>a<pre><code>npm ci\n  - x</code></pre></li><li>b</li></ul>",
    );
  });

  it("renders tables and keeps a pipe that is escaped or in a code span", () => {
    expect(html("| A | B |\n|---|:-:|\n| `x|y` | c\\|d |")).toBe(
      '<div class="scroll"><table class="md"><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td><code>x|y</code></td><td>c|d</td></tr></tbody></table></div>',
    );
    expect(html("a | b\nkhông phải bảng")).toBe("<p>a | b không phải bảng</p>");
  });

  it("links only to http, https and an anchor of the page", () => {
    expect(renderInline("[a](https://example.com/?x=1&y=2)", "p")).toBe(
      '<a href="https://example.com/?x=1&amp;y=2" target="_blank" rel="noopener noreferrer">a</a>',
    );
    expect(renderInline("[a](#Các-bước)", "p")).toBe('<a href="#p-các-bước">a</a>');
    for (const target of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "file:///c:/x", "../x.md"])
      expect(renderInline(`[a](${target})`, "p"), target).toBe(escapeHtml(`[a](${target})`));
  });

  it("never lets raw HTML, an attribute break or a closing script tag through", () => {
    for (const hostile of [
      "<img src=x onerror=alert(1)>",
      "</script><script>alert(1)</script>",
      '# "><script>alert(1)</script>',
      "- <svg onload=alert(1)>",
      "| <b>x</b> | y |\n|---|---|\n| <i>z</i> | w |",
      "```\n</code></pre><script>alert(1)</script>\n```",
      '[x](https://a.b/"onmouseover=alert(1))',
      "**<script>**",
    ]) {
      const page = html(hostile);
      expect(page, hostile).not.toMatch(/<(?:script|img|svg|b|i)\b/iu);
      expect(page, hostile).not.toMatch(/<[^>]*\son\w+=/iu);
    }
  });

  it("stays fast on text made to slow a pattern down", () => {
    const started = performance.now();
    for (const text of ["[", "*", "**a", "`", "|", "> ", "- ", "# "]) html(text.repeat(20_000));
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it("makes a slug for any text", () => {
    expect(slug("Đổi `ranh giới`!")).toBe("đổi-ranh-giới");
    expect(slug("***")).toBe("section");
  });
});
