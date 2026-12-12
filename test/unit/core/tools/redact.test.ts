import { describe, expect, it } from "vitest";

import { redactText } from "src/core/tools/redact.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const TOKEN = `ghp_${"a".repeat(36)}`;

describe("harnix tool redact", () => {
  it("masks secrets and machine paths and counts each kind", () => {
    const result = redactText(
      `token ${TOKEN}\nopen C:\\Users\\alice\\proj\\a.ts and /home/bob/x/y.ts\npassword=hunter2hunter2\n`,
    );
    expect(result.text).not.toMatch(/alice|bob|hunter2|ghp_/u);
    expect(result.redactions.secret).toBeGreaterThanOrEqual(2);
    expect(result.redactions["machine-path"]).toBe(2);
  });

  it("reads stdin by default and a file when given, and writes no file", async () => {
    const ws = workspace();
    ws.write("log.txt", `Authorization: Bearer ${"z".repeat(24)}\n`);
    const fromStdin = await ws.run(["redact"], { stdin: `key ${TOKEN}` });
    expect(fromStdin.output).toMatchObject({ ok: true, redactions: { secret: 1 } });
    const fromFile = await ws.run(["redact", "log.txt"]);
    expect(String(fromFile.output.text)).not.toContain("zzzz");
    await expect(ws.run(["redact", "../x"])).rejects.toThrow(/outside the working directory/u);
    await expect(ws.run(["redact", "missing.txt"])).rejects.toThrow(/Cannot read/u);
  });

  it("finishes a hostile one-line input quickly", () => {
    const started = Date.now();
    redactText(`password=${"a".repeat(200_000)}\n${"=".repeat(200_000)}`);
    expect(Date.now() - started).toBeLessThan(2000);
  });
});
