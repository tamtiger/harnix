import { describe, expect, it } from "vitest";

import {
  groupOf,
  MAX_FILE_DIFF_CHARACTERS,
  MAX_SHOWN_LINE,
  parseGitDiff as parse,
  unquotePath,
  unreadDiff,
  untrackedDiff as untracked,
} from "src/core/tools/page/diff.js";
import { createPageMask } from "src/core/tools/page/mask.js";

const mask = createPageMask("/home/tester");
const parseGitDiff = (output: string) => parse(output, mask);
const untrackedDiff = (path: string, text: string) => untracked(path, text, mask);

const EDIT = `diff --git a/src/a.ts b/src/a.ts
index 1..2 100644
--- a/src/a.ts
+++ b/src/a.ts
@@ -10,3 +10,4 @@ function x() {
 giữ
-cũ
+mới
+thêm
 cuối
\\ No newline at end of file
`;

describe("page diff", () => {
  it("numbers added and kept lines in the new file and deleted lines in the old one", () => {
    const [file] = parseGitDiff(EDIT);
    expect(file).toMatchObject({ path: "src/a.ts", change: "modified", added: 2, removed: 1, redactions: 0 });
    expect(file!.lines).toEqual([
      { kind: "hunk", text: "@@ -10,3 +10,4 @@ function x() {" },
      { kind: "same", line: 10, text: "giữ" },
      { kind: "del", line: 11, text: "cũ" },
      { kind: "add", line: 11, text: "mới" },
      { kind: "add", line: 12, text: "thêm" },
      { kind: "same", line: 13, text: "cuối" },
      { kind: "hunk", text: "\\ No newline at end of file" },
    ]);
    expect(file).not.toHaveProperty("cut");
  });

  it("reads new, deleted, renamed, binary, empty and mode-only files", () => {
    const files = parseGitDiff(
      [
        "diff --git a/n.ts b/n.ts\nnew file mode 100644\n--- /dev/null\n+++ b/n.ts\n@@ -0,0 +1 @@\n+x\n",
        "diff --git a/d.ts b/d.ts\ndeleted file mode 100644\n--- a/d.ts\n+++ /dev/null\n@@ -1 +0,0 @@\n-x\n",
        "diff --git a/old name.ts b/new name.ts\nsimilarity index 100%\nrename from old name.ts\nrename to new name.ts\n",
        "diff --git a/i.png b/i.png\nindex 1..2 100644\nBinary files a/i.png and b/i.png differ\n",
        "diff --git a/thư mục/tệp mới.ts b/thư mục/tệp mới.ts\nnew file mode 100644\nindex 0..0\n",
        "diff --git a/run.sh b/run.sh\nold mode 100644\nnew mode 100755\n",
      ].join(""),
    );
    expect(files.map(({ path, change, cut }) => [path, change, cut])).toEqual([
      ["n.ts", "added", undefined],
      ["d.ts", "deleted", undefined],
      ["new name.ts", "renamed", undefined],
      ["i.png", "modified", "binary"],
      ["thư mục/tệp mới.ts", "added", undefined],
      ["run.sh", "modified", undefined],
    ]);
    expect(files[2]!.from).toBe("old name.ts");
  });

  it("reads a path with a space, a tab ending and a quoted path", () => {
    const [spaced, quoted] = parseGitDiff(
      'diff --git a/a b.ts b/a b.ts\n--- a/a b.ts\t\n+++ b/a b.ts\t\n@@ -1 +1 @@\n-a\n+b\ndiff --git "a/x\\"y.ts" "b/x\\"y.ts"\nold mode 1\nnew mode 2\n',
    );
    expect(spaced!.path).toBe("a b.ts");
    expect(quoted!.path).toBe('x"y.ts');
    expect(unquotePath('"\\303\\251\\t\\\\x"')).toBe("é\t\\x");
    expect(unquotePath("plain")).toBe("plain");
  });

  it("does not take a changed line that looks like a header for a new file", () => {
    const files = parseGitDiff(
      "diff --git a/a.md b/a.md\n--- a/a.md\n+++ b/a.md\n@@ -1,2 +1,2 @@\n--- a/other\n+++ b/other\n diff --git a/z b/z\n",
    );
    expect(files).toHaveLength(1);
    expect(files[0]).toMatchObject({ path: "a.md", added: 1, removed: 1 });
  });

  it("does not take text after a lone carriage return for a new file", () => {
    const text =
      "diff --git a/a.txt b/a.txt\n--- a/a.txt\n+++ b/a.txt\n@@ -1 +1 @@\n-a\n+x\rdiff --git a/fake b/fake\rnew\n";
    expect(parseGitDiff(text).map((file) => file.path)).toEqual(["a.txt"]);
  });

  it("cuts a diff over the limit and a long line, and still counts every change", () => {
    const many = untrackedDiff("big.ts", `${"x".repeat(99)}\n`.repeat(2000));
    expect(many).toMatchObject({ cut: "diff-too-large", added: 2000 });
    expect(many.lines.map((line) => line.text).join("\n").length).toBeLessThanOrEqual(MAX_FILE_DIFF_CHARACTERS);
    const long = untrackedDiff("min.js", "y".repeat(MAX_FILE_DIFF_CHARACTERS * 2));
    expect(long.cut).toBe("long-lines");
    expect(long.lines[1]!.text.length).toBeLessThanOrEqual(MAX_SHOWN_LINE);
  });

  it("masks a credential and counts it without moving the line numbers", () => {
    const file = untrackedDiff("env.ts", "a\nAuthorization: Bearer abcdefghijklmnopqrstuvwx\nb\n");
    expect(JSON.stringify(file.lines)).not.toContain("abcdefghijklmnop");
    expect(file.redactions).toBeGreaterThan(0);
    expect(file.lines.at(-1)).toEqual({ kind: "add", line: 3, text: "b" });
  });

  it("shows an empty new file and names a file it did not read", () => {
    expect(untrackedDiff("empty.ts", "")).toMatchObject({ lines: [], added: 0 });
    expect(unreadDiff("x", "added", "not-read")).toMatchObject({ path: "x", cut: "not-read", lines: [] });
  });

  it.each([
    [
      "config",
      [
        "package.json",
        "tsconfig.build.json",
        "db/migrations/001.sql",
        "a/schema/x.ts",
        ".github/workflows/ci.yml",
        "vite.config.ts",
        ".env.example",
      ],
    ],
    ["source", ["src/a.ts", "app/Main.cs", "src/contest.ts", "Makefile"]],
    ["test", ["test/a.ts", "src/a.test.ts", "api/OrderTests.cs", "tests/x/y.py", "e2e/login.ts"]],
    ["docs", ["README.md", "docs/a.png", "CHANGELOG.md"]],
    [
      "generated",
      [
        "pnpm-lock.yaml",
        "dist/cli.js",
        ".harnix/tasks/a/task.json",
        "x.min.js",
        "test/a.golden.json",
        "a/__snapshots__/b.snap",
      ],
    ],
  ])("puts files in the group %s", (group, paths) => {
    for (const path of paths) expect(groupOf(path), path).toBe(group);
  });
});
