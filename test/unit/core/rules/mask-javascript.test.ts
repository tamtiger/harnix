import { describe, expect, it } from "vitest";

import { readImports } from "src/core/rules/imports.js";
import type { Language } from "src/core/rules/mask.js";

const read = (text: string, language: Language = "jsx") => {
  const { imports, complete } = readImports(text, language);
  return { shown: imports.map((item) => `${item.line} ${item.shown}`), complete };
};
const LAZY = 'const P = lazy(() => import("late"));';

/** Each text holds one import that a wrong guess about the text before it would hide or invent. */
describe("JavaScript reader", () => {
  it.each([
    [
      "a slash and star in element text",
      `const a = <p>Accepts image/* files</p>;\n${LAZY}\nconst b = <i>{/* x */}</i>;`,
    ],
    ["an apostrophe in element text", `const a = <p>it's</p>;\n${LAZY}\nconst b = <p>it's</p>;`],
    ["a backtick in element text", `const a = <p>\`</p>;\n${LAZY}\nconst b = <p>\`</p>;`],
    [
      "nested elements and expressions",
      `const a = <A b={{ c: "}" }} d='"'>{x.map((y) => <B key={y}>/*</B>)}</A>;\n${LAZY}`,
    ],
    ["a fragment and a closed element", `const a = <><br/>it's</>;\n${LAZY}`],
    ["an arrow in an attribute", `const a = <A on={() => 1 > 0} b>it's</A>;\n${LAZY}`],
    ["a comparison", `const a = b < c && d > e; const s = "it's";\n${LAZY}`],
    ["type parameters", `const f = <T,>(x: T) => x;\n${LAZY}\nconst g = <T extends object>(x: T) => x;`],
    ["an element after return", `function f() { return <p>it's</p> }\n${LAZY}`],
  ])("reads the import after %s", (_name, text) => {
    expect(read(text)).toEqual({ shown: ["2 late"], complete: true });
  });

  it.each([
    ["a regular expression after a condition", "if (s) /`+/.exec(s);\nimport a from 'late';\nif (s) /`+/.exec(s);"],
    ["a division after a call", "f(a) / 2;\nimport a from 'late'; f(a) / 2;"],
    ["a division after ++", "const q = i++ / 2;\nimport('late').then(() => q / 2);"],
    ["a property named like a keyword", "const q = a.return / 2;\nimport('late'); q / 2;"],
    ["an element-like cast", "const q = <any>b; const s = \"it's\";\nimport('late');"],
  ])("reads the import near %s", (_name, text) => {
    expect(read(text, "javascript")).toEqual({ shown: ["2 late"], complete: true });
  });

  it("reads an import inside an element and never one that is only its text", () => {
    expect(read('const a = <p on={() => import("in")}>import "no" from "no"</p>;').shown).toEqual(["1 in"]);
  });

  it("says when an element never ends", () => {
    expect(read("const a = <p>it's").complete).toBe(false);
  });
});
