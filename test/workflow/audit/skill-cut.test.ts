import { describe, expect, it } from "vitest";

import { PIPE_CUTTERS } from "src/commands/pretool-hint.js";
import type { Event } from "test/support/audit-modules.js";

type Counters = Record<string, number | Record<string, number>>;

const skillsModule = (await import(new URL("../../../scripts/audit/metrics/skills.mjs", import.meta.url).href)) as {
  SKILL_CUTTERS: string[];
};
const metrics = (await import(new URL("../../../scripts/audit/metrics.mjs", import.meta.url).href)) as {
  measureSession(events: Event[]): Counters;
};

const END_OF_SKILL = "-- end of skill --";
const load = (command: string, callId?: string): Event => ({ kind: "command", command, callId });
const result = (callId: string, text: string): Event => ({
  kind: "result",
  callId,
  length: text.length,
  text,
  failed: false,
});
const count = (events: Event[], name: string): unknown => metrics.measureSession(events)[name];

describe("truncatedLoads judges the result, not the pipe", () => {
  const command = "harnix skill harnix-plan --raw | head -c 9000";

  it("does not count a pipe whose result still ends with the end-of-skill line", () => {
    const events = [load(command, "a"), result("a", `# Skill\nbody\n${END_OF_SKILL}`)];

    expect(count(events, "truncatedLoads")).toBe(0);
    expect(count(events, "cutPipeLoads")).toBe(0);
  });

  it("counts a pipe whose readable result lacks the end-of-skill line", () => {
    const events = [load(command, "a"), result("a", "# Skill\nbody cut here")];

    expect(count(events, "truncatedLoads")).toBe(1);
    expect(count(events, "cutPipeLoads")).toBe(0);
  });

  it("counts a pipe with no readable result as cutPipeLoads only", () => {
    const events = [load(command, "a")];

    expect(count(events, "truncatedLoads")).toBe(0);
    expect(count(events, "cutPipeLoads")).toBe(1);
  });

  it("does not count a pipe whose result is an error, which says nothing about the cut", () => {
    const failed: Event = { kind: "result", callId: "a", length: 5, text: "error", failed: true };

    expect(count([load(command, "a"), failed], "truncatedLoads")).toBe(0);
  });

  it("does not count a skill load without a cutting pipe", () => {
    const events = [load("harnix skill harnix-plan --raw", "a"), result("a", "# Skill\nbody")];

    expect(count(events, "truncatedLoads")).toBe(0);
    expect(count(events, "cutPipeLoads")).toBe(0);
  });

  it("counts a lowercase select-object as a cut", () => {
    const events = [load("harnix skill harnix-plan --raw | select-object -first 40", "a"), result("a", "cut")];

    expect(count(events, "truncatedLoads")).toBe(1);
  });
});

describe("the hook and the audit cut the same commands", () => {
  it("lists the same lowercase pipe cutters", () => {
    const lower = (names: Iterable<string>): string[] => [...names].map((name) => name.toLowerCase()).sort();

    expect(lower(skillsModule.SKILL_CUTTERS)).toEqual(lower(PIPE_CUTTERS));
  });
});
