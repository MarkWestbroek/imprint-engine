/**
 * The free places of an appointment page (plan §8.4, phase 4 step 3): the
 * owner's working hours, minus what the calendar says is busy, minus what
 * was already asked for. Pure and browser-safe; the server decides with it,
 * the form previews with it.
 *
 * Working hours are wall-clock times in the owner's zone, so "9 to 5" stays
 * 9 to 5 across the switch to summer time.
 */
import { wallToMs } from "./zone";

export type BookingRules = {
  durationMinutes: number;
  /** ISO weekdays the owner takes appointments on: 1 (Monday) … 7 (Sunday). */
  days: number[];
  /** "09:00" … "17:00", in `timeZone`; an appointment ends at `until` at the latest. */
  from: string;
  until: string;
  /** Free time kept before and after every appointment. */
  bufferMinutes: number;
  /** Nothing sooner than this from now. */
  noticeHours: number;
  /** Nothing later than this from now. */
  horizonDays: number;
  /** The owner's IANA zone. */
  timeZone: string;
};

export type Span = { start: number; end: number };

export const BOOKING_DURATIONS = [15, 20, 30, 45, 60, 90, 120];
export const MAX_HORIZON_DAYS = 60;
export const MAX_NOTICE_HOURS = 14 * 24;
export const MAX_BUFFER_MINUTES = 120;

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** "09:30" → 570; null when it isn't a time. */
export function minutesOf(time: unknown): number | null {
  const m = typeof time === "string" ? TIME_RE.exec(time) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Places start every half hour, or at every appointment's length when that is shorter. */
export function slotStep(durationMinutes: number): number {
  return Math.min(durationMinutes, 30);
}

function knownZone(zone: unknown): zone is string {
  if (typeof zone !== "string" || zone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** The rules as the owner typed them, checked; an error in the owner's language. */
export function parseRules(input: Partial<Record<keyof BookingRules, unknown>> | null | undefined): { rules: BookingRules } | { error: string } {
  const duration = Math.round(Number(input?.durationMinutes));
  if (!(duration >= 5 && duration <= 8 * 60)) return { error: "De duur van een afspraak ligt tussen 5 minuten en 8 uur." };
  const days = [...new Set(Array.isArray(input?.days) ? input.days.map(Number) : [])].filter((d) => Number.isInteger(d) && d >= 1 && d <= 7).sort();
  if (days.length === 0) return { error: "Kies minstens één dag waarop je afspraken wilt." };
  const from = minutesOf(input?.from);
  const until = minutesOf(input?.until);
  if (from === null || until === null) return { error: "Vul de tijden in als uu:mm, bijvoorbeeld 09:00." };
  if (until - from < duration) return { error: "Tussen de begin- en eindtijd past geen afspraak van deze duur." };
  const buffer = Math.round(Number(input?.bufferMinutes ?? 0));
  if (!(buffer >= 0 && buffer <= MAX_BUFFER_MINUTES)) return { error: `De ruimte rond een afspraak is hooguit ${MAX_BUFFER_MINUTES} minuten.` };
  const notice = Math.round(Number(input?.noticeHours ?? 24));
  if (!(notice >= 0 && notice <= MAX_NOTICE_HOURS)) return { error: "De termijn vooraf is hooguit 14 dagen." };
  const horizon = Math.round(Number(input?.horizonDays ?? 28));
  if (!(horizon >= 1 && horizon <= MAX_HORIZON_DAYS)) return { error: `Vooruit plannen kan hooguit ${MAX_HORIZON_DAYS} dagen.` };
  if (notice >= horizon * 24) return { error: "De termijn vooraf is langer dan de periode waarin je afspraken aanneemt." };
  if (!knownZone(input?.timeZone)) return { error: "Onbekende tijdzone." };
  return { rules: { durationMinutes: duration, days, from: String(input!.from), until: String(input!.until), bufferMinutes: buffer, noticeHours: notice, horizonDays: horizon, timeZone: input!.timeZone as string } };
}

/** The stretch of time places can lie in, from `now`: what to read from the calendar. */
export function slotWindow(rules: BookingRules, now: number): [number, number] {
  return [now + rules.noticeHours * HOUR_MS, now + rules.horizonDays * DAY_MS];
}

/** The calendar date in `zone` at instant `ms`. */
function dateIn(ms: number, zone: string): [number, number, number] {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms)).split("-").map(Number) as [number, number, number];
  return [y, m, d];
}

/**
 * The starts (UTC ms) of every free place, earliest first. A place is free
 * when the appointment with its buffer on both sides touches nothing in
 * `busy`.
 */
export function freeSlots(rules: BookingRules, busy: Span[], now: number): number[] {
  const [first, last] = slotWindow(rules, now);
  const from = minutesOf(rules.from)!;
  const until = minutesOf(rules.until)!;
  const length = rules.durationMinutes * 60_000;
  const buffer = rules.bufferMinutes * 60_000;
  const step = slotStep(rules.durationMinutes);
  const taken = busy.filter((b) => b.end > first - buffer && b.start < last + length + buffer).sort((a, b) => a.start - b.start);
  const [y, m, d] = dateIn(now, rules.timeZone);
  const out: number[] = [];
  for (let i = 0; i <= rules.horizonDays + 1; i++) {
    // Noon UTC of the i-th day: the date arithmetic (month ends) without any zone in it.
    const day = new Date(Date.UTC(y, m - 1, d + i, 12));
    const weekday = day.getUTCDay() || 7;
    if (!rules.days.includes(weekday)) continue;
    for (let t = from; t + rules.durationMinutes <= until; t += step) {
      const start = wallToMs(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), Math.floor(t / 60), t % 60, 0, rules.timeZone);
      if (start < first || start > last) continue;
      if (taken.some((b) => b.start < start + length + buffer && b.end > start - buffer)) continue;
      // The hour that doesn't exist (clocks forward) lands on the next one: don't offer it twice.
      if (out.at(-1) !== start) out.push(start);
    }
  }
  return out.sort((a, b) => a - b);
}
