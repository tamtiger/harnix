import { describe, expect, it } from "vitest";

import { isWaivedFile, isWaivedLine } from "src/core/workflow/secret-waiver.js";

describe("secret waivers", () => {
  it("reads the file waiver only with its colon, in any case", () => {
    expect(isWaivedFile("// Harnix-Secret-Waiver: fake keys for the parser")).toBe(true);
    expect(isWaivedFile("the harnix-secret-waiver comment")).toBe(false);
    expect(isWaivedFile("")).toBe(false);
  });

  it.each(["harnix-ignore-secret", "harnix-secret-ignore", "allow-secret", "pragma: allow-secret"])(
    "reads the line waiver %s",
    (comment) => expect(isWaivedLine(`key = value // ${comment}`)).toBe(true),
  );

  it("does not take an ordinary comment for a waiver", () => {
    expect(isWaivedLine("key = value // ignore this secret")).toBe(false);
  });
});
