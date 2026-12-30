import { describe, expect, it } from "vitest";

import { commandHints, splitHint } from "src/cli-hints.js";
import { createProgram } from "src/cli-program.js";

describe("cli hints", () => {
  it("splits a Gợi ý line or a Commander suggestion off the message", () => {
    expect(splitHint("Bad.\nGợi ý: làm X.")).toEqual({ message: "Bad.", hint: "làm X." });
    expect(splitHint("error: unknown option '--x'\n(Did you mean --y?)")).toEqual({
      message: "error: unknown option '--x'",
      hint: "Did you mean --y?",
    });
    expect(splitHint("Plain.")).toEqual({ message: "Plain." });
  });

  it("names the command that owns an option used on the wrong command", () => {
    const message = commandHints(
      createProgram(),
      ["node", "harnix", "status", "--yes"],
      "error: unknown option '--yes'",
    );

    expect(message).toMatch(/--yes không thuộc harnix status; nó dùng với harnix /u);
  });

  it("reminds that the --run-check command goes after --", () => {
    const argv = ["node", "harnix", "workflow", "--run-check", "c", "pnpm", "-C", "x"];

    expect(commandHints(createProgram(), argv, "error: unknown option '-C'")).toContain("-- <exe>");
  });

  it("does not take an option for the command name", () => {
    const message = commandHints(
      createProgram(),
      ["node", "harnix", "--limit", "3"],
      "error: unknown option '--limit'",
    );

    expect(message).not.toContain("harnix --limit;");
  });

  it("drops the suggestion of a sibling option once it knows which command owns the flag", () => {
    const argv = ["node", "harnix", "status", "--yes"];
    const message = commandHints(
      createProgram(),
      argv,
      "error: unknown option '--yes'" + "\n" + "(Did you mean --summary?)",
    );

    expect(message).toMatch(/--yes không thuộc harnix status/u);
    expect(message).not.toContain("Did you mean");
  });

  it("names the right flag or command for a --brief or --inspect used on the wrong command", () => {
    const run = (name: string, flag: string) =>
      commandHints(createProgram(), ["node", "harnix", name, flag], `error: unknown option '${flag}'`);

    expect(run("pause", "--brief")).toContain("harnix status --summary");
    expect(run("repo-map", "--brief")).toContain("--format compact");
    expect(run("status", "--inspect")).toContain("harnix workflow --inspect");
    expect(run("status", "--inspect")).toContain("harnix status --explain");
  });

  it("points workflow --criteria or --summary without a value at the status command that lists them", () => {
    const run = (command: string, option: string) =>
      commandHints(
        createProgram(),
        ["node", "harnix", command, option.split(" ")[0]!],
        `error: option '${option}' argument missing`,
      );

    expect(run("workflow", "--criteria <ids>")).toContain("harnix status --criteria");
    expect(run("workflow", "--summary <text>")).toContain("harnix status --summary");
    expect(run("workflow", "--goal <text>")).not.toContain("harnix status");
  });

  it("leaves a message without a known hint unchanged", () => {
    expect(commandHints(createProgram(), ["node", "harnix", "status"], "Other.")).toBe("Other.");
  });

  it("points an unknown command at harnix update, the nearest command, or nothing", () => {
    const run = (name: string) =>
      commandHints(createProgram(), ["node", "harnix", name], `error: unknown command '${name}'`);

    expect(run("facts")).toMatch(/Gợi ý: Dùng harnix update/u);
    expect(run("statuz")).toMatch(/Có phải ý bạn là harnix status\?/u);
    expect(run("internal")).toBe("error: unknown command 'internal'");
  });

  it("says a command takes no arguments when one is given", () => {
    const message = commandHints(
      createProgram(),
      ["node", "harnix", "status", "foo"],
      "error: too many arguments for 'status'. Expected 0 arguments but got 1.",
    );

    expect(message).toMatch(/Gợi ý: harnix status không nhận đối số/u);
  });
});

describe("a value flag with no value", () => {
  const hintFor = (argv: string[], message: string) => commandHints(createProgram(), argv, message);

  it("names the flag and gives the full --with-check example", () => {
    const answer = splitHint(
      hintFor(
        ["node", "harnix", "workflow", "--init", "--title", "T", "--with-check"],
        "error: option '--with-check <spec>' argument missing",
      ),
    );

    expect(answer.message).toBe("error: option '--with-check <spec>' argument missing");
    expect(answer.hint).toMatch(
      /--with-check cần một giá trị ngay sau cờ.*--with-check "id=chk-1;command=pnpm test;criteria=ac-1;input=src\/\*\*"/u,
    );
  });

  it("gives the generic form for any other value flag", () => {
    const answer = splitHint(
      hintFor(["node", "harnix", "workflow", "--set-check"], "error: option '--set-check <id>' argument missing"),
    );

    expect(answer.hint).toMatch(/--set-check cần một giá trị ngay sau cờ \(--set-check <id>\)/u);
  });
});

describe("a mistyped option", () => {
  it("names the nearest option of the same command", () => {
    const hinted = commandHints(
      createProgram(),
      ["node", "harnix", "workflow", "--prefligth"],
      "error: unknown option '--prefligth'",
    );

    expect(hinted).toContain("--preflight");
  });
});
