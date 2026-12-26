import { describe, expect, it } from "vitest";

import { parseSelect, selectValue } from "src/core/tools/json-select.js";

describe("selecting a JSON value by path", () => {
  it("splits a path into keys, indexes, quoted keys and `[]`", () => {
    expect(parseSelect('.a[0]["b.c"][].d').map(({ step }) => step)).toEqual([
      { kind: "key", key: "a" },
      { kind: "index", index: 0 },
      { kind: "key", key: "b.c" },
      { kind: "each" },
      { kind: "key", key: "d" },
    ]);
    for (const bad of ["", "a[", "a]", 'a["x]', "a..b"]) expect(() => parseSelect(bad)).toThrow(/--select/u);
  });

  it("flattens nested `[]` and keeps null for an element without the field", () => {
    const document = { rows: [{ tags: ["x"] }, { tags: ["y", "z"] }, {}] };
    expect(selectValue(document, "rows[].tags[]").value).toEqual(["x", "y", "z"]);
    expect(selectValue(document, "rows[].tags[0]").value).toEqual(["x", "y", null]);
    expect(selectValue({ rows: [] }, "rows[].id")).toMatchObject({ ok: true, value: [] });
  });

  it("masks a number and a list of strings whose field name says they are secret, and keeps ordinary counts", () => {
    const list = ["abcdef123456", "ghijkl789012"];
    expect(selectValue({ password: 48291377 }, "password").value).toBe("<redacted>");
    expect(selectValue({ tokens: list }, "tokens").value).toEqual(["<redacted>", "<redacted>"]);
    expect(selectValue({ max_tokens: 4096000, port: 8080808 }, "max_tokens").value).toBe(4096000);
  });

  it("never reads inherited properties", () => {
    expect(selectValue({ a: 1 }, "constructor")).toMatchObject({ ok: false, at: "", keys: ["a"] });
  });
});
