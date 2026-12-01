import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { busyFromIcs, exportRange, readWindow, suggest, wallToMs, type Moment } from "../src/busy";

const ZONE = "Europe/Amsterdam";
const ams = (d: string, hm: string) => {
  const [y, mo, da] = d.split("-").map(Number) as [number, number, number];
  const [h, mi] = hm.split(":").map(Number) as [number, number];
  return wallToMs(y, mo, da, h, mi, 0, ZONE);
};
const iso = (d: string, hm: string) => new Date(ams(d, hm)).toISOString();
const cal = (...body: string[]) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//test//NL", ...body, "END:VCALENDAR"].join("\r\n");
const ev = (...lines: string[]) => ["BEGIN:VEVENT", ...lines, "END:VEVENT"];

const AMS_TZ = [
  "BEGIN:VTIMEZONE", "TZID:Europe/Amsterdam",
  "BEGIN:STANDARD", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "END:STANDARD",
  "BEGIN:DAYLIGHT", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "END:DAYLIGHT",
  "END:VTIMEZONE",
];
// Outlook names zones the Windows way; the VTIMEZONE in the file says what it means.
const WIN_TZ = AMS_TZ.map((l) => (l === "TZID:Europe/Amsterdam" ? "TZID:W. Europe Standard Time" : l));

// Four moments, as in the screenshot of 30-11: wed and thu, 10:00 and 14:00, 1,5 hour.
const moments: Moment[] = [
  { id: 1, startsAt: iso("2026-12-02", "10:00"), endsAt: iso("2026-12-02", "11:30"), day: null },
  { id: 2, startsAt: iso("2026-12-02", "14:00"), endsAt: iso("2026-12-02", "15:30"), day: null },
  { id: 3, startsAt: iso("2026-12-03", "10:00"), endsAt: iso("2026-12-03", "11:30"), day: null },
  { id: 4, startsAt: iso("2026-12-03", "14:00"), endsAt: iso("2026-12-03", "15:30"), day: null },
];
const [FROM, TO] = readWindow(moments, 90, ZONE);
const answers = (ics: string, maybe = true) => {
  const s = suggest(moments, busyFromIcs(ics, FROM, TO, ZONE), { durationMinutes: 90, zone: ZONE, maybe });
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.answer]));
};

describe("vul in vanuit mijn agenda", () => {
  it("an appointment in a named zone makes the overlapping moment no, the rest yes", () => {
    const ics = cal(...AMS_TZ, ...ev("UID:a", "DTSTART;TZID=Europe/Amsterdam:20261202T110000", "DTEND;TZID=Europe/Amsterdam:20261202T120000", "SUMMARY:Teamoverleg"));
    assert.deepEqual(answers(ics), { 1: "no", 2: "yes", 3: "yes", 4: "yes" });
  });

  it("touching is not overlapping", () => {
    const ics = cal(...ev("UID:a", "DTSTART:20261202T103000Z", "DTEND:20261202T130000Z")); // 11:30–14:00 Amsterdam
    assert.deepEqual(answers(ics), { 1: "yes", 2: "yes", 3: "yes", 4: "yes" });
  });

  it("Outlook: a Windows zone name with its VTIMEZONE, busy status tentative and free", () => {
    const ics = cal(
      ...WIN_TZ,
      ...ev("UID:a", "DTSTART;TZID=W. Europe Standard Time:20261202T143000", "DTEND;TZID=W. Europe Standard Time:20261202T150000", "X-MICROSOFT-CDO-BUSYSTATUS:TENTATIVE"),
      ...ev("UID:b", "DTSTART;TZID=W. Europe Standard Time:20261203T100000", "DTEND;TZID=W. Europe Standard Time:20261203T110000", "X-MICROSOFT-CDO-BUSYSTATUS:FREE")
    );
    assert.deepEqual(answers(ics), { 1: "yes", 2: "maybe", 3: "yes", 4: "yes" });
    assert.deepEqual(answers(ics, false), { 1: "yes", 2: "no", 3: "yes", 4: "yes" });
    // Read through the VTIMEZONE, not the participant's zone: from New York the same moment is hit.
    const ny = suggest(moments, busyFromIcs(ics, FROM, TO, "America/New_York"), { durationMinutes: 90, zone: "America/New_York", maybe: true });
    assert.equal(ny[2]!.answer, "maybe");
  });

  it("transparent and cancelled appointments don't count", () => {
    const ics = cal(
      ...ev("UID:a", "DTSTART:20261202T090000Z", "DTEND:20261202T100000Z", "TRANSP:TRANSPARENT"),
      ...ev("UID:b", "DTSTART:20261203T090000Z", "DTEND:20261203T100000Z", "STATUS:CANCELLED")
    );
    assert.deepEqual(answers(ics), { 1: "yes", 2: "yes", 3: "yes", 4: "yes" });
  });

  it("a weekly appointment from long ago, with one occurrence cancelled and one moved", () => {
    const ics = cal(
      ...AMS_TZ,
      // Every Wednesday and Thursday 14:00–15:00 since 2020…
      ...ev("UID:w", "DTSTART;TZID=Europe/Amsterdam:20200101T140000", "DTEND;TZID=Europe/Amsterdam:20200101T150000", "RRULE:FREQ=WEEKLY;BYDAY=WE,TH", "EXDATE;TZID=Europe/Amsterdam:20261203T140000"),
      // …but on Wednesday 2 December moved to the morning.
      ...ev("UID:w", "RECURRENCE-ID;TZID=Europe/Amsterdam:20261202T140000", "DTSTART;TZID=Europe/Amsterdam:20261202T100000", "DTEND;TZID=Europe/Amsterdam:20261202T110000")
    );
    assert.deepEqual(answers(ics), { 1: "no", 2: "yes", 3: "yes", 4: "yes" });
  });

  it("floating times count in the participant's zone", () => {
    const ics = cal(...ev("UID:a", "DTSTART:20261203T100000", "DTEND:20261203T103000"));
    assert.deepEqual(answers(ics), { 1: "yes", 2: "yes", 3: "no", 4: "yes" });
  });

  it("an all-day appointment: busy makes the whole day no; a free one (the usual all-day) doesn't count", () => {
    const busy = cal(...ev("UID:a", "DTSTART;VALUE=DATE:20261203", "DTEND;VALUE=DATE:20261204", "SUMMARY:Cursus"));
    assert.deepEqual(answers(busy), { 1: "yes", 2: "yes", 3: "no", 4: "no" });
    const free = cal(...ev("UID:a", "DTSTART;VALUE=DATE:20261203", "DTEND;VALUE=DATE:20261204", "TRANSP:TRANSPARENT", "SUMMARY:Verjaardag"));
    assert.deepEqual(answers(free), { 1: "yes", 2: "yes", 3: "yes", 4: "yes" });
  });

  it("availability only: VFREEBUSY periods", () => {
    const ics = cal(
      "BEGIN:VFREEBUSY",
      "FREEBUSY;FBTYPE=BUSY:20261202T090000Z/20261202T100000Z",
      "FREEBUSY;FBTYPE=BUSY-TENTATIVE:20261203T130000Z/PT30M",
      "FREEBUSY;FBTYPE=FREE:20261203T090000Z/20261203T100000Z",
      "END:VFREEBUSY"
    );
    assert.deepEqual(answers(ics), { 1: "no", 2: "yes", 3: "yes", 4: "maybe" });
  });

  it("whole-day moments: all-day busy → no, something during the day → maybe", () => {
    const days: Moment[] = [
      { id: 1, startsAt: null, endsAt: null, day: "2026-12-07" },
      { id: 2, startsAt: null, endsAt: null, day: "2026-12-08" },
      { id: 3, startsAt: null, endsAt: null, day: "2026-12-09" },
    ];
    const [from, to] = readWindow(days, null, ZONE);
    const ics = cal(
      ...ev("UID:a", "DTSTART;VALUE=DATE:20261207", "DTEND;VALUE=DATE:20261208"),
      ...ev("UID:b", "DTSTART:20261208T120000Z", "DTEND:20261208T130000Z")
    );
    const s = suggest(days, busyFromIcs(ics, from, to, ZONE), { durationMinutes: null, zone: ZONE, maybe: true });
    assert.deepEqual([s[1]!.answer, s[2]!.answer, s[3]!.answer], ["no", "maybe", "yes"]);
  });

  it("only reads the window around the moments, and keeps the summary for the participant", () => {
    const ics = cal(
      ...ev("UID:a", "DTSTART:20261202T093000Z", "DTEND:20261202T100000Z", "SUMMARY:Teamoverleg"),
      ...ev("UID:b", "DTSTART:20270601T090000Z", "DTEND:20270601T100000Z", "SUMMARY:Ver weg")
    );
    const busy = busyFromIcs(ics, FROM, TO, ZONE);
    assert.deepEqual(busy.map((b) => b.summary), ["Teamoverleg"]);
  });

  it("Outlook exports only today by default: moments outside X-CLIPSTART/X-CLIPEND get no answer", () => {
    // Shaped like a real "Agenda opslaan" with the default range (today, 1 December), availability only.
    const ics = cal(
      "X-CLIPSTART:20261130T230000Z",
      "X-CLIPEND:20261201T230000Z",
      ...ev("UID:a", "DTSTART:20261201T090000Z", "DTEND:20261201T100000Z", "SUMMARY;LANGUAGE=en-nl:Bezet", "TRANSP:OPAQUE", "X-MICROSOFT-CDO-BUSYSTATUS:BUSY")
    );
    const covered = exportRange(ics);
    assert.deepEqual(covered, [Date.UTC(2026, 10, 30, 23), Date.UTC(2026, 11, 1, 23)]);
    const s = suggest(moments, busyFromIcs(ics, FROM, TO, ZONE), { durationMinutes: 90, zone: ZONE, maybe: true, covered });
    assert.deepEqual(Object.values(s).map((x) => x.answer), [null, null, null, null]);
  });

  it("a range that covers some moments fills those and leaves the rest open", () => {
    const ics = cal("X-CLIPSTART:20261201T230000Z", "X-CLIPEND:20261202T230000Z", ...ev("UID:a", "DTSTART:20261202T093000Z", "DTEND:20261202T100000Z"));
    const s = suggest(moments, busyFromIcs(ics, FROM, TO, ZONE), { durationMinutes: 90, zone: ZONE, maybe: true, covered: exportRange(ics) });
    assert.deepEqual(Object.values(s).map((x) => x.answer), ["no", "yes", null, null]);
    assert.equal(exportRange(cal()), null);
  });

  it("not a calendar: an error, not an empty result", () => {
    assert.throws(() => busyFromIcs("hallo", FROM, TO, ZONE));
    assert.throws(() => busyFromIcs("BEGIN:VCARD\r\nVERSION:4.0\r\nFN:Anne\r\nEND:VCARD", FROM, TO, ZONE));
  });

  it("wall time across a DST change", () => {
    assert.equal(new Date(wallToMs(2026, 3, 29, 3, 0, 0, ZONE)).toISOString(), "2026-03-29T01:00:00.000Z");
    assert.equal(new Date(wallToMs(2026, 12, 2, 10, 0, 0, ZONE)).toISOString(), "2026-12-02T09:00:00.000Z");
  });
});
