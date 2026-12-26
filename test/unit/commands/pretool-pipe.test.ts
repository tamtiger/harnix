import { describe, expect, it } from "vitest";

import { isLongOutputPipe, tokenize } from "src/commands/pretool-pipe.js";

describe("isLongOutputPipe", () => {
  it.each([
    "npm test 2>&1 | tail -20",
    "pnpm run build | head -50",
    "cd web && pnpm test:unit | grep -i fail",
    "pnpm exec vitest run test/a.test.ts | tail -5",
    "npx tsc --noEmit | head",
    "dotnet test | grep Failed",
    "cargo build 2>&1 | tail",
    "CI=1 npm run lint | grep error",
    "python -m pytest -q | tail -3",
    "npm test | Select-Object -Last 20",
    "npm test | tee out.log | tail; npx jest | tail",
  ])("flags %s", (command) => expect(isLongOutputPipe(command)).toBe(true));

  it.each([
    "npm test",
    "npm test | tee out.log",
    "cat build.log | tail",
    "git log | head -5",
    "npm ls | grep vitest",
    "npx vitest --version | head -1",
    "npm test || tail out.log",
    "npm test; ls | head",
    "echo 'npm test | tail'",
    "make -n | head",
    "grep -rn build src | head",
    "npm test | tail 'open quote",
    "",
  ])("leaves %j alone", (command) => expect(isLongOutputPipe(command)).toBe(false));

  it("ignores a value that is not a command", () => {
    expect(isLongOutputPipe(undefined)).toBe(false);
    expect(isLongOutputPipe(`npm test | tail ${"x".repeat(5000)}`)).toBe(false);
  });
});

describe("tokenize", () => {
  it("keeps a quoted separator in its token and gives up on an open quote", () => {
    expect(tokenize("a 'b | c' && d")).toEqual(["a", "b | c", "&&", "d"]);
    expect(tokenize("a 'b")).toBeUndefined();
  });
});
