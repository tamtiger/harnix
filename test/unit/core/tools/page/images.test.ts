import { describe, expect, it } from "vitest";

import { imagesHtml, readPicture, readReviewImages } from "src/core/tools/page/images.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([1, 2, 3, 4]), Buffer.from("WEBPVP8 ")]);

describe("readPicture", () => {
  it.each([
    ["a.png", PNG, "image/png"],
    ["a.jpeg", JPEG, "image/jpeg"],
    ["a.webp", WEBP, "image/webp"],
    ["photo.txt", JPEG, "image/jpeg"],
    ["drawing.png", Buffer.from("<svg onload='x'/>"), undefined],
    ["riff.webp", Buffer.from("RIFF1234WAVE"), undefined],
    ["empty.png", Buffer.alloc(0), undefined],
  ])("tells the type of %s from its bytes, never from its name", (name, bytes, type) => {
    const ws = workspace();
    ws.write(name, bytes);
    expect(readPicture(ws.cwd, name, "usage")).toMatchObject({ type, bytes });
  });
});

describe("readReviewImages", () => {
  it("names each picture below the working directory, marks its content and shows a repeated one once", () => {
    const ws = workspace();
    ws.write("shots/a.png", PNG);
    ws.write("shots/b.png", JPEG);
    const images = readReviewImages(ws.cwd, ["shots/a.png", "./shots/a.png", "shots/b.png"]);

    expect(images.map((image) => image.name)).toEqual(["shots/a.png", "shots/b.png"]);
    expect(images[0]!.source).toBe(`data:image/png;base64,${PNG.toString("base64")}`);
    expect(images[1]!.source).toMatch(/^data:image\/jpeg;/u);
    expect(images[0]!.mark).toMatch(/^[0-9a-f]{12}$/u);
    expect(images[0]!.mark).not.toBe(images[1]!.mark);
  });

  it("takes six pictures and 3 MiB together, and refuses one more of either", () => {
    const ws = workspace();
    const names = Array.from({ length: 7 }, (_, index) => `${index}.png`);
    for (const name of names) ws.write(name, PNG);
    expect(readReviewImages(ws.cwd, names.slice(0, 6))).toHaveLength(6);
    expect(() => readReviewImages(ws.cwd, names)).toThrow(/at most 6/u);

    const half = Buffer.concat([PNG, Buffer.alloc(1.5 * 1024 * 1024 - PNG.length)]);
    ws.write("x.png", half);
    ws.write("y.png", half);
    expect(readReviewImages(ws.cwd, ["x.png", "y.png"])).toHaveLength(2);
    expect(() => readReviewImages(ws.cwd, ["x.png", "y.png", "0.png"])).toThrow(/3 MiB together/u);
  });
});

describe("imagesHtml", () => {
  it("escapes a hostile name and says that text in a picture is not masked", () => {
    const html = imagesHtml([
      { id: "i-1", name: '"><script>x</script>.png', source: "data:image/png;base64,AA", mark: "m" },
    ]);

    expect(html).not.toContain("<script>");
    expect(html).toContain('data-image="&quot;&gt;&lt;script&gt;x&lt;/script&gt;.png"');
    expect(html).toMatch(/không được che/u);
    expect(html).toContain('tabindex="0"');
  });
});
