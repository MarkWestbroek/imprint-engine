/**
 * Showing moments (plan §4.3): stored in UTC, shown in the viewer's own zone
 * (the browser's), with the organiser's zone mentioned when it differs. A
 * whole day is a date and is shown as that date everywhere. Browser-safe.
 */
export type MomentLike = { startsAt: string | null; endsAt: string | null; day: string | null };

const LOCALE = "nl-NL";

export function browserZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

export function formatDay(day: string, withYear = true): string {
  // Noon UTC: the same calendar date in every zone.
  return new Intl.DateTimeFormat(LOCALE, { weekday: "short", day: "numeric", month: "short", year: withYear ? "numeric" : undefined, timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}

/** "di 8 dec 2026" (or without the year) and "14:00–15:00" (or "14:00"), in `zone`. */
export function formatMoment(m: MomentLike, zone: string, withYear = true): { date: string; time: string } {
  if (m.day) return { date: formatDay(m.day, withYear), time: "hele dag" };
  const start = new Date(m.startsAt!);
  const date = new Intl.DateTimeFormat(LOCALE, { weekday: "short", day: "numeric", month: "short", year: withYear ? "numeric" : undefined, timeZone: zone }).format(start);
  const hm = (d: Date) => new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: zone }).format(d);
  if (!m.endsAt) return { date, time: hm(start) };
  const end = new Date(m.endsAt);
  const sameDay = new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(start) === new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(end);
  return { date, time: sameDay ? `${hm(start)}–${hm(end)}` : `${hm(start)} – ${new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", timeZone: zone }).format(end)} ${hm(end)}` };
}

/** Whether the moments lie in more than one calendar year (then a column head needs the year). */
export function spansYears(moments: MomentLike[], zone: string): boolean {
  const year = (m: MomentLike) => (m.day ? m.day.slice(0, 4) : new Intl.DateTimeFormat("en-CA", { year: "numeric", timeZone: zone }).format(new Date(m.startsAt!)));
  return new Set(moments.map(year)).size > 1;
}

export function formatMomentLine(m: MomentLike, zone: string): string {
  const { date, time } = formatMoment(m, zone);
  return `${date}, ${time}`;
}

/** A local date and time typed in the browser (`YYYY-MM-DD`, `HH:MM`) → an ISO moment, read in the browser's zone. */
export function localToIso(date: string, time: string): string {
  return new Date(`${date}T${time}`).toISOString();
}

/** A zone's name for people: "Europe/Amsterdam" → "Europe/Amsterdam (CET)". */
export function zoneLabel(zone: string, at = new Date()): string {
  const short = new Intl.DateTimeFormat(LOCALE, { timeZone: zone, timeZoneName: "short" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value;
  return short ? `${zone} (${short})` : zone;
}

export function formatDateTime(iso: string, zone: string): string {
  return new Intl.DateTimeFormat(LOCALE, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: zone }).format(new Date(iso));
}
