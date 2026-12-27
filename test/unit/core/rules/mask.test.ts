import { describe, expect, it } from "vitest";

import { maskSource, type Language } from "src/core/rules/mask.js";

const mask = (text: string, language: Language) => {
  const result = maskSource(text, language);
  expect(result.code, text).toHaveLength(text.length);
  expect(result.code.split("\n").length, text).toBe(text.split("\n").length);
  return result;
};

describe("source mask", () => {
  it.each<[Language, string, string]>([
    ["javascript", 'a("x") // b', 'a(" ")     '],
    ["javascript", "a /* b\nc */ d", "a     \n     d"],
    ["javascript", "x = `a${b(`c`)}d` + e", "x = ` ${b(` `)} ` + e"],
    ["javascript", "x = /[\"'/]`/g; y = 'z'", "x = /      /g; y = ' '"],
    ["javascript", "a / b / 'c'", "a / b / ' '"],
    ["javascript", "return /'/.test(a)", "return / /.test(a)"],
    ["javascript", "const s = '😀'; f('a')", "const s = '  '; f(' ')"],
    ["component", "<p>it's</p>\n<script>import 'a'</script>", "           \n        import ' '         "],
    ["csharp", 'a = @"x""y\nz"; b = "c\\"d"; // e', 'a = @"    \n "; b = "    ";     '],
    ["csharp", 'a = """x "q" y"""; c = \'"\';', 'a = """       """; c = \' \';'],
    ["python", "a = '''x\n'y' ''' # z", "a = ''' \n    '''    "],
    ["python", "a = 'it\\'s' + \"b\"", "a = '     ' + \" \""],
    ["php", "<b>use A;</b><?php $a = 'x'; # y ?> z", "                   $a = ' ';         "],
    ["php", "<?php\n#[Attr]\n$a = <<<EOT\nuse B;\nEOT;", "     \n#[Attr]\n$a =       \n      \n   ;"],
  ])("blanks comments and strings of %s: %s", (language, text, expected) => {
    expect(mask(text, language)).toEqual({ code: expected, complete: true });
  });

  it.each<[Language, string]>([
    ["javascript", "a /* b"],
    ["javascript", "x = `a"],
    ["javascript", "x = `a${b"],
    ["csharp", 'x = @"a'],
    ["csharp", 'x = """a'],
    ["python", "x = '''a"],
    ["php", "<?php $x = 'a"],
    ["php", "<?php $x = <<<EOT\na"],
  ])("says when %s text never ends: %s", (language, text) => {
    expect(mask(text, language).complete).toBe(false);
  });

  it("stops an unfinished plain string at the end of its line", () => {
    expect(mask("x = 'a\nimport 'b'", "javascript")).toEqual({ code: "x = ' \nimport ' '", complete: true });
  });

  it("reads a large file in linear time", () => {
    const started = performance.now();
    for (const text of ["`${", "/", "'", '"', "/*", "a/b ", "<<<A\n"])
      for (const language of ["javascript", "csharp", "python", "php"] as const)
        maskSource(`<?php ${text.repeat(60_000)}`, language);
    expect(performance.now() - started).toBeLessThan(8000);
  });
});
