import type { DateSpec, EffectInput, ScheduleRule } from "./types";

/** Meteorological seasons for the northern hemisphere. This is the default schedule. */
export const NORTHERN_SEASONS: readonly ScheduleRule[] = [
  { effect: "petals", from: "03-01", to: "05-31" },
  { effect: "fireflies", from: "06-01", to: "08-31" },
  { effect: "leaves", from: "09-01", to: "11-30" },
  { effect: "snow", from: "12-01", to: "02-29" },
];

/** Meteorological seasons for the southern hemisphere. */
export const SOUTHERN_SEASONS: readonly ScheduleRule[] = [
  { effect: "petals", from: "09-01", to: "11-30" },
  { effect: "fireflies", from: "12-01", to: "02-29" },
  { effect: "leaves", from: "03-01", to: "05-31" },
  { effect: "snow", from: "06-01", to: "08-31" },
];

interface ParsedDate {
  /** Undefined for a yearly date like "12-25". */
  year?: number;
  month: number; // 1–12
  day: number; // 1–31
}

const YEARLY = /^(\d{1,2})-(\d{1,2})$/;
const ONCE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;

/** Parses a `DateSpec`. Returns null when it is not a valid date. */
export function parseDateSpec(spec: DateSpec): ParsedDate | null {
  if (spec instanceof Date) {
    if (Number.isNaN(spec.getTime())) return null;
    return { year: spec.getFullYear(), month: spec.getMonth() + 1, day: spec.getDate() };
  }
  const trimmed = String(spec).trim();
  let m = ONCE.exec(trimmed);
  if (m) return validate({ year: +m[1]!, month: +m[2]!, day: +m[3]! });
  m = YEARLY.exec(trimmed);
  if (m) return validate({ month: +m[1]!, day: +m[2]! });
  return null;
}

function validate(d: ParsedDate): ParsedDate | null {
  return d.month >= 1 && d.month <= 12 && d.day >= 1 && d.day <= 31 ? d : null;
}

const monthDay = (d: ParsedDate) => d.month * 100 + d.day;
const fullDate = (d: ParsedDate) => (d.year ?? 0) * 10000 + monthDay(d);

function inHours(hours: ScheduleRule["hours"], date: Date): boolean {
  if (!hours) return true;
  const [start, end] = hours;
  const h = date.getHours() + date.getMinutes() / 60;
  if (start === end) return true;
  return start < end ? h >= start && h < end : h >= start || h < end;
}

const warned = new Set<string>();
/** Logs `message` once per page load. Internal; not exported from the package. */
export function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`react-season-fx: ${message}`);
}

/**
 * True when `date` falls inside the rule's date range (both ends inclusive)
 * and, if set, its hours.
 *
 * If both `from` and `to` include a year, the range happens once. Otherwise
 * only month and day are compared, the range repeats every year, and it may
 * cross New Year.
 */
export function isRuleActive(rule: ScheduleRule, date: Date): boolean {
  const from = parseDateSpec(rule.from);
  const to = parseDateSpec(rule.to);
  if (!from || !to) {
    warnOnce(
      `ignoring schedule rule with an invalid date (from: ${String(rule.from)}, to: ${String(rule.to)}). Use "MM-DD" or "YYYY-MM-DD".`,
    );
    return false;
  }
  if (!inHours(rule.hours, date)) return false;

  const today: ParsedDate = {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };

  if (from.year !== undefined && to.year !== undefined) {
    const x = fullDate(today);
    return x >= fullDate(from) && x <= fullDate(to);
  }

  const x = monthDay(today);
  const a = monthDay(from);
  const b = monthDay(to);
  return a <= b ? x >= a && x <= b : x >= a || x <= b;
}

/**
 * The effect of the first rule that matches `date`, or null when none does.
 * Rules are checked in order, so put specific ones (a holiday) before broad
 * ones (a whole season).
 */
export function getScheduledEffect(
  schedule: readonly ScheduleRule[],
  date: Date = new Date(),
): EffectInput | null {
  for (const rule of schedule) {
    if (isRuleActive(rule, date)) return rule.effect;
  }
  return null;
}
