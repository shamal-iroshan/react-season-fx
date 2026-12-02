import { describe, expect, it, vi } from "vitest";
import {
  NORTHERN_SEASONS,
  SOUTHERN_SEASONS,
  getScheduledEffect,
  isRuleActive,
  parseDateSpec,
} from "../src/schedule";
import { effects, resolveEffect } from "../src/effects";
import type { ScheduleRule } from "../src/types";

// Local-time dates; months are 1-based here for readability.
const d = (y: number, m: number, day: number, h = 12, min = 0) => new Date(y, m - 1, day, h, min);

describe("parseDateSpec", () => {
  it("parses yearly and one-off dates", () => {
    expect(parseDateSpec("12-25")).toEqual({ month: 12, day: 25 });
    expect(parseDateSpec("2026-1-5")).toEqual({ year: 2026, month: 1, day: 5 });
    expect(parseDateSpec(d(2026, 3, 4))).toEqual({ year: 2026, month: 3, day: 4 });
  });

  it("rejects invalid dates", () => {
    expect(parseDateSpec("13-01")).toBeNull();
    expect(parseDateSpec("december")).toBeNull();
    expect(parseDateSpec(new Date("nope"))).toBeNull();
  });
});

describe("isRuleActive", () => {
  const winter: ScheduleRule = { effect: "snow", from: "12-15", to: "01-05" };

  it("handles yearly ranges that cross New Year, inclusive", () => {
    expect(isRuleActive(winter, d(2026, 12, 15))).toBe(true);
    expect(isRuleActive(winter, d(2026, 12, 31))).toBe(true);
    expect(isRuleActive(winter, d(2027, 1, 5, 23, 59))).toBe(true);
    expect(isRuleActive(winter, d(2027, 1, 6))).toBe(false);
    expect(isRuleActive(winter, d(2026, 12, 14))).toBe(false);
  });

  it("handles one-off ranges", () => {
    const rule: ScheduleRule = { effect: "snow", from: "2026-12-20", to: "2027-01-02" };
    expect(isRuleActive(rule, d(2026, 12, 25))).toBe(true);
    expect(isRuleActive(rule, d(2027, 1, 2))).toBe(true);
    expect(isRuleActive(rule, d(2027, 12, 25))).toBe(false);
  });

  it("limits to hours, including across midnight", () => {
    const night: ScheduleRule = { effect: "fireflies", from: "06-01", to: "08-31", hours: [19, 6] };
    expect(isRuleActive(night, d(2026, 7, 1, 21))).toBe(true);
    expect(isRuleActive(night, d(2026, 7, 1, 3))).toBe(true);
    expect(isRuleActive(night, d(2026, 7, 1, 6))).toBe(false);
    expect(isRuleActive(night, d(2026, 7, 1, 12))).toBe(false);
  });

  it("warns about and skips rules with bad dates", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(isRuleActive({ effect: "snow", from: "bad", to: "01-01" }, d(2026, 1, 1))).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe("getScheduledEffect", () => {
  it("maps the default seasons", () => {
    expect(getScheduledEffect(NORTHERN_SEASONS, d(2026, 1, 10))).toBe("snow");
    expect(getScheduledEffect(NORTHERN_SEASONS, d(2028, 2, 29))).toBe("snow");
    expect(getScheduledEffect(NORTHERN_SEASONS, d(2026, 4, 10))).toBe("petals");
    expect(getScheduledEffect(NORTHERN_SEASONS, d(2026, 7, 10))).toBe("fireflies");
    expect(getScheduledEffect(NORTHERN_SEASONS, d(2026, 10, 10))).toBe("leaves");
    expect(getScheduledEffect(SOUTHERN_SEASONS, d(2026, 7, 10))).toBe("snow");
  });

  it("covers every day of the year with the default seasons", () => {
    for (let t = d(2028, 1, 1).getTime(); t < d(2029, 1, 1).getTime(); t += 86_400_000) {
      expect(getScheduledEffect(NORTHERN_SEASONS, new Date(t))).not.toBeNull();
    }
  });

  it("uses the first matching rule and returns null outside all rules", () => {
    const schedule: ScheduleRule[] = [
      { effect: "petals", from: "02-14", to: "02-14" },
      { effect: "snow", from: "12-01", to: "02-28" },
    ];
    expect(getScheduledEffect(schedule, d(2026, 2, 14))).toBe("petals");
    expect(getScheduledEffect(schedule, d(2026, 2, 15))).toBe("snow");
    expect(getScheduledEffect(schedule, d(2026, 6, 1))).toBeNull();
  });
});

describe("effects", () => {
  it("resolves names and applies overrides", () => {
    expect(resolveEffect("snow").name).toBe("snow");
    const custom = effects.leaves({ count: 5, colors: ["red"] });
    expect(custom.count).toBe(5);
    expect(custom.colors).toEqual(["red"]);
    expect(resolveEffect(custom)).toBe(custom);
    expect(() => resolveEffect("rain" as never)).toThrow(/unknown effect/);
  });
});
