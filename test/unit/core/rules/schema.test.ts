import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { findProjectRulesCommand, parseProjectRules, readProjectRules } from "src/core/rules/schema.js";
import { buildVerifyPlan } from "src/core/stack/verify-plan.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const createFixture = useTemporaryRepositories("harnix-rules-");
const rule = (more = "", id = "a-rule"): string =>
  `  - id: ${id}\n    reason: Vì sao\n    files: ["src/**"]\n${more || '    forbidText: ["x"]\n'}`;
const file = (...rules: string[]): string => `schemaVersion: 1\nrules:\n${rules.join("")}`;

describe("project rules file", () => {
  it("reads both kinds of rule", () => {
    expect(
      parseProjectRules(
        file(
          rule(
            '    except: ["./src/old/**"]\n    forbidImport: ["src/commands/**", "commander", "App\\\\Models"]\n',
            "one",
          ),
          rule('    forbidText: ["console.log("]\n', "two"),
        ),
      ),
    ).toEqual([
      {
        id: "one",
        reason: "Vì sao",
        files: ["src/**"],
        except: ["src/old/**"],
        forbidImport: ["src/commands/**", "commander", "App\\Models"],
      },
      { id: "two", reason: "Vì sao", files: ["src/**"], except: [], forbidText: ["console.log("] },
    ]);
  });

  it.each([
    ["an empty file", "", /must hold schemaVersion and rules/u],
    ["broken YAML", "rules: [", /not valid YAML/u],
    ["another version", "schemaVersion: 2\nrules: []", /schemaVersion must be 1/u],
    ["no rule", "schemaVersion: 1\nrules: []", /rules must be a non-empty list/u],
    ["an unknown field of the file", `${file(rule())}extra: 1\n`, /file: unknown field "extra"/u],
    ["a rule that is text", "schemaVersion: 1\nrules: [abc]", /rules\[0\]: must be an object/u],
    ["a bad id", file(rule("", "Bad Id")), /rules\[0\]: id must be/u],
    ["an id used twice", file(rule(), rule()), /rules\[1\] \(a-rule\): id is used twice/u],
    [
      "an unknown field of a rule",
      file(rule('    forbidtext: ["x"]\n')),
      /rules\[0\] \(a-rule\): unknown field "forbidtext"/u,
    ],
    [
      "both kinds",
      file(rule('    forbidText: ["x"]\n    forbidImport: ["y"]\n')),
      /exactly one of forbidImport and forbidText/u,
    ],
    ["neither kind", file(rule("    except: [a]\n")), /exactly one of/u],
    [
      "a glob above the repository",
      file(rule().replace("src/**", "../x/**")),
      /a-rule\)\.files: "\.\.\/x\/\*\*" must be a path inside/u,
    ],
    ["an absolute glob", file(rule().replace("src/**", "C:/x")), /must be a path inside/u],
    ["another wildcard", file(rule().replace("src/**", "src/*.{ts,js}")), /wildcard other than/u],
    [
      "another wildcard in forbidImport",
      file(rule('    forbidImport: ["a?"]\n')),
      /forbidImport: "a\?" uses a wildcard/u,
    ],
    ["an empty list", file(rule("    forbidText: []\n")), /forbidText: must be a non-empty list/u],
    ["an entry that is a number", file(rule("    forbidText: [1]\n")), /every entry is one line of text/u],
    ["no reason", file(rule().replace("Vì sao", '""')), /reason must say why/u],
    [
      "more than 100 rules",
      file(...Array.from({ length: 101 }, (_, index) => rule("", `r-${index}`))),
      /rules: at most 100/u,
    ],
    ["an alias", "schemaVersion: 1\nx: &x [1]\nrules: *x\n", /not valid YAML/u],
  ])("refuses %s and says where", (_name, text, message) => {
    expect(() => parseProjectRules(text)).toThrow(message);
  });

  it("refuses aliases that would expand without end, quickly", () => {
    const levels = Array.from(
      { length: 12 },
      (_, index) => `a${index + 1}: &a${index + 1} [${`*a${index},`.repeat(9)}]`,
    );
    const started = performance.now();
    expect(() => parseProjectRules(`a0: &a0 [x]\n${levels.join("\n")}`)).toThrow(/not valid YAML/u);
    expect(performance.now() - started).toBeLessThan(2000);
  });

  it("is absent without the file, and verify-plan then prints no rules field", async () => {
    const root = await createFixture();
    expect(await readProjectRules(root)).toBeUndefined();
    expect(await findProjectRulesCommand(root)).toBeUndefined();
    expect(await buildVerifyPlan(root)).not.toHaveProperty("rules");
    await mkdir(join(root, ".harnix", "spec"), { recursive: true });
    await writeFile(join(root, ".harnix", "spec", "rules.yaml"), file(rule()));
    expect(await readProjectRules(root)).toHaveLength(1);
    expect((await buildVerifyPlan(root)).rules).toBe("harnix tool rules");
  });
});
