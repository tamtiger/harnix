import { describe, expect, it } from "vitest";

import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
// Assembled at run time so this file never holds a literal credential.
const AWS_KEY = `AKIA${"ABCDEFGHIJKLMNOP"}`;
const GENERIC = `const password = "${"hunter2hunter2"}";`;

describe("harnix tool precommit", () => {
  it("passes every step on clean files", async () => {
    const ws = workspace();
    ws.write("a.ts", "export const a = 1;\n");
    const { output, exitCode } = await ws.run(["precommit", "a.ts"]);
    expect(exitCode).toBe(0);
    expect(output).toMatchObject({ ok: true, files: 1 });
    expect((output.steps as { ok: boolean }[]).every((step) => step.ok)).toBe(true);
  });

  it("reports a conflict marker with file:line, and a Markdown rule alone is not one", async () => {
    const ws = workspace();
    ws.write("c.txt", "a\n<<<<<<< HEAD\nx\n=======\ny\n>>>>>>> branch\n");
    ws.write("r.md", "Title\n=======\n");
    const { output, exitCode } = await ws.run(["precommit", "c.txt", "r.md"]);
    const step = (output.steps as { name: string; findings: { file: string; line: number }[] }[]).find(
      (entry) => entry.name === "conflict-markers",
    );
    expect(exitCode).toBe(1);
    expect(step?.findings).toEqual([
      { file: "c.txt", line: 2, rule: "conflict-marker" },
      { file: "c.txt", line: 6, rule: "conflict-marker" },
    ]);
  });

  it("names the rule of a secret and never prints its value", async () => {
    const ws = workspace();
    ws.write("k.ts", `const key = "${AWS_KEY}";\n${GENERIC}\nconst ok = "<your-key-here>";\n`);
    const { output, exitCode } = await ws.run(["precommit", "k.ts"]);
    const text = JSON.stringify(output);
    expect(exitCode).toBe(1);
    expect(text).toContain("aws-access-key");
    expect(text).toContain("credential-assignment");
    expect(text).not.toContain(AWS_KEY);
    expect(text).not.toContain("hunter2hunter2");
  });

  it("flags lockfile sources outside the npm registry and non-registry dependency specs", async () => {
    const ws = workspace();
    ws.write("pnpm-lock.yaml", "packages:\n  a@1.0.0:\n    resolution: {tarball: http://x.test/a.tgz}\n");
    ws.write("package.json", JSON.stringify({ dependencies: { good: "^1.0.0", bad: "github:user/repo" } }, null, 2));
    const { output } = await ws.run(["precommit", "pnpm-lock.yaml", "package.json"]);
    const rules = (output.steps as { name: string; findings: { rule: string }[] }[])
      .find((entry) => entry.name === "lockfile-sources")
      ?.findings.map((finding) => finding.rule);
    expect(rules).toEqual(
      expect.arrayContaining([
        "lockfile-tarball",
        "lockfile-http-url",
        "lockfile-no-integrity",
        "manifest-non-registry-dependency",
      ]),
    );
  });

  it("skips binary files and refuses a path outside the working directory", async () => {
    const ws = workspace();
    ws.write("b.bin", `\u0000${AWS_KEY}`);
    expect((await ws.run(["precommit", "b.bin"])).output).toMatchObject({ ok: true });
    await expect(ws.run(["precommit", "../x"])).rejects.toThrow(/outside the working directory/u);
  });

  it("reads the staged files through the process runner when no path is given", async () => {
    const ws = workspace();
    ws.write("s.ts", "<<<<<<< HEAD\n");
    const calls: string[][] = [];
    const runProcess = (exe: string, args: readonly string[]) => {
      calls.push([exe, ...args]);
      return Promise.resolve({ exitCode: 0, output: "s.ts\n", timedOut: false, durationMs: 1 });
    };
    const { exitCode } = await ws.run(["precommit"], { runProcess });
    expect(calls[0]).toEqual(["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"]);
    expect(exitCode).toBe(1);
    const failing = () => Promise.resolve({ exitCode: 128, output: "", timedOut: false, durationMs: 1 });
    await expect(ws.run(["precommit"], { runProcess: failing })).rejects.toThrow(/staged files could not be read/u);
  });
});
