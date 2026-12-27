import { describe, expect, it } from "vitest";

import { findExistingJsonArray, parseCanonicalJsonPointer } from "src/core/global/managed-json.js";

const at = (pointer: string) => ({ pointer }) as Parameters<typeof findExistingJsonArray>[1];

describe("JSON pointers into a shared configuration file", () => {
  const document = { hooks: [{ list: ["a"] }, { list: ["b"] }], "a/b": ["slash"] };

  it("walks through an array by index and through an escaped key", () => {
    expect(findExistingJsonArray(document, at("/hooks/1/list"))).toEqual(["b"]);
    expect(findExistingJsonArray(document, at("/a~1b"))).toEqual(["slash"]);
  });

  it.each([
    "/hooks/2/list",
    "/hooks/01/list",
    "/hooks/-/list",
    "/hooks/99999999999999999999/list",
    "/none",
    "/hooks/0",
  ])("finds nothing at %s", (pointer) => expect(findExistingJsonArray(document, at(pointer))).toBeUndefined());

  it("refuses a pointer without a leading slash", () => {
    expect(() => parseCanonicalJsonPointer("hooks")).toThrow(/start with/u);
  });
});
