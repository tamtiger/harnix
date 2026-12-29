import { describe, expect, it } from "vitest";

import {
  defaultDeveloperId,
  parseReportLimit,
  parseRepoMapDepth,
  parseRepoMapLimit,
  parseRepoMapOffset,
  parseRepoMapOutlineLimit,
  parseRepoMapPath,
  parseRepoMapSymbol,
  parseStaleDays,
  parseTaskLimit,
  validateRepoMapOptions,
  parseTaskStatus,
  platformFlagList,
  publicCliError,
  redactPublicErrorMessage,
} from "src/cli-helpers.js";

describe("CLI helpers", () => {
  it("normalizes default developer ID from environment", () => {
    expect(defaultDeveloperId({ USERNAME: "alice" })).toBe("alice");
    expect(defaultDeveloperId({ USER: "bob" })).toBe("bob");
    expect(defaultDeveloperId({})).toBe("developer");
    expect(defaultDeveloperId({ USER: "bad@#$name" })).toBe("bad-name");
  });

  it("parses and validates task and repo-map limits and options", () => {
    expect(parseTaskLimit("10")).toBe(10);
    expect(() => parseTaskLimit("0")).toThrow("--limit must be an integer between 1 and 100");
    expect(() => parseTaskLimit("abc")).toThrow("--limit must be an integer between 1 and 100");

    expect(parseTaskStatus("ready")).toBe("ready");
    expect(parseTaskStatus(undefined)).toBeUndefined();
    expect(() => parseTaskStatus("invalid")).toThrow("--status must be");

    expect(parseReportLimit("5", "status")).toBe(5);
    expect(() => parseReportLimit("60", "status")).toThrow("--limit must be an integer between 1 and 50");

    expect(parseRepoMapLimit("15")).toBe(15);
    expect(() => parseRepoMapLimit("25")).toThrow("--limit must be an integer between 1 and 20");
    expect(parseRepoMapOutlineLimit("40")).toBe(40);
    expect(() => parseRepoMapOutlineLimit("55")).toThrow("--limit must be an integer between 1 and 50");

    expect(parseRepoMapDepth("2")).toBe(2);
    expect(() => parseRepoMapDepth("5")).toThrow("--depth must be an integer between 1 and 3");

    expect(parseRepoMapPath("src/index.ts")).toBe("src/index.ts");
    expect(parseRepoMapPath("src/index.ts", "--outline")).toBe("src/index.ts");
    expect(parseRepoMapPath("src/index.ts", "--path")).toBe("src/index.ts");
    expect(() => parseRepoMapPath("src\\index.ts")).toThrow(
      "must be an exact normalized repository-relative POSIX path",
    );
    expect(parseRepoMapSymbol("OrderService")).toBe("OrderService");
    expect(() => parseRepoMapSymbol("   ")).toThrow("--symbol must contain 1 to 128 characters");
  });

  it("formats and redacts public CLI error messages", () => {
    const errorResult = publicCliError("Something went wrong", 2);
    expect(errorResult).toEqual({
      generator: "harnix",
      schemaVersion: 1,
      ok: false,
      error: { exitCode: 2, message: "Something went wrong" },
    });

    const redacted = redactPublicErrorMessage(new Error("Failed token=secret123 in /tmp/secret/dir"));
    expect(redacted).not.toContain("secret123");
    expect(redacted).toContain("[REDACTED]");
  });

  it("keeps a repository-relative path that merely contains a tmp or home segment", () => {
    const command = "dotnet test .harnix/tmp/App.Tests.csproj --logger x/home/y/z";
    expect(redactPublicErrorMessage(new Error(`declared command is: ${command}`))).toBe(
      `declared command is: ${command}`,
    );
    expect(redactPublicErrorMessage(new Error("Cannot read /tmp/work/file now"))).toContain("[PATH]");
  });

  it("redacts every absolute POSIX path and leaves relative paths and prose alone", () => {
    for (const path of ["/root/.config/x.json", "/opt/app/data", "/etc/harnix/conf", "/srv/a/b/c"]) {
      const redacted = redactPublicErrorMessage(new Error(`Cannot read ${path} now`));
      expect(redacted).not.toContain(path);
      expect(redacted).toContain("[PATH]");
    }
    const plain = "Use src/core/a.ts and/or --set-check/--set-paths; see /health";
    expect(redactPublicErrorMessage(new Error(plain))).toBe(plain);
  });

  it("formats platform flag lists", () => {
    const flags = platformFlagList();
    expect(flags).toContain("--kiro");
    expect(flags).toContain("--antigravity");
  });

  it("parses --days for tasks --stale as an integer between 1 and 3650", () => {
    expect(parseStaleDays("14")).toBe(14);
    expect(parseStaleDays("3650")).toBe(3650);
    for (const bad of ["0", "3651", "x", "1.5", ""]) expect(() => parseStaleDays(bad)).toThrow(/--days/u);
  });
});

describe("validateRepoMapOptions --body", () => {
  it("accepts --body with --outline and --symbol", () => {
    expect(() => validateRepoMapOptions({ body: true, outline: "src/a.ts", symbol: "run" })).not.toThrow();
  });

  it("rejects --body without --symbol and names the command to use", () => {
    expect(() => validateRepoMapOptions({ body: true, outline: "src/a.ts" })).toThrow(
      /--body requires repo-map --outline and --symbol.*harnix repo-map --outline <path> --symbol <name> --body/su,
    );
  });

  it("rejects --body without --outline", () => {
    expect(() => validateRepoMapOptions({ body: true, query: "x" })).toThrow(/--body requires repo-map --outline/u);
  });
});

describe("validateRepoMapOptions --format", () => {
  it.each([{ query: "x" }, { outline: "src/a.ts" }, { refs: "run" }, { impact: "src/a.ts" }, { tests: "src/a.ts" }])(
    "accepts --format compact with %j",
    (mode) => {
      expect(() => validateRepoMapOptions({ ...mode, format: "compact" })).not.toThrow();
    },
  );

  it.each([{ refresh: true }, { events: true }, {}])("rejects --format with %j and lists the valid modes", (mode) => {
    expect(() => validateRepoMapOptions({ ...mode, format: "compact" })).toThrow(
      /--format requires repo-map --query, --outline, --refs, --impact, --tests, --context or --changed/u,
    );
  });

  it("keeps the outline format for --query only", () => {
    expect(() => validateRepoMapOptions({ format: "outline", query: "x" })).not.toThrow();
    expect(() => validateRepoMapOptions({ format: "outline", refs: "run" })).toThrow(/outline.*only.*--query/su);
  });

  it("refuses --body together with --format compact", () => {
    expect(() => validateRepoMapOptions({ body: true, format: "compact", outline: "src/a.ts", symbol: "run" })).toThrow(
      /--body cannot be combined with --format compact/u,
    );
  });

  it("accepts --source-only only with --query and without --workspace", () => {
    expect(() => validateRepoMapOptions({ query: "x", sourceOnly: true })).not.toThrow();
    for (const options of [
      { sourceOnly: true },
      { refs: "run", sourceOnly: true },
      { query: "x", sourceOnly: true, workspace: true },
    ])
      expect(() => validateRepoMapOptions(options)).toThrow(/--source-only requires repo-map --query/u);
  });

  it("tells which repo-map actions --workspace works with and where --refs runs instead", () => {
    expect(() => validateRepoMapOptions({ refs: "run", workspace: true })).not.toThrow();
    expect(() => validateRepoMapOptions({ impact: "a.ts", workspace: true })).toThrow(
      /--workspace requires repo-map --query, --refs, --events, or --refresh\.\nGợi ý: .*(project|--path)/su,
    );
    for (const extra of [{ path: "a.ts" }, { offset: "2" }])
      expect(() => validateRepoMapOptions({ refs: "run", workspace: true, ...extra })).toThrow(
        /--refs --workspace takes neither --path nor --offset/u,
      );
  });

  it("accepts --offset only with --refs and parses it as an integer up to 10000", () => {
    expect(() => validateRepoMapOptions({ offset: "20", refs: "run" })).not.toThrow();
    expect(() => validateRepoMapOptions({ offset: "20", outline: "src/a.ts" })).not.toThrow();
    expect(() => validateRepoMapOptions({ offset: "20", query: "run" })).toThrow(
      /--offset requires repo-map --refs, --outline or --changed/u,
    );
    expect(parseRepoMapOffset("0")).toBe(0);
    expect(parseRepoMapOffset("10000")).toBe(10_000);
    for (const bad of ["-1", "1.5", "x", "10001", ""]) expect(() => parseRepoMapOffset(bad)).toThrow(/--offset/u);
  });
});
