import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { useToolWorkspace, type ToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 ")]);

let ws: ToolWorkspace;
beforeEach(() => {
  ws = workspace();
  ws.write(".harnix/config.yaml", "schemaVersion: 1\nlanguages: []\ntechnologies: []\n");
  ws.write("a.html", "<h1>Một</h1><script>document.title='x'</script>");
  ws.write("b.html", "<h1>Hai</h1>");
  ws.write("c.png", PNG);
  ws.write("d.webp", WEBP);
  ws.write("e.jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
});
const compare = (options: string[], more: string[] = []) =>
  ws.run(["compare-page", ...options.flatMap((option) => ["--option", option]), ...more]);
const written = () => existsSync(join(ws.cwd, ".harnix", "tmp", "review", "compare.html"));

describe("harnix tool compare-page", () => {
  it("writes one page with each option in a sandbox or as an embedded picture", async () => {
    const { output, exitCode } = await compare(
      ["Gọn & nhẹ=a.html", "x=y=b.html", "Ảnh=c.png", "W=d.webp"],
      ["--title", "Trang <đăng nhập>"],
    );
    expect(exitCode).toBe(0);
    expect(output).toMatchObject({
      ok: true,
      path: ".harnix/tmp/review/compare.html",
      options: ["Gọn & nhẹ", "x=y", "Ảnh", "W"],
      blockedCount: 1,
      blocked: [{ option: "Gọn & nhẹ", kind: "script", what: "<script>" }],
    });
    const html = readFileSync(join(ws.cwd, String(output.path)), "utf8");
    expect(html.match(/<iframe sandbox="" srcdoc="/gu)).toHaveLength(2);
    expect(html).toContain('srcdoc="&lt;h1&gt;Một&lt;/h1&gt;&lt;script&gt;');
    expect(html.match(/<script/gu)).toHaveLength(1);
    expect(html).toContain(`src="data:image/png;base64,${PNG.toString("base64")}"`);
    expect(html).toContain('src="data:image/webp;base64,');
    expect(html).toContain('value="Gọn &amp; nhẹ"');
    expect(html).toContain("<title>Trang &lt;đăng nhập&gt;</title>");
    expect(html).toContain("frame-src 'none'");
  });

  it("takes a .jpeg picture and another place below .harnix/tmp", async () => {
    const { output } = await compare(["a=e.jpeg", "b=b.html"], ["--out", ".harnix/tmp/pick.html"]);
    expect(output).toMatchObject({ path: ".harnix/tmp/pick.html", blockedCount: 0 });
  });

  it.each([
    [["a=a.html"], /takes 2 to 4 options, got 1/u],
    [["1=a.html", "2=b.html", "3=a.html", "4=b.html", "5=a.html"], /takes 2 to 4 options, got 5/u],
    [["Một=a.html", "một=b.html"], /same name/u],
    [["a.html", "b=b.html"], /needs a name and a file/u],
    [["=a.html", "b=b.html"], /needs a name and a file/u],
    [["a=", "b=b.html"], /needs a name and a file/u],
    [[`${"x".repeat(61)}=a.html`, "b=b.html"], /at most 60 characters/u],
    [["a=missing.html", "b=b.html"], /File not found: missing\.html/u],
    [["a=missing.png", "b=b.html"], /File not found: missing\.png/u],
    [["a=../a.html", "b=b.html"], /outside the working directory/u],
    [["a=../a.png", "b=b.html"], /outside the working directory/u],
    [["a=notes.txt", "b=b.html"], /cannot be shown/u],
  ])("refuses %j and writes nothing", async (options, message) => {
    await expect(compare(options)).rejects.toThrow(message);
    expect(written()).toBe(false);
  });

  it("refuses a picture that is not one, a file that is not text and files over their limits", async () => {
    ws.write("fake.png", "<svg onload=alert(1)>");
    ws.write("binary.html", Buffer.from([0, 1, 2]));
    ws.write("big.html", "x".repeat(1024 * 1024 + 1));
    ws.write("big.png", Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024)]));
    for (const [file, message] of [
      ["fake.png", /not the picture/u],
      ["binary.html", /not a UTF-8 HTML file/u],
      ["big.html", /larger than 1 MiB/u],
      ["big.png", /larger than 3 MiB/u],
    ] as const)
      await expect(compare([`a=${file}`, "b=b.html"]), file).rejects.toThrow(message);
    await expect(compare(["a=a.html", "b=b.html"], ["--out", "x.html"])).rejects.toThrow(/below \.harnix\/tmp/u);
    expect(written()).toBe(false);
  });
});
