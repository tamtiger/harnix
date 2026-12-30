import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as mupdf from "mupdf";
import { describe, expect, it } from "vitest";

import { pageList } from "src/core/tools/office-pdf.js";
import { buildPdf } from "test/support/pdf-builder.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const TEXT = "Thanh toán Thẻ ATM có lưu thẻ: đã duyệt";

function place(data: Uint8Array, name = "a.pdf") {
  const ws = workspace();
  writeFileSync(join(ws.cwd, name), data);
  return ws;
}

describe("harnix tool office-text on a PDF", () => {
  it("returns the text of each page with its Vietnamese diacritics", async () => {
    const ws = place(buildPdf([TEXT, "Trang hai"]));

    const { output } = await ws.run(["office-text", "a.pdf"]);

    expect(output).toMatchObject({ ok: true, format: "pdf", pages: 2, truncated: false });
    expect(output.markdown).toBe(`## Page 1\n\n${TEXT}\n\n## Page 2\n\nTrang hai`);
  });

  it("marks a page without text and says why a file without any text gives none", async () => {
    const mixed = await place(buildPdf(["", "chữ"])).run(["office-text", "a.pdf"]);
    const scanned = await place(buildPdf([""])).run(["office-text", "a.pdf"]);

    expect(mixed.output.markdown).toContain("## Page 1\n\n_no text_");
    expect(scanned.output).toMatchObject({ ok: false, format: "pdf", pages: 1 });
    expect(scanned.output.reason).toMatch(/no text layer.*--render/u);
    expect(scanned.output).not.toHaveProperty("markdown");
  });

  it("gives the reason for a password-protected and for a damaged file", async () => {
    const locked = mupdf.Document.openDocument(buildPdf([TEXT]), "application/pdf")
      .asPDF()!
      .saveToBuffer("encrypt=aes-256,user-password=u,owner-password=o") // harnix-ignore-secret: throwaway password of a PDF built in the test
      .asUint8Array();

    const protectedFile = await place(locked).run(["office-text", "a.pdf"]);
    const damaged = await place(Buffer.from("%PDF-1.7\nnot really")).run(["office-text", "a.pdf"]);

    expect(protectedFile.output).toMatchObject({ ok: false, reason: expect.stringMatching(/password/u) as string });
    expect(damaged.output).toMatchObject({ ok: false, reason: expect.stringMatching(/not a readable PDF/u) as string });
  });

  it("renders the chosen pages to PNG below .harnix/tmp and reports relative paths", async () => {
    const ws = place(buildPdf(["một", "", "ba"]));

    const { output } = await ws.run(["office-text", "a.pdf", "--render", "2-3"]);

    expect(output).toMatchObject({
      ok: true,
      images: [".harnix/tmp/office-text/a/page-2.png", ".harnix/tmp/office-text/a/page-3.png"],
    });
    const images = output.images as string[];
    expect(readFileSync(join(ws.cwd, images[0]!)).subarray(1, 4).toString()).toBe("PNG");
    expect(existsSync(join(ws.cwd, ".harnix/tmp/office-text/a/page-1.png"))).toBe(false);
  });

  it("refuses a page list that is malformed, outside the file or longer than ten pages", async () => {
    expect(pageList("1,3-4", 5)).toEqual([1, 3, 4]);
    for (const list of ["0", "21", "2-1", "a", "", "1-11"]) expect(() => pageList(list, 20)).toThrow(/--render/u);
    const ws = place(buildPdf(["x"]));
    await expect(ws.run(["office-text", "a.pdf", "--render", "2"])).rejects.toThrow(/--render/u);
  });
});
