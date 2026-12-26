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

  it("never reads inherited properties", () => {
    expect(selectValue({ a: 1 }, "constructor")).toMatchObject({ ok: false, at: "", keys: ["a"] });
  });
});
