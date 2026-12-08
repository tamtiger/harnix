import { describe, expect, it } from "vitest";

import { MAX_TOOL_SUGGESTIONS, commandShape, suggestTools } from "src/core/journal/tool-suggestions.js";

const focused = "pnpm vitest run test/unit/core/journal/learning.test.ts";

describe("commandShape", () => {
  it("keeps words and flags and replaces paths and values with <arg>", () => {
    expect(commandShape(focused)).toBe("pnpm vitest run <arg>");
    expect(commandShape("pnpm vitest run test/a.test.ts test/b.test.ts --coverage.enabled=false")).toBe(
      "pnpm vitest run <arg>",
    );
    expect(commandShape("dotnet test --no-build --filter Foo")).toBe("dotnet test --no-build --filter <arg>");
    expect(commandShape("mycli login --token ghp1234abcd")).toBe("mycli login --token <arg>");
    expect(commandShape("mycli login ghp1234abcdef")).toBe("mycli login <arg>");
    expect(commandShape("pnpm test:gates")).toBe("pnpm test:gates");
  });

  it("returns undefined for a shell chain, an empty command or a command that carries a secret", () => {
    expect(commandShape("pnpm build && pnpm test")).toBeUndefined();
    expect(commandShape("echo hi | tee out.txt")).toBeUndefined();
    expect(commandShape("   ")).toBeUndefined();
    expect(commandShape("curl -H api_key=abcdef123456 https://example.test")).toBeUndefined();
  });
});

describe("suggestTools", () => {
  const tasks = (...commandsPerTask: string[][]) =>
    commandsPerTask.map((commands, index) => ({ taskId: `20261001-00000${index}-task`, commands }));

  it("suggests a script for a shape used by at least three different tasks", () => {
    const result = suggestTools(
      tasks([focused], ["pnpm vitest run test/other.test.ts"], ["pnpm vitest run test/third.test.ts"]),
    );

    expect(result).toEqual([expect.objectContaining({ kind: "script", shape: "pnpm vitest run <arg>", tasks: 3 })]);
    expect(result[0]?.hint).toContain("package.json script");
  });

  it("does not count one task twice and ignores shapes used by fewer than three tasks", () => {
    expect(suggestTools(tasks([focused, focused, focused], [focused]))).toEqual([]);
  });

  it("skips a shape that already invokes a known script", () => {
    const known = new Set(["test:gates"]);

    expect(
      suggestTools(tasks(["pnpm test:gates"], ["pnpm test:gates"], ["pnpm test:gates"]), { knownScripts: known }),
    ).toEqual([]);
    expect(
      suggestTools(tasks(["pnpm run test:gates"], ["pnpm run test:gates"], ["pnpm run test:gates"]), {
        knownScripts: known,
      }),
    ).toEqual([]);
  });

  it("suggests a skill for two shapes that appear together in at least three tasks", () => {
    const result = suggestTools(
      tasks(
        ["pnpm lint", "pnpm vitest run a.test.ts"],
        ["pnpm lint", "pnpm vitest run b.test.ts"],
        ["pnpm vitest run c.test.ts", "pnpm lint"],
      ),
    );

    const skill = result.find((item) => item.kind === "skill");
    expect(skill).toMatchObject({ kind: "skill", tasks: 3, steps: ["pnpm lint", "pnpm vitest run <arg>"] });
    expect(skill?.draft).toContain("pnpm lint");
  });

  it("orders by task count then shape and caps the list", () => {
    const many = Array.from(
      { length: MAX_TOOL_SUGGESTIONS + 3 },
      (_, index) => `tool${String.fromCharCode(97 + index)} run`,
    );
    const result = suggestTools(tasks(many, many, many));

    expect(result.filter((item) => item.kind === "script")).toHaveLength(MAX_TOOL_SUGGESTIONS);
    expect(result.length).toBeLessThanOrEqual(MAX_TOOL_SUGGESTIONS);
  });
});
