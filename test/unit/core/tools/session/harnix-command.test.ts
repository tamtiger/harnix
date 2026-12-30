import { describe, expect, it } from "vitest";

import { cliSkillLoadsIn, runsHarnix } from "src/core/tools/session/harnix-command.js";

describe("harnix commands seen in a shell call", () => {
  it("counts each whole-skill load, not a reference or a search for the words", () => {
    expect(cliSkillLoadsIn("cd x && harnix skill harnix-plan --raw; harnix.cmd skill --raw harnix-verify")).toBe(2);
    expect(cliSkillLoadsIn("harnix skill harnix-plan --reference epic")).toBe(0);
    expect(cliSkillLoadsIn('grep -n "harnix skill x --raw" notes.md')).toBe(0);
  });

  it("tells a harnix call from a wrapper of another command", () => {
    expect(runsHarnix("harnix workflow --preflight")).toBe(true);
    expect(runsHarnix("cd a && harnix status")).toBe(true);
    expect(runsHarnix("harnix tool run-summary -- pnpm test")).toBe(false);
    expect(runsHarnix("harnix workflow --run-check chk-1")).toBe(false);
    expect(runsHarnix("grep harnix README.md")).toBe(false);
  });
});
