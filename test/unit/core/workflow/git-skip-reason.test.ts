import { describe, expect, it } from "vitest";

import { gitSkipReason, gitSkippedAdvisory } from "src/core/workflow/git-skip-reason.js";

describe("gitSkipReason", () => {
  it("calls a killed or timed-out process git-timeout", () => {
    expect(gitSkipReason(Object.assign(new Error("Command failed"), { killed: true, signal: "SIGTERM" }))).toBe(
      "git-timeout",
    );
    expect(gitSkipReason(Object.assign(new Error("x"), { code: "ETIMEDOUT" }))).toBe("git-timeout");
  });

  it("calls a missing repository or a missing git executable no-git", () => {
    expect(gitSkipReason(new Error("fatal: not a git repository"))).toBe("no-git");
    expect(gitSkipReason(Object.assign(new Error("spawn git ENOENT"), { code: "ENOENT" }))).toBe("no-git");
    expect(gitSkipReason(new Error("git was not found on PATH."))).toBe("no-git");
    expect(
      gitSkipReason(Object.assign(new Error("failed"), { stderr: "fatal: not a git repository (or any parent)" })),
    ).toBe("no-git");
  });

  it("calls every other failure git-failed", () => {
    expect(gitSkipReason(new Error("fatal: bad revision 'HEAD'"))).toBe("git-failed");
    expect(gitSkipReason("boom")).toBe("git-failed");
  });
});

describe("gitSkippedAdvisory", () => {
  it("names the check and the reason for git-timeout and git-failed", () => {
    expect(gitSkippedAdvisory("diff size", "git-timeout")).toEqual([
      "Advisory skipped (diff size): git-timeout. Git did not answer, so this check says nothing.",
    ]);
    expect(gitSkippedAdvisory("early edits", "git-failed")[0]).toContain("git-failed");
  });

  it("stays silent without Git", () => {
    expect(gitSkippedAdvisory("diff size", "no-git")).toEqual([]);
  });
});
