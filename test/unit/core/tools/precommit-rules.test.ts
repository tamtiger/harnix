import { describe, expect, it } from "vitest";

import { CONFLICT_START, PLACEHOLDER_VALUE, SECRET_RULES } from "src/core/tools/precommit-rules.js";

describe("precommit rules", () => {
  it("has unique rule names and recognizes a conflict start only", () => {
    const names = SECRET_RULES.map((rule) => rule.name);
    expect(new Set(names).size).toBe(names.length);
    expect(CONFLICT_START.test("<<<<<<< HEAD")).toBe(true);
    expect(CONFLICT_START.test(">>>>>>> branch")).toBe(true);
    expect(CONFLICT_START.test("=======")).toBe(false);
    expect(CONFLICT_START.test("x <<<<<<< y")).toBe(false);
  });

  it("sees a whole-line credential without quotes, and no code, reference or type", () => {
    const rule = SECRET_RULES.find((entry) => entry.name === "unquoted-credential")!;
    const value = ["hunter2", "secretvalue"].join("");
    for (const line of [
      `DB_PASSWORD=${value}`,
      `export API_KEY=${value}`,
      `AWS_SECRET_ACCESS_KEY=${value}  # prod`,
      `password: ${value}`,
      `  - client-secret: ${value}`,
    ])
      expect(rule.pattern.test(line), line).toBe(true);
    for (const line of [
      "DB_PASSWORD=$DB_PASSWORD_2",
      "password: ${DB_PASSWORD_2}",
      "password: {{ vault.password_v2 }}",
      "password: string",
      "token = response2.token",
      "token: process.env.API_TOKEN_2,",
      "const token = getToken1();",
      `the password: ${value} is in prose`,
    ])
      expect(rule.pattern.test(line), line).toBe(false);
  });

  it("stays fast on a very long name", () => {
    const rule = SECRET_RULES.find((entry) => entry.name === "unquoted-credential")!;
    const started = Date.now();
    rule.pattern.test(`${"token_".repeat(300)} `);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it("treats a placeholder value as no secret", () => {
    expect(PLACEHOLDER_VALUE.test("change-me-please")).toBe(true);
    expect(PLACEHOLDER_VALUE.test("hunter2hunter2")).toBe(false);
  });
});
