import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("audit ledger", () => {
  it("lists what was fixed, deferred and rejected, and says what the next audit reads", async () => {
    const text = await readFile("docs/AGENT_USAGE_AUDIT.md", "utf8");
    const ledger = text.slice(text.indexOf("## Sổ vấn đề"));

    expect(text).toContain("## Sổ vấn đề");
    for (const heading of ["### Đã sửa", "### Đã hoãn", "### Đã bác"]) expect(ledger).toContain(heading);
    expect(ledger).toContain("từ mốc đợt trước");
    expect(ledger).toContain("cả repo khác");
    expect(ledger.split("### Đã sửa")[1]?.split("###")[0]).toMatch(/\d+\.\d+\.\d+/u);
  });
});
