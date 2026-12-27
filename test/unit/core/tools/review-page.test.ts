import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { runToolProcess, type ToolProcessRunner } from "src/utils/tool-process.js";
import { buildTaskV3 } from "test/support/builders.js";
import { useToolWorkspace, type ToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const TASK = "20260929-090000-example";

const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });

function project(ws: ToolWorkspace): void {
  ws.write(".harnix/config.yaml", "schemaVersion: 1\nlanguages: []\ntechnologies: []\n");
  ws.write(".gitignore", ".harnix/tmp/\n.harnix/tasks/.active\n");
}
function task(ws: ToolWorkspace, documents: Record<string, string> = {}, active = true): void {
  const folder = `.harnix/tasks/${TASK.slice(0, 6)}/${TASK}`.replace("202609/", "2026-09/");
  ws.write(`${folder}/task.json`, JSON.stringify(buildTaskV3({ id: TASK, title: "Đổi giá <b>", goal: "Giá đúng" })));
  for (const [name, content] of Object.entries(documents)) ws.write(`${folder}/${name}`, content);
  if (active) ws.write(".harnix/tasks/.active", `${TASK}\n`);
}
function commit(ws: ToolWorkspace): void {
  git(ws.cwd, "init", "-q");
  git(ws.cwd, "add", "-A");
  git(ws.cwd, "commit", "-qm", "start");
}
const review = (ws: ToolWorkspace, args: string[] = [], runProcess: ToolProcessRunner = runToolProcess) =>
  ws.run(["review-page", ...args], { runProcess });
const page = (ws: ToolWorkspace, output: Record<string, unknown>): string =>
  readFileSync(join(ws.cwd, String(output.path)), "utf8");

describe("harnix tool review-page", () => {
  it("shows the plan first, then the change grouped in a fixed order, new files included", async () => {
    const ws = workspace();
    project(ws);
    ws.write("src/price.ts", "export const price = 1;\n");
    ws.write("README.md", "# cũ\n");
    ws.write("package.json", "{}\n");
    task(ws, { "prd.md": "# Yêu cầu\n\nGiá <script>alert(1)</script>\n", "plan.md": "# Kế hoạch\n\n- [ ] sửa\n" });
    commit(ws);
    ws.write("src/price.ts", "export const price = 2;\n");
    ws.write("README.md", "# mới\n");
    ws.write("package.json", '{ "name": "x" }\n');
    ws.write("test/giá mới.test.ts", "it('x');\n");
    ws.write("pnpm-lock.yaml", "a: 1\n");

    const { output, exitCode } = await review(ws);
    expect(exitCode).toBe(0);
    expect(output).toMatchObject({
      ok: true,
      path: `.harnix/tmp/review/${TASK}.html`,
      task: TASK,
      sections: 6,
      files: 5,
      cutFiles: 0,
      cut: [],
    });
    const html = page(ws, output);
    const at = (needle: string): number => {
      expect(html, needle).toContain(needle);
      return html.indexOf(needle);
    };
    const order = [
      at('id="plan"'),
      at('data-path="package.json"'),
      at('data-path="src/price.ts"'),
      at('data-path="test/giá mới.test.ts"'),
      at('data-path="README.md"'),
      at('data-path="pnpm-lock.yaml"'),
    ];
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toContain("<title>Đổi giá &lt;b&gt;</title>");
    expect(html).toContain("Giá &lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html.match(/<script/gu)).toHaveLength(1);
    expect(html).toMatch(/data-path="src\/price\.ts" open/u);
    expect(html).not.toMatch(/data-path="pnpm-lock\.yaml" open/u);
    expect(html).not.toContain(ws.cwd);
    expect(git(ws.cwd, "status", "--porcelain")).not.toContain("tmp");
  });

  it("compares with another commit, and --no-diff leaves the change out", async () => {
    const ws = workspace();
    project(ws);
    ws.write("a.ts", "1\n");
    task(ws);
    commit(ws);
    git(ws.cwd, "tag", "before");
    ws.write("a.ts", "2\n");
    git(ws.cwd, "commit", "-qam", "next");
    expect((await review(ws)).output).toMatchObject({ files: 0, sections: 1 });
    expect((await review(ws, ["--base", "before"])).output).toMatchObject({ files: 1 });
    const { output } = await review(ws, ["--no-diff"], () => Promise.reject(new Error("no Git call is needed")));
    expect(output).toMatchObject({ sections: 1, files: 0 });
    expect(page(ws, output)).toContain("không kèm diff");
    for (const base of ["no-such-ref", "--output=stolen.txt"])
      await expect(review(ws, [`--base=${base}`]), base).rejects.toThrow(/not a commit of this repository/u);
    expect(existsSync(join(ws.cwd, "stolen.txt"))).toBe(false);
  });

  it("shows only the diff without a task, and only the plan without Git", async () => {
    const withoutTask = workspace();
    project(withoutTask);
    commit(withoutTask);
    withoutTask.write(".harnix/tasks/.active", "../../outside\n");
    withoutTask.write("a.ts", "1\n");
    const { output } = await review(withoutTask);
    expect(output).toMatchObject({ path: ".harnix/tmp/review/diff.html", files: 1 });
    expect(output).not.toHaveProperty("task");

    const noGit: ToolProcessRunner = () =>
      Promise.resolve({ exitCode: 128, output: "", timedOut: false, durationMs: 1 });
    const withoutGit = workspace();
    project(withoutGit);
    await expect(review(withoutGit, [], noGit)).rejects.toThrow(/nothing to review/u);
    task(withoutGit, {}, false);
    expect((await review(withoutGit, ["--task", TASK], noGit)).output).toMatchObject({ task: TASK, sections: 1 });
  });

  it("refuses an unknown task, a place outside .harnix/tmp and a folder without a project, and writes nothing", async () => {
    const ws = workspace();
    await expect(review(ws)).rejects.toThrow(/needs an initialized project/u);
    project(ws);
    for (const id of ["20260101-000000-missing", "../../x"])
      await expect(review(ws, ["--task", id])).rejects.toThrow(/Task not found/u);
    await expect(review(ws, ["--out", "page.html"])).rejects.toThrow(/below \.harnix\/tmp/u);
    expect(readdirSync(ws.cwd).sort()).toEqual([".gitignore", ".harnix"]);
  });

  it("masks credentials and names binary, unreadable and dropped files in cut", async () => {
    const ws = workspace();
    project(ws);
    ws.write("keep.txt", "x\n");
    task(ws, { "plan.md": "Authorization: Bearer abcdefghijklmnopqrstuvwx\n" });
    commit(ws);
    ws.write("logo.png", Buffer.from([0, 1, 2]));
    ws.write("src/env.ts", "Authorization: Bearer zyxwvutsrqponmlkjihgfedc\n");
    for (let index = 0; index < 205; index += 1) ws.write(`docs/${String(index).padStart(3, "0")}.md`, "x\n");
    const { output } = await review(ws);
    const html = page(ws, output);
    expect(html).not.toMatch(/abcdefghijklmnop|zyxwvutsrqponmlk/u);
    expect(output.redactions).toBe(2);
    expect(output).toMatchObject({ files: 207, cutFiles: 8 });
    expect(output.cut).toEqual(
      expect.arrayContaining([
        { file: "logo.png", reason: "binary" },
        { file: "docs/204.md", reason: "file-limit" },
      ]),
    );
    expect(html).toContain('data-path="docs/204.md"');
  }, 20_000);

  it("keeps the page under its size limit and still names every file", async () => {
    const ws = workspace();
    project(ws);
    commit(ws);
    for (let index = 0; index < 120; index += 1) ws.write(`src/f${index}.ts`, "<\n".repeat(30_000));
    const { output } = await review(ws);
    expect(output.bytes).toBeLessThanOrEqual(5 * 1024 * 1024);
    expect((output.cut as { reason: string }[]).some((item) => item.reason === "page-limit")).toBe(true);
    expect(page(ws, output)).toContain('data-path="src/f119.ts"');
  }, 20_000);

  it("shows every file of a repository that has no commit yet", async () => {
    const ws = workspace();
    project(ws);
    ws.write("staged.ts", "1\n");
    git(ws.cwd, "init", "-q");
    git(ws.cwd, "add", "staged.ts");
    ws.write("new.ts", "2\n");
    const html = page(ws, (await review(ws)).output);
    expect(html).toContain('data-path="staged.ts"');
    expect(html).toContain('data-path="new.ts"');
    await expect(review(ws, ["--base", "main"])).rejects.toThrow(/not a commit/u);
  });

  it("compares a branch from where it parted, so the later work of others is not shown as deleted", async () => {
    const ws = workspace();
    project(ws);
    const save = (path: string) => {
      ws.write(path, "1\n");
      git(ws.cwd, "add", path);
      git(
        ws.cwd,
        "-c",
        "user.name=t",
        "-c",
        "user.email=t@example.com",
        "-c",
        "commit.gpgsign=false",
        "commit",
        "-qm",
        path,
      );
    };
    git(ws.cwd, "init", "-q", "-b", "main");
    save("base.ts");
    git(ws.cwd, "checkout", "-q", "-b", "feat");
    save("mine.ts");
    git(ws.cwd, "checkout", "-q", "main");
    save("other.ts");
    git(ws.cwd, "checkout", "-q", "feat");
    const html = page(ws, (await review(ws, ["--base", "main"])).output);
    expect(html).toContain('data-path="mine.ts"');
    expect(html).not.toContain('data-path="other.ts"');
  });

  it("never runs a program the repository names for its diffs", async () => {
    const ws = workspace();
    project(ws);
    ws.write("a.bin", "1\n");
    ws.write(".gitattributes", "*.bin diff=evil\n");
    commit(ws);
    git(ws.cwd, "config", "diff.evil.textconv", "touch ran-textconv; cat");
    git(ws.cwd, "config", "diff.evil.command", "touch ran-command");
    git(ws.cwd, "config", "diff.external", "touch ran-external");
    git(ws.cwd, "config", "diff.noprefix", "true");
    ws.write("a.bin", "2\n");
    expect((await review(ws)).output).toMatchObject({ files: 1 });
    expect(readdirSync(ws.cwd).filter((name) => name.startsWith("ran-"))).toEqual([]);
  });
});

describe("review-page --image", () => {
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
  const files = (ws: ToolWorkspace): string[] => readdirSync(join(ws.cwd, ".harnix")).sort();

  it("shows the pictures first and lets the page load embedded pictures only when it has some", async () => {
    const ws = workspace();
    project(ws);
    task(ws, { "plan.md": "# Kế hoạch\n" });
    ws.write("shots/phone.png", PNG);
    const { output } = await review(ws, ["--no-diff", "--image", "shots/phone.png"]);
    const html = page(ws, output);

    expect(output).toMatchObject({ images: 1, sections: 2 });
    expect(html.indexOf('id="images"')).toBeLessThan(html.indexOf('id="plan"'));
    expect(html).toContain('data-image="shots/phone.png"');
    expect(html).toMatch(/Content-Security-Policy" content="default-src 'none';[^"]*img-src data:"/u);
    expect(html).toMatch(/style-src 'sha256-/u);

    const plain = await review(ws, ["--no-diff"]);
    expect(plain.output).not.toHaveProperty("images");
    expect(page(ws, plain.output)).not.toContain("img-src");
  });

  it("needs neither a task nor a Git change when there is a picture to look at", async () => {
    const ws = workspace();
    project(ws);
    ws.write("a.png", PNG);
    expect((await review(ws, ["--no-diff", "--image", "a.png"])).output).toMatchObject({ images: 1, sections: 1 });
  });

  it("refuses every picture it cannot show safely and writes no page", async () => {
    const ws = workspace();
    project(ws);
    const outside = workspace();
    outside.write("secret/a.png", PNG);
    symlinkSync(join(outside.cwd, "secret"), join(ws.cwd, "link"), "junction");
    ws.write("svg.png", "<svg xmlns='http://www.w3.org/2000/svg'/>");
    ws.write("big.png", Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024)]));
    ws.write("folder/a.txt", "x");
    const before = files(ws);
    for (const [name, reason] of [
      ["../a.png", /outside the working directory/u],
      ["link/a.png", /outside the working directory/u],
      ["svg.png", /not a PNG, JPEG or WebP/u],
      ["big.png", /larger than 3 MiB/u],
      ["missing.png", /File not found/u],
      ["folder", /File not found/u],
    ] as const)
      await expect(review(ws, ["--no-diff", "--image", name]), name).rejects.toThrow(reason);
    expect(files(ws)).toEqual(before);
  });

  it("refuses pictures that would push the page over its size limit", async () => {
    const ws = workspace();
    project(ws);
    ws.write("a.png", Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024 - PNG.length)]));
    task(ws, { "plan.md": `${"<".repeat(200)}\n\n`.repeat(4_000) });
    await expect(review(ws, ["--no-diff", "--image", "a.png"])).rejects.toThrow(/5 MiB/u);
    expect(existsSync(join(ws.cwd, ".harnix/tmp/review"))).toBe(false);
  });
});
