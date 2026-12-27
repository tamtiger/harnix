import { describe, expect, it } from "vitest";

import { readGitLeftovers } from "src/core/leftovers/git-state.js";

const runner =
  (status: string | Error, stashes: string | Error) =>
  (_cwd: string, args: readonly string[]): Promise<string> => {
    const answer = args[0] === "status" ? status : stashes;
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
  };
const nul = (lines: string[]): string => lines.map((line) => `${line}\0`).join("");

describe("readGitLeftovers", () => {
  it("counts changed files, commits the upstream lacks and stashes", async () => {
    const status = nul(["# branch.head v2", "# branch.upstream origin/v2", "# branch.ab +3 -0", "? a.ts", "? b/c.ts"]);

    await expect(readGitLeftovers("root", runner(status, "abc\ndef\n"))).resolves.toEqual({
      uncommittedFiles: 2,
      unpushedCommits: 3,
      stashes: 2,
    });
  });

  it.each([
    ["without an upstream", ["# branch.head v2"]],
    ["on a detached HEAD", ["# branch.head (detached)"]],
  ])("says unknown, not 0, for unpushed commits %s", async (_name, lines) => {
    await expect(readGitLeftovers("root", runner(nul(lines), ""))).resolves.toEqual({
      uncommittedFiles: 0,
      unpushedCommits: "unknown",
      stashes: 0,
    });
  });

  it("says unknown for every number when Git is missing, times out or the folder is no repository", async () => {
    const failed = new Error("git failed");

    await expect(readGitLeftovers("root", runner(failed, failed))).resolves.toEqual({
      uncommittedFiles: "unknown",
      unpushedCommits: "unknown",
      stashes: "unknown",
    });
  });
});
