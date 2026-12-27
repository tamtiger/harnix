import { describe, expect, it } from "vitest";

import { docxToMarkdown, sheetRows } from "src/core/tools/office-text.js";
import { buildZip } from "test/support/zip-builder.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const W = (body: string): string => `<w:document><w:body>${body}</w:body></w:document>`;
const para = (text: string, style = ""): string =>
  `<w:p>${style === "" ? "" : `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>`}<w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;

const DOCX = buildZip([
  {
    name: "word/document.xml",
    data: W(
      `${para("Báo cáo &amp; kế hoạch", "Heading1")}${para("Đoạn thường")}` +
        `<w:p><w:pPr><w:numPr/></w:pPr><w:r><w:t>Mục một</w:t></w:r></w:p>` +
        `<w:tbl><w:tr><w:tc>${para("Tên")}</w:tc><w:tc>${para("Số")}</w:tc></w:tr><w:tr><w:tc>${para("a|b")}</w:tc><w:tc>${para("2")}</w:tc></w:tr></w:tbl>`,
    ),
  },
  { name: "word/vbaProject.bin", data: "MACRO-SHOULD-NEVER-APPEAR" },
  { name: "word/_rels/document.xml.rels", data: '<Relationship Target="https://evil.test/x"/>' },
]);

const XLSX = buildZip([
  {
    name: "xl/workbook.xml",
    data: '<workbook><sheets><sheet name="Số liệu" sheetId="1" r:id="rId1"/><sheet name="Trống" sheetId="2" r:id="rId2"/></sheets></workbook>',
  },
  {
    name: "xl/_rels/workbook.xml.rels",
    data: '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>',
  },
  { name: "xl/sharedStrings.xml", data: "<sst><si><t>Tên</t></si><si><r><t>Giá</t></r></si><si><t>Bút</t></si></sst>" },
  {
    name: "xl/worksheets/sheet1.xml",
    data:
      '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>' +
      '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>7</v></c><c r="C2"><f>B2*2</f><v>14</v></c></row>' +
      '<row r="3"><c r="A3" t="b"><v>1</v></c><c r="B3" t="inlineStr"><is><t>x</t></is></c></row></sheetData></worksheet>',
  },
  { name: "xl/worksheets/sheet2.xml", data: "<worksheet><sheetData/></worksheet>" },
]);

describe("harnix tool office-text", () => {
  it("renders headings, paragraphs, lists and tables of a docx as Markdown, never macros or links", () => {
    const markdown = docxToMarkdown(W(para("T", "Heading2") + para("x")));
    expect(markdown).toBe("## T\n\nx");
  });

  it("reads a docx file through the tool", async () => {
    const ws = workspace();
    ws.write("a.docx", "");
    const { writeFileSync } = await import("node:fs");
    writeFileSync(`${ws.cwd}/a.docx`, DOCX);
    const { output } = await ws.run(["office-text", "a.docx"]);
    expect(output).toMatchObject({ ok: true, format: "docx", truncated: false });
    expect(output.markdown).toBe(
      "# Báo cáo & kế hoạch\n\nĐoạn thường\n\n- Mục một\n\n| Tên | Số |\n| --- | --- |\n| a\\|b | 2 |",
    );
    expect(JSON.stringify(output)).not.toMatch(/MACRO|evil\.test/u);
  });

  it("reads sheets of an xlsx: shared strings, sparse columns, cached formula values and the row limit", async () => {
    const ws = workspace();
    const { writeFileSync } = await import("node:fs");
    writeFileSync(`${ws.cwd}/b.xlsx`, XLSX);
    const { output } = await ws.run(["office-text", "b.xlsx"]);
    expect(output).toMatchObject({ ok: true, format: "xlsx", sheets: ["Số liệu", "Trống"], truncated: false });
    expect(output.markdown).toContain(
      "## Số liệu\n\n| Tên |  | Giá |\n| --- | --- | --- |\n| Bút | 7 | 14 |\n| TRUE | x |  |",
    );
    expect(output.markdown).toContain("## Trống\n\n_empty_");
    const limited = await ws.run(["office-text", "b.xlsx", "--rows", "1"]);
    expect(limited.output.truncated).toBe(true);
  });

  it("limits rows by sheetRows directly", () => {
    const xml = '<row r="1"><c r="A1"><v>1</v></c></row><row r="2"><c r="A2"><v>2</v></c></row>';
    expect(sheetRows(xml, [], 1)).toEqual({ rows: [["1"]], truncated: true });
  });

  it("answers pdf as unsupported, rejects other types, an invalid archive and a path outside", async () => {
    const ws = workspace();
    ws.write("x.pdf", "%PDF");
    ws.write("bad.docx", "not a zip");
    expect((await ws.run(["office-text", "x.pdf"])).output).toMatchObject({ ok: false, supported: false });
    await expect(ws.run(["office-text", "x.txt"])).rejects.toThrow(/Only \.docx and \.xlsx/u);
    await expect(ws.run(["office-text", "bad.docx"])).rejects.toThrow(/not a zip/u);
    await expect(ws.run(["office-text", "../a.docx"])).rejects.toThrow(/outside the working directory/u);
    await expect(ws.run(["office-text", "x.pdf", "--rows", "0"])).rejects.toThrow(/--rows/u);
  });

  it("names a file that does not exist instead of a raw system error", async () => {
    const ws = workspace();
    await expect(ws.run(["office-text", "gone.xlsx"])).rejects.toThrow(/^File not found: gone\.xlsx/u);
  });

  it("refuses an oversized inflated docx entry", async () => {
    const ws = workspace();
    const { writeFileSync } = await import("node:fs");
    writeFileSync(
      `${ws.cwd}/bomb.docx`,
      buildZip([{ name: "word/document.xml", data: Buffer.alloc(30_000_000), declaredSize: 10 }]),
    );
    await expect(ws.run(["office-text", "bomb.docx"])).rejects.toThrow(/damaged or inflates past/u);
  });

  it("stays linear on a document full of unclosed tags", () => {
    const started = Date.now();
    expect(docxToMarkdown(W("<w:p>".repeat(60_000)))).toBe("");
    expect(sheetRows("<row>".repeat(60_000), [], 5).rows).toEqual([]);
    expect(Date.now() - started).toBeLessThan(1500);
  });
});
