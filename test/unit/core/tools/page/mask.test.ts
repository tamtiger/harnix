import { describe, expect, it } from "vitest";

import { createPageMask, maskKindOf } from "src/core/tools/page/mask.js";

const mask = createPageMask("/home/tester");
const FAKE = "hunter2hunter2";

describe("page mask", () => {
  it.each([
    'fetch("/api/orders/1/items");',
    "password = hashPassword(input);",
    "const token: string = readToken();",
    "xem https://example.com/a/b/c.png",
    'const path = "/srv/app/config.json";',
    "headers.set(`Authorization: Bearer ${token}`)",
    "/home/other-page/settings",
  ])("leaves code a reviewer must see: %s", (line) => {
    expect(mask(line, "code")).toEqual({ text: line, masked: 0 });
  });

  it("hides credentials in code and, in a settings file, values without quotes", () => {
    expect(mask(`const password = "${FAKE}";`, "code")).toEqual({ text: 'const password = "<redacted>";', masked: 1 });
    expect(mask(`"Server=a;Password=${FAKE};"`, "code").text).toBe('"Server=a;Password=<redacted>;"');
    expect(mask(`Authorization: Bearer ${FAKE.repeat(2)}`, "code").text).toBe("Authorization: Bearer <redacted>");
    expect(mask(`+API_KEY=${FAKE}`, "code").masked).toBe(0);
    expect(mask(`+API_KEY=${FAKE}`, "settings")).toEqual({ text: "+API_KEY=<redacted>", masked: 1 });
  });

  it("chooses by the kind of file, wherever it stands", () => {
    for (const path of [
      "tests/.env",
      "deploy/prod.env",
      ".env.local",
      "deploy/run.sh",
      "a/app.properties",
      ".npmrc",
      "tests/c.yml",
    ])
      expect(maskKindOf(path), path).toBe("settings");
    expect(["src/env.ts", "docs/a.md"].map(maskKindOf)).toEqual(["code", "prose"]);
  });

  it("hides an assignment in a plan and keeps a sentence about a token", () => {
    expect(mask(`DB_PASSWORD=${FAKE}`, "prose")).toEqual({ text: "DB_PASSWORD=<redacted>", masked: 1 });
    expect(mask("token: string, DB_PASSWORD=$SECRET_VALUE", "prose").masked).toBe(0);
  });

  it("hides the body of a private key and keeps the number of lines", () => {
    const dashes = "-----";
    const key = `+${dashes}BEGIN RSA PRIVATE KEY${dashes}\n+${"QUJD".repeat(16)}\n+eHl6\n+${dashes}END RSA PRIVATE KEY${dashes}\n+after`;
    const { text } = mask(key, "code");
    expect(text).not.toMatch(/QUJD|eHl6/u);
    expect(text.split("\n")).toHaveLength(5);
    expect(text).toContain("+after");
  });

  it("hides the home directory with either separator, and any Windows user folder", () => {
    expect(mask("cd /home/tester/app", "code")).toEqual({ text: "cd <home>/app", masked: 1 });
    expect(mask("cd /home/tester-two/app", "code").masked).toBe(0);
    const windows = createPageMask("D:\\People\\An Bình");
    expect(windows('"D:\\\\People\\\\An Bình\\\\x" và d:/people/an bình/y', "code").text).toBe(
      '"<home>\\\\x" và <home>/y',
    );
    expect(mask("C:\\Users\\someone\\x", "code").text).toBe("<home>\\x");
    expect(createPageMask("/")("/a/b", "code").masked).toBe(0);
  });
});
