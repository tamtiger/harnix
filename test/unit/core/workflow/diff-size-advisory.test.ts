import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { diffSizeAdvisories } from "src/core/workflow/diff-size-advisory.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();

const numstat = (...rows: string[]) => rows.map((row) => `${row}\n`).join("");

function gitRunner(options: { numstat?: string; others?: string[]; fail?: Error } = {}) {
  return async (_cwd: string, args: readonly string[]) => {
    if (options.fail !== undefined) throw options.fail;
    if (args.includes("rev-parse")) return "";
    if (args.includes("diff")) return options.numstat ?? "";
    if (args.includes("ls-files")) return (options.others ?? []).map((path) => `${path}\0`).join("");
    return "";
  };
}

describe("diffSizeAdvisories", () => {
  it("names the measures and the thresholds when the changed lines exceed 400", async () => {
    const root = await temporaryRepository();

    const found = await diffSizeAdvisories(root, gitRunner({ numstat: numstat("300\t150\tsrc/a.ts") }));

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("450");
    expect(found[0]).toContain("400");
    expect(found[0]).toContain("8 files");
  });

  it("speaks when more than 8 files changed, even with few lines", async () => {
    const root = await temporaryRepository();
    const rows = Array.from({ length: 9 }, (_, index) => `1\t1\tsrc/f${index}.ts`);

    const found = await diffSizeAdvisories(root, gitRunner({ numstat: numstat(...rows) }));

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("9 files");
  });

  it("speaks when one file changed more than 200 lines and names that file", async () => {
    const root = await temporaryRepository();

    const found = await diffSizeAdvisories(
      root,
      gitRunner({ numstat: numstat("150\t60\tsrc/big.ts", "2\t2\tsrc/s.ts") }),
    );

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("src/big.ts");
  });

  it("stays silent at the thresholds themselves", async () => {
    const root = await temporaryRepository();
    const rows = Array.from({ length: 8 }, (_, index) => `25\t25\tsrc/f${index}.ts`);

    expect(await diffSizeAdvisories(root, gitRunner({ numstat: numstat(...rows) }))).toEqual([]);
  });

  it("ignores .harnix paths, binary rows and lines that are not numstat rows", async () => {
    const root = await temporaryRepository();

    const found = await diffSizeAdvisories(
      root,
      gitRunner({
        numstat: numstat("900\t900\t.harnix/tasks/x/task.json", "-\t-\tdocs/logo.png", "not a row", "1\t1\tsrc/a.ts"),
      }),
    );

    expect(found).toEqual([]);
  });

  it("counts the lines of untracked files", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "src/new.ts"), "line\n".repeat(450));

    const found = await diffSizeAdvisories(root, gitRunner({ others: ["src/new.ts", ".harnix/tmp/x.json"] }));

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("src/new.ts");
  });

  it("says why it was skipped when Git times out or fails, and stays silent without Git", async () => {
    const root = await temporaryRepository();

    const timeout = await diffSizeAdvisories(
      root,
      gitRunner({ fail: Object.assign(new Error("Command failed"), { killed: true, signal: "SIGTERM" }) }),
    );
    expect(timeout.join("\n")).toContain("git-timeout");

    const failed = await diffSizeAdvisories(root, gitRunner({ fail: new Error("fatal: bad revision 'HEAD'") }));
    expect(failed.join("\n")).toContain("git-failed");

    expect(await diffSizeAdvisories(root, gitRunner({ fail: new Error("fatal: not a git repository") }))).toEqual([]);
  });
});
