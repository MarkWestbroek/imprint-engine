/** Pure agenda helpers (no store imports: usable in client, server and Node scripts). */

/** The URL space the plugin claims: `/events` (the agenda) and `/events/<slug>`. */
export const EVENTS_PREFIX = "events";

/** `prefix`: what goes before an address on this side of the site ("/nl"), as `WidgetContext.pathPrefix`. */
export const eventsHref = (prefix = "") => `${prefix}/${EVENTS_PREFIX}`;
export const eventHref = (slug: string, prefix = "") => `${prefix}/${EVENTS_PREFIX}/${slug}`;

/** Title → slug: lower case, diacritics off, the rest to hyphens. */
export function eventSlug(title: string): string {
  return (
    title
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "event"
  );
}

/** The zone of an event that names none. */
export const DEFAULT_ZONE = "Europe/Amsterdam";

/** Whether the runtime knows this time zone name. */
export function isTimeZone(name: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

/** "en" alone would give American dates and a 12-hour clock; the agenda is European. */
const tag = (locale: string) => (locale === "en" ? "en-GB" : locale);

/**
 * A local time as typed in a form (`2026-11-30T15:00`) with the zone's offset
 * of that day (`2026-11-30T15:00+01:00`); Dutch time, unless the event has its own zone.
 */
export function withZone(local: string, timeZone = DEFAULT_ZONE): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return local;
  const asUtc = new Date(`${local}:00Z`);
  if (Number.isNaN(asUtc.getTime())) return local;
  const name = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" }).formatToParts(asUtc).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const offset = /GMT([+-]\d{2}:\d{2})/.exec(name)?.[1] ?? "+00:00";
  return `${local}${offset}`;
}

/** "maandag 30 november 2026"; without `year`: "maandag 30 november". */
export function formatDay(iso: string, locale = "nl", timeZone = DEFAULT_ZONE, year = true): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(tag(locale), { weekday: "long", day: "numeric", month: "long", ...(year ? { year: "numeric" as const } : {}), timeZone: timeZone || DEFAULT_ZONE });
}

/** "15:00" */
export function formatTime(iso: string, locale = "nl", timeZone = DEFAULT_ZONE): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(tag(locale), { hour: "2-digit", minute: "2-digit", timeZone: timeZone || DEFAULT_ZONE });
}

/** "maandag 30 november 2026, 15:00–16:00" (or across days: "… 15:00 – dinsdag 1 december 2026, 12:00"). */
export function formatWhen(start: string, end?: string, locale = "nl", timeZone = DEFAULT_ZONE): string {
  const from = `${formatDay(start, locale, timeZone)}, ${formatTime(start, locale, timeZone)}`;
  if (!end) return from;
  const until = formatTime(end, locale, timeZone);
  const lastDay = formatDay(end, locale, timeZone);
  return formatDay(start, locale, timeZone) === lastDay ? `${from}–${until}` : `${from} – ${lastDay}, ${until}`;
}

/** "november 2026", for grouping an agenda by month. */
export function formatMonth(iso: string, locale = "nl", timeZone = DEFAULT_ZONE): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(tag(locale), { month: "long", year: "numeric", timeZone: timeZone || DEFAULT_ZONE });
}

/** Over when its end (or, without one, its start) has passed; with the time still to come, a day later. */
export function isPast(event: { start: string; end: string; timeToCome?: boolean }, now = new Date()): boolean {
  const last = new Date(event.end || event.start);
  const slack = event.timeToCome ? 24 * 60 * 60 * 1000 : 0;
  return !Number.isNaN(last.getTime()) && last.getTime() + slack < now.getTime();
}

/** The list text without Markdown, cut at a word. */
export function eventSummary(event: { summary: string; body: string }, max = 200): string {
  const text = (event.summary || event.body)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#|]/g, "")
    .replace(/\\([\\`*_[\]])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}
