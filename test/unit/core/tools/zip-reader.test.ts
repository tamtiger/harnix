import { describe, expect, it } from "vitest";

import { ZipArchive, ZipError } from "src/core/tools/zip-reader.js";
import { buildZip } from "test/support/zip-builder.js";

const limits = { maxEntries: 10, maxEntryBytes: 1000, maxTotalBytes: 1500 };

describe("ZipArchive", () => {
  it("lists and reads deflated and stored entries", () => {
    const zip = new ZipArchive(
      buildZip([
        { name: "a.txt", data: "hello" },
        { name: "dir/b.txt", data: "stored", method: 0 },
      ]),
    );
    expect(zip.names()).toEqual(["a.txt", "dir/b.txt"]);
    expect(zip.has("a.txt")).toBe(true);
    expect(zip.read("a.txt").toString()).toBe("hello");
    expect(zip.read("dir/b.txt").toString()).toBe("stored");
    expect(() => zip.read("missing")).toThrow(/no entry/u);
  });

  it("refuses text that is not a zip", () => {
    expect(() => new ZipArchive(Buffer.from("this is not a zip file at all, just text"))).toThrow(ZipError);
  });

  it("refuses unsafe entry names and too many entries", () => {
    for (const name of ["../evil", "/abs", "a\\b", "x/../../y"]) {
      expect(() => new ZipArchive(buildZip([{ name, data: "x" }]))).toThrow(/unsafe entry name/u);
    }
    const many = buildZip(Array.from({ length: 11 }, (_, index) => ({ name: `f${index}`, data: "x" })));
    expect(() => new ZipArchive(many, limits)).toThrow(/more entries/u);
  });

  it("refuses an entry whose declared size is over the limit", () => {
    const zip = new ZipArchive(buildZip([{ name: "big", data: "x".repeat(2000) }]), limits);
    expect(() => zip.read("big")).toThrow(/larger than the allowed size/u);
  });

  it("stops a zip bomb that lies about its size", () => {
    const bomb = buildZip([{ name: "bomb", data: Buffer.alloc(5_000_000), declaredSize: 10 }]);
    expect(() => new ZipArchive(bomb, limits).read("bomb")).toThrow(/damaged or inflates past/u);
  });

  it("stops reading once the total of what was read passes the limit", () => {
    const zip = new ZipArchive(
      buildZip([
        { name: "a", data: "x".repeat(900) },
        { name: "b", data: "y".repeat(900) },
      ]),
      limits,
    );
    expect(zip.read("a")).toHaveLength(900);
    expect(() => zip.read("b")).toThrow(/total size/u);
  });
});
