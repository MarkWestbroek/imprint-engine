/**
 * "Vul in vanuit mijn agenda" (plan §8.4, phase 4 per poll, level A): read an
 * exported calendar (.ics) and propose an answer per moment. Runs in the
 * participant's browser only — the file never leaves it; only the answers the
 * participant then sends do. Nothing here is stored.
 *
 * Reads VEVENT (with RRULE/RDATE/EXDATE and moved occurrences via
 * RECURRENCE-ID, through ical.js) and VFREEBUSY. Free, cancelled and
 * transparent appointments don't count; tentative ones ("onder voorbehoud")
 * make a moment "misschien". Times without a known zone are read in the
 * participant's own zone.
 */
import ICAL from "ical.js";
import type { Answer } from "./store";

export type BusyKind = "busy" | "tentative";
export type Busy = { start: number; end: number; kind: BusyKind; summary: string; allDay: boolean };
export type Moment = { id: number; startsAt: string | null; endsAt: string | null; day: string | null };
/** `answer` null: the moment falls outside the period the export covers, so the file can't say. */
export type Suggestion = { answer: Answer | null; busy: Busy[] };

const DAY_MS = 86_400_000;
/** Enough for a daily appointment over decades; guards against endless rules. */
const MAX_OCCURRENCES = 20_000;

/** The offset of `zone` from UTC at instant `ms`, in ms. */
function zoneOffset(ms: number, zone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(ms));
  const n = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second")) - Math.floor(ms / 1000) * 1000;
}

/** Wall-clock time in `zone` → UTC ms (DST-safe: the offset is checked at the result). */
export function wallToMs(y: number, mo: number, d: number, h: number, mi: number, s: number, zone: string): number {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  const first = guess - zoneOffset(guess, zone);
  return guess - zoneOffset(first, zone);
}

function knownZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** An ICAL.Time → UTC ms. Dates and floating times count in `zone` (the participant's). */
function toMs(t: ICAL.Time, zone: string): number {
  const wall = (z: string) => wallToMs(t.year, t.month, t.day, t.isDate ? 0 : t.hour, t.isDate ? 0 : t.minute, t.isDate ? 0 : t.second, z);
  if (t.isDate) return wall(zone);
  const tzid = (t as unknown as { timezone?: string }).timezone ?? t.zone?.tzid;
  if (tzid === "UTC" || tzid === "Z" || t.zone === ICAL.Timezone.utcTimezone) return wall("UTC");
  if (tzid && tzid !== "floating" && ICAL.TimezoneService.has(tzid)) return t.toUnixTime() * 1000;
  if (tzid && tzid !== "floating" && knownZone(tzid)) return wall(tzid);
  return wall(zone);
}

function text(v: unknown): string {
  return typeof v === "string" ? v.slice(0, 120) : "";
}

/** null: doesn't count (free, cancelled, transparent). */
function kindOf(c: ICAL.Component): BusyKind | null {
  const status = text(c.getFirstPropertyValue("status")).toUpperCase();
  const transp = text(c.getFirstPropertyValue("transp")).toUpperCase();
  const ms = text(c.getFirstPropertyValue("x-microsoft-cdo-busystatus")).toUpperCase();
  if (status === "CANCELLED") return null;
  if (ms === "FREE" || ms === "WORKINGELSEWHERE") return null;
  if (ms === "TENTATIVE") return "tentative";
  if (ms === "BUSY" || ms === "OOF") return "busy";
  if (transp === "TRANSPARENT") return null;
  return status === "TENTATIVE" ? "tentative" : "busy";
}

/**
 * The busy blocks in [from, to) from an .ics text. Throws when the text isn't
 * an iCalendar file.
 */
export function busyFromIcs(ics: string, from: number, to: number, zone: string): Busy[] {
  const root = new ICAL.Component(ICAL.parse(ics) as unknown[]);
  if (root.name !== "vcalendar") throw new Error("geen agenda");
  // Zones first: the times of the appointments are read lazily, after this.
  // ical.js keeps zones in one global registry; on the server that is shared
  // by every visitor. So a file's zones live only during this (synchronous)
  // call: whatever was there before comes back afterwards.
  const previous = new Map<string, ICAL.Timezone | null>();
  for (const tz of root.getAllSubcomponents("vtimezone")) {
    const id = text(tz.getFirstPropertyValue("tzid"));
    if (!id || previous.has(id)) continue;
    previous.set(id, ICAL.TimezoneService.has(id) ? ICAL.TimezoneService.get(id)! : null);
    ICAL.TimezoneService.register(tz);
  }
  try {
    return readBusy(root, from, to, zone);
  } finally {
    for (const [id, before] of previous) {
      ICAL.TimezoneService.remove(id);
      if (before) ICAL.TimezoneService.register(before, id);
    }
  }
}

function readBusy(root: ICAL.Component, from: number, to: number, zone: string): Busy[] {
  const out: Busy[] = [];
  const add = (start: number, end: number, kind: BusyKind | null, summary: string, allDay: boolean) => {
    if (kind && end > from && start < to && end > start) out.push({ start, end, kind, summary, allDay });
  };

  // Appointments: masters with their moved occurrences, and loose occurrences.
  const vevents = root.getAllSubcomponents("vevent");
  const masters = new Map<string, ICAL.Event>();
  for (const c of vevents) if (!c.hasProperty("recurrence-id")) masters.set(text(c.getFirstPropertyValue("uid")) || `#${masters.size}`, new ICAL.Event(c));
  for (const c of vevents) {
    if (!c.hasProperty("recurrence-id")) continue;
    const master = masters.get(text(c.getFirstPropertyValue("uid")));
    if (master?.isRecurring()) master.relateException(c);
    else masters.set(`#x${masters.size}`, new ICAL.Event(c)); // an invitation to one occurrence only
  }
  const span = (s: ICAL.Time, e: ICAL.Time | null): [number, number] => {
    const start = toMs(s, zone);
    let end = e ? toMs(e, zone) : start;
    if (end <= start && s.isDate) end = start + DAY_MS; // a day without an end is that day
    return [start, end];
  };
  for (const ev of masters.values()) {
    if (!ev.startDate) continue;
    if (!ev.isRecurring()) {
      const [s, e] = span(ev.startDate, ev.endDate);
      add(s, e, kindOf(ev.component), text(ev.summary), ev.startDate.isDate);
      continue;
    }
    const it = ev.iterator();
    for (let n = 0, next = it.next(); next && n < MAX_OCCURRENCES; n++, next = it.next()) {
      const d = ev.getOccurrenceDetails(next);
      const [s, e] = span(d.startDate, d.endDate);
      if (s >= to) break;
      add(s, e, kindOf(d.item.component), text(d.item.summary), d.startDate.isDate);
    }
  }

  // Availability-only exports: VFREEBUSY with FREEBUSY periods.
  for (const fb of root.getAllSubcomponents("vfreebusy")) {
    for (const p of fb.getAllProperties("freebusy")) {
      const type = text(p.getParameter("fbtype")).toUpperCase() || "BUSY";
      if (type === "FREE") continue;
      const kind: BusyKind = type === "BUSY-TENTATIVE" ? "tentative" : "busy";
      for (const v of p.getValues() as ICAL.Period[]) {
        const s = toMs(v.start, zone);
        const e = v.end ? toMs(v.end, zone) : s + (v.duration ? v.duration.toSeconds() * 1000 : 0);
        add(s, e, kind, "", false);
      }
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/**
 * The period an Outlook export covers (X-CLIPSTART/X-CLIPEND). Outlook
 * exports "today" unless asked otherwise: a moment outside this period isn't
 * free, the file just doesn't say. null when the file doesn't tell.
 */
export function exportRange(ics: string): [number, number] | null {
  const at = (name: string) => {
    const m = new RegExp(String.raw`^${name}:(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z`, "m").exec(ics);
    return m ? Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!) : null;
  };
  const start = at("X-CLIPSTART");
  const end = at("X-CLIPEND");
  return start !== null && end !== null && end > start ? [start, end] : null;
}

/** The time a moment covers: a timed one by its end or the poll's duration (else an hour); a whole day in the participant's zone. */
export function momentSpan(m: Moment, durationMinutes: number | null, zone: string): [number, number] {
  if (m.day) {
    const [y, mo, d] = m.day.split("-").map(Number) as [number, number, number];
    const start = wallToMs(y, mo, d, 0, 0, 0, zone);
    return [start, wallToMs(y, mo, d + 1, 0, 0, 0, zone)];
  }
  const start = Date.parse(m.startsAt!);
  const end = m.endsAt ? Date.parse(m.endsAt) : start + (durationMinutes ?? 60) * 60_000;
  return [start, end];
}

/** The window to read from the calendar: the moments, with a day's margin. */
export function readWindow(moments: Moment[], durationMinutes: number | null, zone: string): [number, number] {
  const spans = moments.map((m) => momentSpan(m, durationMinutes, zone));
  return [Math.min(...spans.map((s) => s[0])) - DAY_MS, Math.max(...spans.map((s) => s[1])) + DAY_MS];
}

/**
 * A proposed answer per moment. Timed moment: busy → no, tentative → maybe
 * (no where maybe isn't offered), free → yes. Whole day: an all-day busy
 * appointment → no; something during the day → maybe (yes where maybe isn't
 * offered: the day itself is possible); free → yes.
 */
export function suggest(
  moments: Moment[],
  busy: Busy[],
  opts: { durationMinutes: number | null; zone: string; maybe: boolean; covered?: [number, number] | null }
): Record<string, Suggestion> {
  const out: Record<string, Suggestion> = {};
  for (const m of moments) {
    const [s, e] = momentSpan(m, opts.durationMinutes, opts.zone);
    if (opts.covered && (s < opts.covered[0] || e > opts.covered[1])) {
      out[String(m.id)] = { answer: null, busy: [] };
      continue;
    }
    const hits = busy.filter((b) => b.start < e && b.end > s);
    const hard = hits.filter((b) => b.kind === "busy");
    let answer: Answer;
    if (m.day) {
      const wholeDay = hard.some((b) => b.start <= s && b.end >= e);
      answer = wholeDay ? "no" : hits.length ? (opts.maybe ? "maybe" : "yes") : "yes";
    } else {
      answer = hard.length ? "no" : hits.length ? (opts.maybe ? "maybe" : "no") : "yes";
    }
    out[String(m.id)] = { answer, busy: hits };
  }
  return out;
}
