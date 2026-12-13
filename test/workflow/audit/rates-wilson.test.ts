import { describe, expect, it } from "vitest";

interface Interval {
  readonly low: number;
  readonly high: number;
}
interface Rate {
  readonly ci: Interval | null;
  readonly withinNoise: boolean;
}

const { ratesOf, wilsonInterval } = (await import(
  new URL("../../../scripts/audit/rates.mjs", import.meta.url).href
)) as {
  ratesOf(counters: Record<string, number>): Record<string, Rate>;
  wilsonInterval(n: number, d: number): Interval | null;
};

describe("wilsonInterval", () => {
  it("returns null for an empty sample", () => {
    expect(wilsonInterval(0, 0)).toBeNull();
  });

  it("pins the 95% interval of the rates the audit reported", () => {
    const cases: readonly [number, number, number, number][] = [
      [1, 16, 0.011, 0.283],
      [6, 17, 0.173, 0.587],
      [40, 362, 0.082, 0.147],
    ];
    for (const [n, d, low, high] of cases) {
      const interval = wilsonInterval(n, d) as Interval;
      expect(interval.low).toBeCloseTo(low, 2);
      expect(interval.high).toBeCloseTo(high, 2);
    }
  });

  it("returns null when the numerator is larger than the denominator (a per-session count, not a proportion)", () => {
    expect(wilsonInterval(32, 7)).toBeNull();
    expect(wilsonInterval(14, 4)).toBeNull();
  });

  it("keeps the bounds inside 0 and 1 at the extremes", () => {
    const none = wilsonInterval(0, 20) as Interval;
    const all = wilsonInterval(20, 20) as Interval;
    expect(none.low).toBe(0);
    expect(all.high).toBe(1);
  });
});

describe("rates carry an interval and a noise label", () => {
  const rates = ratesOf({
    sessionsFinished: 17,
    finishedWithReview: 6,
    advisorySeen: 362,
    advisoryFollowed: 40,
  });

  it("labels a wide interval as within noise", () => {
    expect(rates.reviewBeforeFinish?.ci).toEqual({ low: expect.any(Number), high: expect.any(Number) });
    expect(rates.reviewBeforeFinish?.withinNoise).toBe(true);
  });

  it("gives the per-session counts no interval and no noise label", () => {
    const counts = ratesOf({ replanSaves: 32, sessionsFinished: 7, initEpicMembers: 14, initEpicCommands: 4 });

    for (const name of ["replanSavesPerFinish", "epicMembersPerCommand"]) {
      expect(counts[name]?.ci).toBeNull();
      expect(counts[name]?.withinNoise).toBe(false);
    }
  });

  it("does not label a narrow interval", () => {
    expect(rates.advisoryFollowed?.withinNoise).toBe(false);
  });

  it("has no interval for a zero denominator", () => {
    expect(rates.preflightBeforeEdit?.ci).toBeNull();
    expect(rates.preflightBeforeEdit?.withinNoise).toBe(false);
  });
});
