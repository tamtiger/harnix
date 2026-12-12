import { describe, expect, it } from "vitest";

import { parseEnv } from "src/core/tools/env-check.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();

describe("harnix tool env-check", () => {
  it("parses comments, export, quotes and inline comments", () => {
    const env = parseEnv("# c\nexport A=1\nB=\"two words\" # note\nC=\nD='x'\nnot a line\n");
    expect([...env]).toEqual([
      ["A", "1"],
      ["B", "two words"],
      ["C", ""],
      ["D", "x"],
    ]);
  });

  it("reports missing, extra and empty keys and never a value", async () => {
    const ws = workspace();
    ws.write(".env.example", "A=\nB=\nC=\n");
    ws.write(".env", "A=supersecretvalue\nC=\nD=zzz-hidden\n");
    const { output, exitCode } = await ws.run(["env-check"]);
    expect(exitCode).toBe(1);
    expect(output).toMatchObject({ ok: false, envFound: true, missing: ["B"], extra: ["D"], empty: ["C"] });
    expect(JSON.stringify(output)).not.toMatch(/supersecretvalue|zzz-hidden/u);
  });

  it("passes when every key is present, reports a missing env file and honors --env and --example", async () => {
    const ws = workspace();
    ws.write("ex.env", "A=\n");
    ws.write("real.env", "A=1\n");
    expect((await ws.run(["env-check", "--env", "real.env", "--example", "ex.env"])).exitCode).toBe(0);
    const absent = await ws.run(["env-check", "--example", "ex.env"]);
    expect(absent.output).toMatchObject({ ok: false, envFound: false, missing: ["A"] });
    await expect(ws.run(["env-check"])).rejects.toThrow(/Cannot read \.env\.example/u);
  });
});
