import assert from "node:assert/strict";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { sql } from "drizzle-orm";
import { createPgDb, type PgDb } from "@imprint/content-core/db-store.pg";
import { migratePluginStorage } from "@imprint/content-core/plugin-storage";
import { BookingService } from "../src/booking-service";
import { PgBookingStore } from "../src/booking-store.pg";
import { PrikkerService } from "../src/service";
import { PgPrikkerStore } from "../src/store.pg";
import { prikkerStorage } from "../src/storage";

/**
 * The Postgres store, through the real plugin migration (design/plugin-opslag.md):
 * runs with TEST_PG_DATABASE_URL (`npm run test:db`), on a *_test database,
 * and starts from scratch — the prikker's tables and journal are dropped first.
 */
const url = process.env.TEST_PG_DATABASE_URL;
if (url && !new URL(url).pathname.endsWith("_test")) throw new Error("TEST_PG_DATABASE_URL must point at a *_test database");

describe("PgPrikkerStore", { skip: !url && "TEST_PG_DATABASE_URL not set" }, () => {
  let db: PgDb;
  let now = new Date("2026-12-01T09:00:00Z");
  let svc: PrikkerService;

  before(async () => {
    db = createPgDb(url!);
    await db.execute(sql`drop table if exists prikker_booking_requests, prikker_booking_pages, prikker_answers, prikker_participants, prikker_options, prikker_polls cascade`);
    await db.execute(sql`drop table if exists drizzle.plugin_prikker_migrations`);
    const folder = path.resolve(import.meta.dirname, "..", prikkerStorage.migrations.postgres!);
    await migratePluginStorage({ dialect: "postgres", db }, "prikker", folder);
    await migratePluginStorage({ dialect: "postgres", db }, "prikker", folder); // idempotent
    svc = new PrikkerService(new PgPrikkerStore(db), () => now);
  });

  after(async () => {
    await db?.$client.end();
  });

  it("creates, answers, changes, picks, withdraws and removes — answers cascade", async () => {
    const r = await svc.create(
      {
        title: "Overleg",
        timeZone: "Europe/Amsterdam",
        durationMinutes: 90,
        organizerName: "Mark",
        organizerEmail: "mark@example.org",
        maxParticipants: 2,
        options: [{ start: "2026-12-09T13:00:00Z" }, { start: "2026-12-08T13:00:00Z" }],
      },
      { verifiedUser: "mark" }
    );
    assert.ok(r.ok);
    const v = await svc.view(r.publicToken);
    assert.ok(v.ok);
    const [a, b] = v.poll.options.map((o) => String(o.id));
    assert.equal(v.poll.options[0]!.startsAt, "2026-12-08T13:00:00.000Z");
    assert.equal(v.poll.options[0]!.endsAt, "2026-12-08T14:30:00.000Z");

    const anne = await svc.respond(r.publicToken, { name: "Anne", email: "anne@example.org", answers: { [a!]: "yes", [b!]: "maybe" } });
    assert.ok(anne.ok);
    const bert = await svc.respond(r.publicToken, { name: "Bert", answers: { [a!]: "yes" } });
    assert.ok(bert.ok);
    assert.equal((await svc.respond(r.publicToken, { name: "Cor", answers: { [a!]: "yes" } })).ok, false, "full");
    assert.ok((await svc.respond(r.publicToken, { name: "Anne", answers: { [b!]: "yes" } }, anne.editToken)).ok);

    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok);
    assert.equal(m.poll.participantCount, 2);
    assert.deepEqual(m.poll.participants.map((p) => p.answers), [{ [b!]: "yes" }, { [a!]: "yes" }]);
    assert.equal(m.poll.withEmail, 0, "Anne's second answer left no address");

    assert.ok((await svc.choose(r.adminToken, Number(b))).ok);
    assert.ok((await svc.withdraw(r.publicToken, bert.editToken)).ok);
    assert.ok((await svc.remove(r.adminToken)).ok);
    const left = await db.execute(sql`select (select count(*) from prikker_options)::int as o, (select count(*) from prikker_participants)::int as p, (select count(*) from prikker_answers)::int as a`);
    assert.deepEqual(left.rows[0], { o: 0, p: 0, a: 0 });
  });

  it("purges what is past its retention", async () => {
    const r = await svc.create({ title: "Weg", timeZone: "UTC", organizerName: "M", organizerEmail: "m@example.org", options: [{ day: "2026-12-10" }] }, {});
    assert.ok(r.ok);
    now = new Date("2026-12-05T00:00:00Z"); // unconfirmed: two days
    assert.equal(await svc.purge(), 1);
  });
  it("finds the polls that close soon and were not reminded", async () => {
    // Relative to `now`: an earlier test moved the clock.
    const inHours = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();
    const r = await svc.create(
      { title: "Sluit morgen", timeZone: "Europe/Amsterdam", durationMinutes: 60, organizerName: "Mark", organizerEmail: "mark@example.org", closesAt: inHours(23), options: [{ start: inHours(200) }] },
      { verifiedUser: "mark" }
    );
    assert.ok(r.ok);
    assert.deepEqual((await svc.dueReminders()).map((d) => d.title), ["Sluit morgen"]);
    assert.deepEqual(await svc.dueReminders(), []);
    assert.ok((await svc.edit(r.adminToken, { addOptions: [{ start: inHours(224) }] })).ok);
    assert.ok((await svc.choose(r.adminToken, null)).ok);
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok && m.poll.options.length === 2 && m.poll.invited === null);
    assert.ok((await svc.remove(r.adminToken)).ok);
  });

  it("appointment pages: a place can be asked for once, requests go with the page", async () => {
    const bookings = new BookingService(new PgBookingStore(db), async () => [], () => now);
    const r = await bookings.create(
      {
        title: "Spreekuur",
        ownerName: "Mark",
        ownerEmail: "mark@example.org",
        calendarUrl: "https://example.org/agenda.ics",
        rules: { durationMinutes: 30, days: [1, 2, 3, 4, 5, 6, 7], from: "09:00", until: "17:00", noticeHours: 0, horizonDays: 7, timeZone: "Europe/Amsterdam" },
      },
      { verifiedUser: "mark" }
    );
    assert.ok(r.ok);
    const v = await bookings.view(r.publicToken);
    assert.ok(v.ok && v.page.slots.length > 0);
    const ask = { start: v.page.slots[0]!, name: "Anne", email: "anne@example.org", subject: "Vraag" };
    const [a, b] = await Promise.all([bookings.book(r.publicToken, ask), bookings.book(r.publicToken, ask)]);
    assert.equal([a, b].filter((x) => x.ok).length, 1, "two at once: one gets the place");
    const m = await bookings.manage(r.adminToken);
    assert.ok(m.ok && m.page.requests.length === 1 && m.page.requests[0]!.name === "Anne");
    assert.ok((await bookings.release(r.adminToken, m.page.requests[0]!.id)).ok);
    assert.ok((await bookings.book(r.publicToken, ask)).ok);
    assert.ok((await bookings.remove(r.adminToken)).ok);
    const left = await db.execute(sql`select count(*)::int as n from prikker_booking_requests`);
    assert.equal((left.rows[0] as { n: number }).n, 0);
  });
});
