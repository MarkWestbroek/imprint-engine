import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import ICAL from "ical.js";
import { BOOKING_DAYS, BookingService, MAX_REQUESTS_PER_DAY, openAddress, sealAddress, type BookingCreateInput } from "../src/booking-service";
import { MemoryBookingStore } from "../src/booking-store";
import { foldLine, icsText, inviteIcs } from "../src/invite";
import { freeSlots, parseRules, type BookingRules, type Span } from "../src/slots";
import { hashToken } from "../src/tokens";

const HOUR = 3_600_000;
const iso = (ms: number) => new Date(ms).toISOString();
const at = (s: string) => Date.parse(s);

const rules = (over: Partial<BookingRules> = {}): BookingRules => ({
  durationMinutes: 60,
  days: [1, 2, 3, 4, 5],
  from: "09:00",
  until: "12:00",
  bufferMinutes: 0,
  noticeHours: 0,
  horizonDays: 2,
  timeZone: "Europe/Amsterdam",
  ...over,
});

describe("vrije plekken", () => {
  // Tuesday 1 December 2026, 08:00 in Amsterdam (CET, UTC+1).
  const now = at("2026-12-01T07:00:00Z");

  it("offers the working hours in the owner's zone, every half hour, and skips what is busy", () => {
    const all = freeSlots(rules({ horizonDays: 1 }), [], now).map(iso);
    assert.deepEqual(all.slice(0, 5), ["2026-12-01T08:00:00.000Z", "2026-12-01T08:30:00.000Z", "2026-12-01T09:00:00.000Z", "2026-12-01T09:30:00.000Z", "2026-12-01T10:00:00.000Z"]);
    assert.equal(all.length, 5, "11:30 would end after 12:00; tomorrow 08:00 UTC is past the horizon of one day");
    const busy: Span[] = [{ start: at("2026-12-01T09:00:00Z"), end: at("2026-12-01T10:00:00Z") }];
    assert.deepEqual(freeSlots(rules({ horizonDays: 1 }), busy, now).map(iso), ["2026-12-01T08:00:00.000Z", "2026-12-01T10:00:00.000Z"]);
  });

  it("keeps the buffer free on both sides and honours the notice", () => {
    const busy: Span[] = [{ start: at("2026-12-01T09:00:00Z"), end: at("2026-12-01T09:30:00Z") }];
    const r = rules({ durationMinutes: 30, bufferMinutes: 30, horizonDays: 1 });
    // 09:00 and 09:30 local (08:00/08:30Z) end within 30 minutes of the appointment at 09:00Z; after it 10:00Z is the first.
    assert.deepEqual(freeSlots(r, busy, now).map(iso), ["2026-12-01T08:00:00.000Z", "2026-12-01T10:00:00.000Z", "2026-12-01T10:30:00.000Z"]);
    assert.equal(iso(freeSlots(rules({ noticeHours: 24 }), [], now)[0]!), "2026-12-02T08:00:00.000Z");
  });

  it("skips days the owner doesn't work and follows summer time", () => {
    // Friday 27 March 2026 16:00 UTC; the clocks go forward on Sunday the 29th.
    const friday = at("2026-03-27T16:00:00Z");
    const slots = freeSlots(rules({ horizonDays: 4, until: "10:00" }), [], friday).map(iso);
    assert.deepEqual(slots, ["2026-03-30T07:00:00.000Z", "2026-03-31T07:00:00.000Z"], "no weekend; 09:00 is 07:00Z in summer time");
  });

  it("checks the rules", () => {
    const ok = parseRules({ durationMinutes: 30, days: [5, 1, 1, 9], from: "09:00", until: "17:00", timeZone: "Europe/Amsterdam" });
    assert.ok("rules" in ok);
    assert.deepEqual(ok.rules, { durationMinutes: 30, days: [1, 5], from: "09:00", until: "17:00", bufferMinutes: 0, noticeHours: 24, horizonDays: 28, timeZone: "Europe/Amsterdam" });
    for (const bad of [
      { durationMinutes: 30, days: [], from: "09:00", until: "17:00", timeZone: "Europe/Amsterdam" },
      { durationMinutes: 120, days: [1], from: "09:00", until: "10:00", timeZone: "Europe/Amsterdam" },
      { durationMinutes: 30, days: [1], from: "9", until: "17:00", timeZone: "Europe/Amsterdam" },
      { durationMinutes: 30, days: [1], from: "09:00", until: "17:00", timeZone: "Mars/Olympus" },
      { durationMinutes: 30, days: [1], from: "09:00", until: "17:00", timeZone: "Europe/Amsterdam", horizonDays: 400 },
      { durationMinutes: 30, days: [1], from: "09:00", until: "17:00", timeZone: "Europe/Amsterdam", noticeHours: 48, horizonDays: 2 },
    ]) {
      assert.ok("error" in parseRules(bad), JSON.stringify(bad));
    }
  });
});

describe("uitnodiging", () => {
  const invite = () =>
    inviteIcs({
      uid: "afspraak-7@agendaas.nl",
      start: at("2026-12-09T09:00:00Z"),
      end: at("2026-12-09T09:30:00Z"),
      stamp: at("2026-12-01T07:00:00Z"),
      summary: "Kennismaken; over ODRL, en meer",
      description: "Regel één\nRegel twee met een heel lang verhaal dat ruim over de vijfenzeventig tekens van een regel heen gaat, zodat hij gevouwen wordt.",
      location: "Online",
      organizer: { name: 'Anne "de" Vries', email: "anne@example.org" },
      attendee: { name: "Mark", email: "mark@example.org" },
    });

  it("is a request a calendar program reads: organiser is the visitor, the owner is asked to answer", () => {
    const text = invite();
    assert.ok(text.endsWith("\r\n"));
    for (const line of text.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
    const cal = new ICAL.Component(ICAL.parse(text) as unknown[]);
    assert.equal(cal.getFirstPropertyValue("method"), "REQUEST");
    const ev = cal.getFirstSubcomponent("vevent")!;
    assert.equal(ev.getFirstPropertyValue("summary"), "Kennismaken; over ODRL, en meer");
    assert.match(String(ev.getFirstPropertyValue("description")), /^Regel één\nRegel twee .* gevouwen wordt\.$/);
    assert.equal(ev.getFirstProperty("dtstart")!.getFirstValue()!.toString(), "2026-12-09T09:00:00Z");
    assert.equal(ev.getFirstPropertyValue("organizer"), "mailto:anne@example.org");
    assert.equal(ev.getFirstProperty("organizer")!.getParameter("cn"), "Anne de Vries");
    const attendee = ev.getFirstProperty("attendee")!;
    assert.equal(attendee.getFirstValue(), "mailto:mark@example.org");
    assert.equal(attendee.getParameter("rsvp"), "TRUE");
    assert.equal(attendee.getParameter("partstat"), "NEEDS-ACTION");
  });

  it("makes a change, a cancellation, a copy for the organiser and a whole day", () => {
    const base = { uid: "agendaas-abc@agendaas.nl", start: at("2026-12-09T09:00:00Z"), end: at("2026-12-09T10:00:00Z"), stamp: at("2026-12-01T07:00:00Z"), summary: "Overleg", organizer: { name: "Mark", email: "mark@example.org" } };
    const anne = { name: "Anne", email: "anne@example.org" };
    const read = (text: string) => new ICAL.Component(ICAL.parse(text) as unknown[]);
    const change = read(inviteIcs({ ...base, sequence: 2, attendee: anne })).getFirstSubcomponent("vevent")!;
    assert.equal(change.getFirstPropertyValue("sequence"), 2);
    const cancel = read(inviteIcs({ ...base, method: "CANCEL", sequence: 3, attendee: anne }));
    assert.equal(cancel.getFirstPropertyValue("method"), "CANCEL");
    assert.equal(cancel.getFirstSubcomponent("vevent")!.getFirstPropertyValue("status"), "CANCELLED");
    assert.equal(cancel.getFirstSubcomponent("vevent")!.getFirstPropertyValue("uid"), "agendaas-abc@agendaas.nl");
    const copy = read(inviteIcs({ ...base, method: "PUBLISH" }));
    assert.equal(copy.getFirstPropertyValue("method"), "PUBLISH");
    assert.equal(copy.getFirstSubcomponent("vevent")!.getFirstProperty("attendee"), null);
    assert.throws(() => inviteIcs({ ...base }), "a request needs someone to ask");
    const day = inviteIcs({ ...base, day: "2026-12-31", attendee: anne });
    assert.match(day, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
  });

  it("lets nothing typed by a visitor start a new line or property", () => {
    assert.equal(icsText("a\r\nATTENDEE:mailto:x@y.nl;b,c\\"), "a\\nATTENDEE:mailto:x@y.nl\\;b\\,c\\\\");
    assert.equal(foldLine("é".repeat(40)).split("\r\n ").length, 2);
    assert.throws(() => inviteIcs({ uid: "u", start: 0, end: 1, stamp: 0, summary: "s", organizer: { name: "x", email: "a@b.nl\r\nX:1" }, attendee: { name: "y", email: "m@example.org" } }));
  });
});

describe("afspraakpagina", () => {
  let now: Date;
  let store: MemoryBookingStore;
  let busy: Span[];
  let reads: string[];
  let svc: BookingService;

  const input = (over: Partial<BookingCreateInput> = {}): BookingCreateInput => ({
    title: "Afspraak met Mark",
    ownerName: "Mark",
    ownerEmail: "Mark@Example.org",
    calendarUrl: "https://outlook.office365.com/owa/calendar/geheim/calendar.ics",
    rules: { durationMinutes: 60, days: [1, 2, 3, 4, 5], from: "09:00", until: "12:00", noticeHours: 0, horizonDays: 2, timeZone: "Europe/Amsterdam" },
    ...over,
  });

  beforeEach(() => {
    now = new Date("2026-12-01T07:00:00Z");
    store = new MemoryBookingStore();
    busy = [];
    reads = [];
    svc = new BookingService(
      store,
      async (url) => {
        reads.push(url);
        if (url.includes("kapot")) throw Object.assign(new Error("x"), { userMessage: "Op dit adres staat (niet meer) een agenda." });
        return busy;
      },
      () => now
    );
  });

  it("seals the calendar address with the public link: the database alone doesn't give it", async () => {
    const sealed = sealAddress("https://example.org/a.ics", "public-token-aaaaaaaaaa");
    assert.equal(openAddress(sealed, "public-token-aaaaaaaaaa"), "https://example.org/a.ics");
    assert.equal(openAddress(sealed, "public-token-bbbbbbbbbb"), null);
    const r = await svc.create(input(), { verifiedUser: "mark" });
    assert.ok(r.ok);
    const row = await store.pageByPublicHash(hashToken(r.publicToken));
    assert.ok(row && !row.calendarCipher.includes("outlook") && row.ownerEmail === "mark@example.org");
    assert.equal(row.deleteAfter.getTime(), now.getTime() + BOOKING_DAYS * 86_400_000);
  });

  it("refuses an address that can't be read, with the reason, and stores nothing", async () => {
    const r = await svc.create(input({ calendarUrl: "https://example.org/kapot.ics" }));
    assert.deepEqual(r, { ok: false, error: "Op dit adres staat (niet meer) een agenda." });
    assert.equal((await svc.create(input({ rules: { ...input().rules, days: [] } }))).ok, false);
  });

  it("waits for the owner to open the mailed link before anyone can ask", async () => {
    const r = await svc.create(input());
    assert.ok(r.ok && r.pending);
    assert.equal((await svc.view(r.publicToken)).ok, false);
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok && m.page.confirmedNow && m.page.publicToken === r.publicToken && m.page.freeCount === 10);
    const v = await svc.view(r.publicToken);
    assert.ok(v.ok);
    assert.equal(v.page.slots.length, 10);
    assert.ok(!JSON.stringify(v.page).includes("example.org"), "a visitor sees neither the calendar address nor the owner's mail address");
  });

  it("holds a requested place, refuses it a second time and frees it when released", async () => {
    busy = [{ start: at("2026-12-01T09:00:00Z"), end: at("2026-12-01T10:00:00Z") }];
    const r = await svc.create(input(), { verifiedUser: "mark" });
    assert.ok(r.ok);
    const ask = { start: "2026-12-01T10:00:00.000Z", name: "Anne", email: "anne@example.org", subject: "Kennismaken" };
    assert.equal((await svc.book(r.publicToken, { ...ask, start: "2026-12-01T09:00:00.000Z" })).ok, false, "busy in the calendar");
    assert.equal((await svc.book(r.publicToken, { ...ask, email: "anne" })).ok, false);
    const b = await svc.book(r.publicToken, ask);
    assert.ok(b.ok);
    assert.equal(b.booked.endsAt.toISOString(), "2026-12-01T11:00:00.000Z");
    assert.equal(b.booked.page.ownerEmail, "mark@example.org");
    assert.equal((await svc.book(r.publicToken, ask)).ok, false, "held");
    const v = await svc.view(r.publicToken);
    assert.ok(v.ok && !v.page.slots.includes(ask.start) && !v.page.slots.includes("2026-12-01T10:30:00.000Z"));
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok);
    assert.deepEqual(m.page.requests.map((q) => [q.name, q.subject, q.startsAt]), [["Anne", "Kennismaken", ask.start]]);
    assert.equal((await svc.release("x".repeat(22), m.page.requests[0]!.id)).ok, false);
    assert.ok((await svc.release(r.adminToken, m.page.requests[0]!.id)).ok);
    assert.ok((await svc.book(r.publicToken, ask)).ok);
  });

  it("takes a request back when the mail failed, and caps the requests per day", async () => {
    const r = await svc.create(input({ rules: { ...input().rules, durationMinutes: 15, until: "17:00" } }), { verifiedUser: "mark" });
    assert.ok(r.ok);
    const v = await svc.view(r.publicToken);
    assert.ok(v.ok);
    const first = await svc.book(r.publicToken, { start: v.page.slots[0]!, name: "A", email: "a@example.org" });
    assert.ok(first.ok);
    await svc.undo(r.publicToken, first.booked.requestId);
    for (let i = 0; i < MAX_REQUESTS_PER_DAY; i++) assert.ok((await svc.book(r.publicToken, { start: v.page.slots[i]!, name: "A", email: "a@example.org" })).ok, String(i));
    const over = await svc.book(r.publicToken, { start: v.page.slots[MAX_REQUESTS_PER_DAY]!, name: "A", email: "a@example.org" });
    assert.ok(!over.ok && /morgen/.test(over.error));
  });

  it("goes away after its time, unless extended; requests go a day after they are over", async () => {
    const r = await svc.create(input(), { verifiedUser: "mark" });
    assert.ok(r.ok);
    assert.ok((await svc.book(r.publicToken, { start: "2026-12-01T10:00:00.000Z", name: "Anne", email: "anne@example.org" })).ok);
    now = new Date("2026-12-03T12:00:00Z");
    await svc.purge();
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok && m.page.requests.length === 0);
    now = new Date(now.getTime() + 80 * 86_400_000);
    assert.ok((await svc.extend(r.adminToken)).ok);
    now = new Date(now.getTime() + 80 * 86_400_000);
    assert.ok((await svc.view(r.publicToken)).ok);
    now = new Date(now.getTime() + 11 * 86_400_000);
    assert.equal((await svc.view(r.publicToken)).ok, false);
    assert.equal(await svc.purge(), 1);
    assert.ok((await svc.remove(r.adminToken)).ok === false);
  });

  it("says so when the calendar can't be read later on", async () => {
    const r = await svc.create(input(), { verifiedUser: "mark" });
    assert.ok(r.ok);
    svc = new BookingService(store, async () => Promise.reject(new Error("down")), () => now);
    const v = await svc.view(r.publicToken);
    assert.ok(!v.ok && /agenda van Mark/.test(v.error));
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok && m.page.freeCount === null && m.page.calendarError);
  });
});
