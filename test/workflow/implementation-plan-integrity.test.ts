import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { createProgram } from "src/cli-program.js";

const read = (path: string): Promise<string> => readFile(join(process.cwd(), path), "utf8");
const TITLE = "# Harnix Implementation Plan";

/** Numbers of the `##` and `###` headings, in order, without the lines of fenced code. */
function sectionNumbers(text: string): string[] {
  let fenced = false;
  return text.split("\n").flatMap((line) => {
    if (line.startsWith("```")) fenced = !fenced;
    const number = fenced ? undefined : /^#{2,3} (\d+(?:\.\d+)?)\.? /u.exec(line)?.[1];
    return number === undefined ? [] : [number];
  });
}

describe("docs/IMPLEMENTATION_PLAN.md integrity", () => {
  it("has its title only on the first line, so no edit spliced the file head into a paragraph", async () => {
    const lines = (await readFile(resolve("docs", "IMPLEMENTATION_PLAN.md"), "utf8")).split("\n");

    expect(lines[0]).toBe(TITLE);
    expect(lines.slice(1).filter((line) => line.includes(TITLE))).toEqual([]);
  });

  it("states every numbered section once, so the contract cannot drift between two copies", async () => {
    const text = await readFile(resolve("docs", "IMPLEMENTATION_PLAN.md"), "utf8");
    const found = sectionNumbers(text);

    expect(found.filter((number, index) => found.indexOf(number) !== index)).toEqual([]);
    for (const number of ["1", "2", "3", ...Array.from({ length: 25 }, (_, index) => `4.${String(index + 1)}`)])
      expect(found, `section ${number}`).toContain(number);
    expect(sectionNumbers("## 1. A\n```\n## 1. in code\n```\n### 4.2 B\r\n## 1. A")).toEqual(["1", "4.2", "1"]);
  });

  it("keeps item (10) complete: the slug regex ends with $ and the length limit follows", async () => {
    const text = await readFile(resolve("docs", "IMPLEMENTATION_PLAN.md"), "utf8");
    const items = text.split("\n").flatMap((line) => line.match(/\(10\) `workflow --init[^]*?Mode\./gu) ?? []);

    expect(items).toHaveLength(1);
    for (const item of items) {
      expect(item).toContain("(`^[a-z0-9]+(?:-[a-z0-9]+)*$`, tối đa 60 ký tự); title có ký tự ngoài ASCII");
      expect(item).toContain("title ASCII vẫn tự sinh slug");
    }
  });
});

describe("docs/HARNIX_PRD.md", () => {
  it("counts the public commands the CLI really has, in both places that state the number", async () => {
    const words: Record<number, [string, string]> = {
      18: ["mười tám", "eighteen"],
      19: ["mười chín", "nineteen"],
      20: ["hai mươi", "twenty"],
    };
    const commands = createProgram().commands.filter((command) => !(command as { _hidden?: boolean })._hidden);
    const [vietnamese, english] = words[commands.length] ?? ["?", "?"];
    const prd = await read("docs/HARNIX_PRD.md");

    expect(prd).toContain(`Có ${vietnamese} public commands.`);
    expect(prd).toContain(`all ${english} public commands`);
    expect(await read("docs/IMPLEMENTATION_PLAN.md")).toContain(`the ${english}-command public contract`);
  });

  it("names guide paths that exist", async () => {
    const prd = await read("docs/HARNIX_PRD.md");

    for (const [stated, sample] of [
      ["src/guides/common.md", "src/guides/common.md"],
      ["src/guides/languages/<language>.md", "src/guides/languages/typescript.md"],
      ["src/guides/topics/<topic>.md", "src/guides/topics/web-testing.md"],
    ] as const) {
      expect(prd).toContain(`\`${stated}\``);
      await expect(read(sample)).resolves.not.toBe("");
    }
  });
});

describe("docs/HARNESS_RESEARCH.md", () => {
  it("numbers each section once and covers all six platforms in section 4", async () => {
    const text = await read("docs/HARNESS_RESEARCH.md");
    const numbers = [...text.matchAll(/^#{2,3} (\d+(?:\.\d+)?)\.? /gmu)].map((match) => match[1]);
    const platforms = text.slice(text.indexOf("## 4. "), text.indexOf("## 5. "));

    expect(numbers.length).toBeGreaterThan(20);
    expect(numbers.filter((number, index) => numbers.indexOf(number) !== index)).toEqual([]);
    for (const platform of ["Codex", "Kiro", "Antigravity", "Claude Code", "OpenCode", "Cursor"])
      expect(platforms).toMatch(new RegExp(`^### ${platform}\\r?$`, "mu"));
  });
});
