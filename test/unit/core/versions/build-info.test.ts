import { describe, expect, it } from "vitest";

import { ARTIFACT_SHA256_PATTERN, readBuildInfo, SOURCE_COMMIT_PATTERN } from "src/core/versions/build-info.js";

describe("readBuildInfo", () => {
  it("is empty when the CLI runs from source and never exposes a path", () => {
    const info = readBuildInfo();

    expect(info).toEqual({});
    expect(readBuildInfo()).toBe(info);
  });

  it("accepts a commit of 7 to 40 hex digits and a 64 digit hash only", () => {
    expect(SOURCE_COMMIT_PATTERN.test("abc1234")).toBe(true);
    expect(SOURCE_COMMIT_PATTERN.test("a".repeat(40))).toBe(true);
    expect(SOURCE_COMMIT_PATTERN.test("abc123")).toBe(false);
    expect(SOURCE_COMMIT_PATTERN.test("ABCDEF1")).toBe(false);
    expect(ARTIFACT_SHA256_PATTERN.test("f".repeat(64))).toBe(true);
    expect(ARTIFACT_SHA256_PATTERN.test("f".repeat(63))).toBe(false);
  });
});
