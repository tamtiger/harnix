import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { renderPage } from "src/core/tools/page/shell.js";

const parts = { title: 'A <b> "c"', key: "k", style: "p{color:red}", script: "var a = 1;", body: "<main></main>" };
const sha = (text: string): string => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

describe("page shell", () => {
  it("allows only the packaged script and style, by the hash of their exact bytes", () => {
    const page = renderPage(parts);
    expect(page).toContain(
      `content="default-src 'none'; script-src ${sha(parts.script)}; style-src ${sha(parts.style)}; base-uri 'none'; form-action 'none'"`,
    );
    expect(page).toContain(`<script>${parts.script}</script>`);
    expect(page).toContain(`<style>${parts.style}</style>`);
  });

  it("escapes the title in the element and in the attribute", () => {
    const page = renderPage(parts);
    expect(page).toContain("<title>A &lt;b&gt; &quot;c&quot;</title>");
    expect(page).toContain('data-title="A &lt;b&gt; &quot;c&quot;"');
  });

  it("lets a page with mock-ups replace the style source and add others, never the script source", () => {
    const page = renderPage({ ...parts, policy: { style: "'unsafe-inline'", more: ["img-src data:"] } });
    expect(page).toContain("style-src 'unsafe-inline'");
    expect(page).toContain("form-action 'none'; img-src data:\"");
    expect(page).toContain(`script-src ${sha(parts.script)};`);
  });
});
