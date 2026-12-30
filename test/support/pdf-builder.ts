/** A minimal PDF built in memory: one text line per page, mapped to Unicode so any script extracts as written. */
export function buildPdf(pages: readonly string[]): Buffer {
  const characters = [...new Set(pages.join(""))];
  const code = (character: string): string => (characters.indexOf(character) + 1).toString(16).padStart(2, "0");
  const hex = (value: number): string => value.toString(16).padStart(4, "0");
  const cmap = [
    "/CIDInit /ProcSet findresource begin 12 dict begin begincmap",
    "1 begincodespacerange <00> <ff> endcodespacerange",
    `${characters.length} beginbfchar`,
    ...characters.map((character) => `<${code(character)}> <${hex(character.codePointAt(0)!)}>`),
    "endbfchar endcmap end end",
  ].join("\n");
  const stream = (body: string): string => `<< /Length ${body.length} >>\nstream\n${body}\nendstream`;
  const widths = Array.from({ length: 256 }, () => 500).join(" ");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] >>`,
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /FirstChar 0 /LastChar 255 /Widths [${widths}] /ToUnicode 4 0 R >>`,
    stream(cmap),
    ...pages.flatMap((text, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 200] /Resources << /Font << /F 3 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      stream(text === "" ? "10 10 100 100 re f" : `BT /F 12 Tf 20 100 Td <${[...text].map(code).join("")}> Tj ET`),
    ]),
  ];
  let body = "%PDF-1.7\n";
  const offsets = objects.map((object, i) => {
    const offset = body.length;
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
}
