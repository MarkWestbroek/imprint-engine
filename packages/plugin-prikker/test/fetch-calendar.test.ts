import assert from "node:assert/strict";
import { describe, it } from "node:test";
import ICAL from "ical.js";
import { busyFromIcs } from "../src/busy";
import { blockedAddress, CalendarFetchError, calendarUrl, fetchCalendar } from "../src/fetch-calendar";

describe("agenda-adres ophalen", () => {
  it("accepts https and webcal, nothing else", () => {
    assert.equal(calendarUrl("webcal://p01-caldav.icloud.com/published/2/abc")?.toString(), "https://p01-caldav.icloud.com/published/2/abc");
    assert.equal(calendarUrl("  https://outlook.office365.com/owa/calendar/x/y/calendar.ics ")?.hostname, "outlook.office365.com");
    for (const bad of ["http://example.org/a.ics", "file:///etc/passwd", "ftp://example.org/a.ics", "javascript:alert(1)", "https://user:pw@example.org/a.ics", "https://example.org:8443/a.ics", "geen adres", "", 42]) {
      assert.equal(calendarUrl(bad), null, String(bad));
    }
  });

  it("refuses internal addresses", () => {
    for (const a of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.10", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "niet-een-ip"]) {
      assert.equal(blockedAddress(a), true, a);
    }
    for (const a of ["62.129.142.42", "8.8.8.8", "172.32.0.1", "2a00:1450:4001:80b::200e", "::ffff:8.8.8.8"]) {
      assert.equal(blockedAddress(a), false, a);
    }
  });

  it("does not fetch from inside the network, also not by name", async () => {
    for (const u of ["https://127.0.0.1/a.ics", "https://[::1]/a.ics", "https://localhost/a.ics"]) {
      await assert.rejects(fetchCalendar(u), (e: unknown) => e instanceof CalendarFetchError && !e.userMessage.includes("127.0.0.1") && !e.userMessage.includes("localhost"));
    }
    await assert.rejects(fetchCalendar("http://example.org/a.ics"), CalendarFetchError);
  });

  it("a file's time zones don't stay behind (the server is shared by every visitor)", () => {
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//t//NL",
      "BEGIN:VTIMEZONE", "TZID:Eigen zone", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0500", "TZOFFSETTO:+0500", "END:STANDARD", "END:VTIMEZONE",
      "BEGIN:VEVENT", "UID:a", "DTSTART;TZID=Eigen zone:20261202T150000", "DTEND;TZID=Eigen zone:20261202T160000", "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const busy = busyFromIcs(ics, Date.UTC(2026, 11, 1), Date.UTC(2026, 11, 4), "Europe/Amsterdam");
    assert.equal(new Date(busy[0]!.start).toISOString(), "2026-12-02T10:00:00.000Z"); // read with the file's own +05:00
    assert.equal(ICAL.TimezoneService.has("Eigen zone"), false);
  });
});
