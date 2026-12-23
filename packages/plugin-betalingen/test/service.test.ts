import assert from "node:assert/strict";
import path from "node:path";
import { after, beforeEach, describe, it } from "node:test";
import { sql } from "drizzle-orm";
import { createPgDb, type PgDb } from "@imprint/content-core/db-store.pg";
import { migratePluginStorage } from "@imprint/content-core/plugin-storage";
import type { Offer } from "../src/offer";
import { HOLD_MINUTES, PaymentService, UNPAID_DAYS, type OrderInput } from "../src/service";
import { paymentsStorage } from "../src/storage";
import type { PaymentStore } from "../src/store";
import { PgPaymentStore } from "../src/store.pg";
import { FakeProvider } from "./fake-provider";
import { MemoryPaymentStore } from "./memory-store";

/** The rules of ordering and paying, on the store in memory and (with TEST_PG_DATABASE_URL, `npm run test:db`) on Postgres. */
const url = process.env.TEST_PG_DATABASE_URL;
if (url && !new URL(url).pathname.endsWith("_test")) throw new Error("TEST_PG_DATABASE_URL must point at a *_test database");

const input = (quantities: Record<string, number>, over: Partial<OrderInput> = {}): OrderInput => ({
  kind: "event",
  item: "evening",
  name: "Anna Example",
  email: "anna@example.org",
  locale: "en",
  quantities,
  ...over,
});
const urls = () => ({ returnUrl: "https://site.example/tickets/order", webhookUrl: "https://site.example/api/payments/webhook" });

function rules(name: string, skip: string | false, open: () => Promise<PaymentStore>, close: () => Promise<void> = async () => {}) {
  describe(name, { skip }, () => {
    let store: PaymentStore;
    let provider: FakeProvider;
    let service: PaymentService;
    let offer: Offer | null;
    let now: Date;

    beforeEach(async () => {
      store = await open();
      provider = new FakeProvider();
      now = new Date("2027-01-10T12:00:00Z");
      offer = {
        title: "Evening",
        href: "/events/evening",
        closed: false,
        max: 8,
        types: [
          { code: "regular", name: "Regular", priceCents: 2500, quantity: 5 },
          { code: "low", name: "Low income", priceCents: 1050, quantity: 5 },
          { code: "child", name: "Child", priceCents: 0 },
        ],
        when: () => "Saturday",
        place: "Cologne",
      };
      service = new PaymentService(store, provider, "vedatour", async () => offer, () => now);
    });
    after(close);

    const place = async (q: Record<string, number>) => {
      const r = await service.order(input(q), urls);
      assert.ok(r.ok, JSON.stringify(r));
      return r;
    };
    const left = async () => Object.fromEntries((await service.view("event", "evening"))!.types.map((t) => [t.code, t.max]));

    it("takes the price from the offer and holds the tickets until paid", async () => {
      const r = await place({ regular: 2, low: 1 });
      assert.equal(r.order.totalCents, 6050);
      assert.equal(provider.made[0]!.amountCents, 6050);
      assert.equal(provider.made[0]!.ref, r.order.ref);
      assert.match(r.checkoutUrl!, /^https:\/\/pay/);
      assert.deepEqual(await left(), { regular: 3, low: 4, child: 5 });
      assert.deepEqual(await store.ticketsOf(r.order.id), []);
    });

    it("delivers once, however often the payment is reported, also at the same time", async () => {
      const r = await place({ regular: 2, child: 1 });
      const id = provider.become(r.order.ref, "paid");
      await Promise.all([service.notified(id), service.notified(id), service.byToken(r.order.token), service.notified(id)]);
      const order = await service.byToken(r.order.token);
      assert.equal(order!.status, "paid");
      assert.equal(order!.oversold, false);
      const tickets = await store.ticketsOf(r.order.id);
      assert.deepEqual(tickets.map((t) => [t.position, t.name]), [[1, "Regular"], [2, "Regular"], [3, "Child"]]);
      assert.equal(new Set(tickets.map((t) => t.code)).size, 3);
      assert.equal((await store.ticketByCode(tickets[0]!.code))!.order.ref, r.order.ref);
      // One mail, whoever asks.
      assert.deepEqual((await Promise.all([1, 2, 3].map(() => store.claimMail(r.order.id, now)))).filter(Boolean), [true]);
      await store.releaseMail(r.order.id);
      assert.equal(await store.claimMail(r.order.id, now), true);
    });

    it("the visitor coming back proves nothing: the payment service decides, also without a webhook", async () => {
      const r = await place({ regular: 1 });
      now = new Date(now.getTime() + 60_000);
      const waiting = (await service.byToken(r.order.token))!;
      assert.equal(waiting.status, "pending");
      // Who left the payment page can go back to it, while the tickets are held.
      assert.equal(await service.checkoutOf(waiting), r.checkoutUrl);
      assert.equal(await service.checkoutOf({ ...waiting, holdUntil: now }), null);
      provider.become(r.order.ref, "paid");
      assert.equal((await service.byToken(r.order.token))!.status, "pending"); // asked a moment ago
      now = new Date(now.getTime() + 3_000);
      assert.equal((await service.byToken(r.order.token))!.status, "paid");
      assert.equal(await service.checkoutOf((await service.byToken(r.order.token))!), null);
      const asked = provider.asked;
      await service.byToken(r.order.token);
      assert.equal(provider.asked, asked); // decided: no more questions
    });

    it("gives the tickets back when the payment stops, and keeps a paid order paid", async () => {
      for (const status of ["canceled", "expired", "failed"] as const) {
        const r = await place({ regular: 5 });
        assert.equal((await left()).regular, 0);
        assert.equal((await service.notified(provider.become(r.order.ref, status)))!.status, status);
        assert.equal((await left()).regular, 5);
      }
      const r = await place({ regular: 1 });
      await service.notified(provider.become(r.order.ref, "paid"));
      await service.notified(provider.become(r.order.ref, "failed"));
      assert.equal((await service.byToken(r.order.token))!.status, "paid");
    });

    it("ignores a payment that is not this order's: other amount, currency, mode, site, id", async () => {
      const r = await place({ regular: 1 });
      const id = provider.become(r.order.ref, "paid");
      const real = { ...provider.payments.get(id)! };
      for (const wrong of [{ amountCents: 1 }, { currency: "USD" }, { test: false }, { site: "other" }, { ref: "NOPE" }]) {
        provider.payments.set(id, { ...real, ...wrong });
        assert.equal(await service.notified(id), null, JSON.stringify(wrong));
      }
      provider.payments.set("tr_other", { ...real, id: "tr_other" });
      assert.equal(await service.notified("tr_other"), null);
      assert.equal(await service.notified("tr_unknown"), null);
      assert.equal((await store.orderByRef(r.order.ref))!.status, "pending");
    });

    it("never sells more than there is, with fifty buyers at once", async () => {
      const results = await Promise.all(Array.from({ length: 50 }, () => service.order(input({ regular: 1 }), urls)));
      assert.equal(results.filter((r) => r.ok).length, 5);
      assert.ok(results.every((r) => r.ok || r.error === "sold-out"));
      // The maximum over all kinds: 8, of which 5 are gone.
      assert.deepEqual(await left(), { regular: 0, low: 3, child: 3 });
      assert.deepEqual(await service.order(input({ low: 2, child: 2 }), urls), { ok: false, error: "sold-out" });
      await place({ low: 2, child: 1 });
    });

    it("lets go of an unpaid order after its hold; paid later it is still delivered, and marked when it no longer fits", async () => {
      const late = await place({ regular: 5 });
      now = new Date(now.getTime() + (HOLD_MINUTES + 1) * 60_000);
      const next = await place({ regular: 4 });
      await service.notified(provider.become(next.order.ref, "paid"));
      const done = await service.notified(provider.become(late.order.ref, "paid"));
      assert.equal(done!.status, "paid");
      assert.equal(done!.oversold, true);
      assert.equal((await store.ticketsOf(late.order.id)).length, 5);
    });

    it("free tickets need no payment", async () => {
      const r = await place({ child: 2 });
      assert.equal(r.checkoutUrl, null);
      assert.equal(r.order.status, "paid");
      assert.equal(provider.made.length, 0);
      assert.equal((await store.ticketsOf(r.order.id)).length, 2);
    });

    it("refuses what is not right, and orders nothing when the payment service is down", async () => {
      const refused = async (i: OrderInput) => {
        const r = await service.order(i, urls);
        return r.ok ? "ok" : r.error;
      };
      assert.equal(await refused(input({ regular: 1 }, { name: " " })), "name");
      for (const email of ["", "anna", "a@b", "a@b.nl, c@d.nl", "a b@c.nl"]) assert.equal(await refused(input({ regular: 1 }, { email })), "email", email);
      for (const q of [{}, { regular: 0 }, { regular: -1 }, { regular: 1.5 }, { regular: 11 }, { nothing: 1 }]) assert.equal(await refused(input(q as Record<string, number>)), "nothing", JSON.stringify(q));
      provider.down = true;
      assert.equal(await refused(input({ regular: 5 })), "payment");
      assert.equal((await left()).regular, 5);
      offer!.closed = true;
      assert.equal(await refused(input({ regular: 1 })), "closed");
      assert.equal(await service.view("event", "evening"), null);
      offer = null;
      assert.equal(await refused(input({ regular: 1 })), "closed");
    });

    it("shows the seller what was ordered and what was paid, real and test apart", async () => {
      const first = await place({ regular: 2, low: 1 });
      await service.notified(provider.become(first.order.ref, "paid"));
      now = new Date(now.getTime() + 60_000);
      const second = await place({ regular: 1, child: 2 });
      await service.notified(provider.become(second.order.ref, "paid"));
      now = new Date(now.getTime() + 60_000);
      const open = await place({ low: 1 });
      const listed = await store.listOrders(true, 10);
      assert.deepEqual(listed.map((o) => [o.ref, o.status]), [[open.order.ref, "pending"], [second.order.ref, "paid"], [first.order.ref, "paid"]]);
      assert.deepEqual(listed[2]!.lines, [
        { code: "regular", name: "Regular", unitCents: 2500, quantity: 2 },
        { code: "low", name: "Low income", unitCents: 1050, quantity: 1 },
      ]);
      assert.equal((await store.listOrders(true, 2)).length, 2);
      // Only what was paid counts as sold.
      assert.deepEqual(await store.sales(true), [
        { kind: "event", item: "evening", title: "Evening", cents: 2 * 2500 + 1050 + 2500, types: [{ code: "child", name: "Child", sold: 2 }, { code: "low", name: "Low income", sold: 1 }, { code: "regular", name: "Regular", sold: 3 }] },
      ]);
      assert.deepEqual([await store.listOrders(false, 10), await store.sales(false)], [[], []]);
    });

    it("forgets what was never paid, and keeps what was", async () => {
      const paid = await place({ regular: 1 });
      await service.notified(provider.become(paid.order.ref, "paid"));
      const unpaid = await place({ regular: 1 });
      now = new Date(now.getTime() + (UNPAID_DAYS * 24 + 1) * 3_600_000);
      await place({ low: 1 });
      assert.equal(await store.orderByToken(unpaid.order.token), null);
      assert.ok(await store.orderByToken(paid.order.token));
    });
  });
}

rules("in memory", false, async () => new MemoryPaymentStore());

let db: PgDb | undefined;
rules(
  "on Postgres",
  !url && "TEST_PG_DATABASE_URL not set",
  async () => {
    if (!db) {
      db = createPgDb(url!);
      await db.execute(sql`drop table if exists betalingen_tickets, betalingen_payments, betalingen_lines, betalingen_orders cascade`);
      await db.execute(sql`drop table if exists drizzle.plugin_betalingen_migrations`);
      const folder = path.resolve(import.meta.dirname, "..", paymentsStorage.migrations.postgres!);
      await migratePluginStorage({ dialect: "postgres", db }, "betalingen", folder);
      await migratePluginStorage({ dialect: "postgres", db }, "betalingen", folder); // idempotent
    }
    await db.execute(sql`truncate betalingen_orders cascade`);
    return new PgPaymentStore(db);
  },
  async () => {
    await db?.$client.end();
  }
);
