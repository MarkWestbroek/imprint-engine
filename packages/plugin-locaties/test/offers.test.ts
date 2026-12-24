import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AdminContext } from "@imprint/runtime-admin";
import { venueActions } from "../src/actions";
import { venueTexts } from "../src/messages";
import { sortOffers } from "../src/labels";
import { readEdit, readOffer, RETENTION_DAYS } from "../src/service";
import type { Offer } from "../src/store";
import { MemoryOfferStore } from "./memory-store";

const now = new Date("2027-01-10T12:00:00Z");
const good = { locale: "nl", name: " Anna  Example ", email: "anna@example.org", phone: "+32 9 123 45 67", place: "Yogastudio Zon", line1: "Hoofdstraat 1", line2: "", postalCode: "9000", city: "Gent", country: "BE", lat: 51.05432123, lng: 3.72, availableFrom: "2027-04-12", availableTo: "2027-04-18", capacity: 40, costs: "donatie", remarks: "Trap, geen lift.\nParkeren voor de deur.", consent: true };
const admin = (editor: boolean) => ({ imprint: {}, auth: { editingSession: async () => (editor ? { name: "eva", role: "editor" } : null) } }) as unknown as AdminContext;

describe("the rules of an offer", () => {
  it("keeps a complete offer, tidied", () => {
    const r = readOffer(good, now);
    assert.ok(r.ok);
    const { consent: _consent, ...rest } = good;
    assert.deepEqual(r.offer, { ...rest, createdAt: now, name: "Anna Example", lat: 51.054321, status: "new", priority: 0, notes: "", updatedAt: null, updatedBy: "" });
  });

  it("says what is missing or wrong", () => {
    const bad = (change: object) => {
      const r = readOffer({ ...good, ...change }, now);
      return r.ok ? "ok" : r.error;
    };
    assert.equal(bad({ name: "A" }), "name");
    assert.equal(bad({ email: "anna@" }), "email");
    assert.equal(bad({ place: "" }), "place");
    assert.equal(bad({ country: "" }), "country");
    assert.equal(bad({ country: "België" }), "country", "a code from the list, not a name");
    assert.equal(bad({ phone: "call me" }), "phone");
    assert.equal(bad({ phone: "12" }), "phone");
    assert.equal(bad({ phone: "" }), "ok", "the phone number may be left out");
    assert.equal(bad({ line1: "", city: "", lat: undefined, lng: undefined }), "where");
    assert.equal(bad({ line1: "", city: "" }), "ok", "a point on the map is enough");
    assert.equal(bad({ line1: "", lat: undefined, lng: undefined }), "ok", "a town is enough");
    assert.equal(bad({ lat: undefined, lng: undefined }), "ok", "an address is enough");
    assert.equal(bad({ availableFrom: "2027-05-01" }), "period");
    assert.equal(bad({ availableTo: "soon" }), "period");
    assert.equal(bad({ availableFrom: "", availableTo: "" }), "ok", "the period may be left open");
    assert.equal(bad({ capacity: 0 }), "capacity");
    assert.equal(bad({ capacity: undefined }), "ok");
    assert.equal(bad({ consent: "on" }), "consent");
    assert.equal(bad({ lat: 200 }), "ok", "an impossible point is dropped, the address stays");
  });

  it("lets an editor change an offer and keep its administration, within the same rules", () => {
    const r = readEdit({ ...good, consent: undefined, city: " Ghent ", status: "contacted", priority: 9, notes: " Called 12 Jan.\r\nCalls back. " });
    assert.ok(r.ok);
    assert.equal(r.edit.city, "Ghent");
    assert.deepEqual([r.edit.status, r.edit.priority, r.edit.notes], ["contacted", 3, "Called 12 Jan.\nCalls back."]);
    const odd = readEdit({ ...good, status: "won", priority: "2" });
    assert.ok(odd.ok);
    assert.deepEqual([odd.edit.status, odd.edit.priority], ["new", 0]);
    assert.deepEqual(readEdit({ ...good, email: "" }), { ok: false, error: "email" });
  });

  it("cuts what is too long instead of keeping it", () => {
    const r = readOffer({ ...good, costs: "x".repeat(900), remarks: "y".repeat(5000) }, now);
    assert.ok(r.ok);
    assert.equal(r.offer.costs.length, 500);
    assert.equal(r.offer.remarks.length, 2000);
  });
});

describe("sending and reading offers", () => {
  const setup = (limited = false) => {
    const store = new MemoryOfferStore();
    return { store, actions: venueActions({ store, limited: async () => limited, now: () => now }) };
  };

  it("keeps an offer from a person", async () => {
    const { store, actions } = setup();
    assert.deepEqual(await actions.send(admin(false), good, "", 20_000), { ok: true });
    assert.equal(store.offers.length, 1);
    assert.equal(store.offers[0]!.place, "Yogastudio Zon");
  });

  it("thanks a machine and keeps nothing", async () => {
    const { store, actions } = setup();
    assert.deepEqual(await actions.send(admin(false), good, "http://spam.example", 20_000), { ok: true });
    assert.deepEqual(await actions.send(admin(false), good, "", 500), { ok: true });
    assert.deepEqual(await actions.send(admin(false), good, "", "fast" as never), { ok: true });
    assert.equal(store.offers.length, 0);
  });

  it("refuses a wrong offer and too many from one connection", async () => {
    const { store, actions } = setup(true);
    assert.deepEqual(await actions.send(admin(false), { ...good, email: "x" }, "", 20_000), { ok: false, error: "email" });
    assert.deepEqual(await actions.send(admin(false), good, "", 20_000), { ok: false, error: "busy" });
    assert.deepEqual(await actions.send(admin(false), null as never, "", 20_000), { ok: false, error: "failed" });
    assert.equal(store.offers.length, 0);
  });

  it("shows and removes offers for editors only", async () => {
    const { store, actions } = setup();
    await actions.send(admin(false), good, "", 20_000);
    assert.equal(await actions.overview(admin(false)), null);
    assert.deepEqual(await actions.remove(admin(false), 1), { ok: false });
    assert.equal((await actions.overview(admin(true)))!.offers.length, 1);
    assert.deepEqual(await actions.remove(admin(true), "1" as never), { ok: false });
    assert.deepEqual(await actions.remove(admin(true), 1), { ok: true });
    assert.equal(store.offers.length, 0);
  });

  it("lets editors only open and change an offer, and records who did", async () => {
    const { store, actions } = setup();
    await actions.send(admin(false), good, "", 20_000);
    const edit = { ...good, place: "Yogastudio Zon (boven)", status: "suitable", priority: 2, notes: "Gebeld." };
    assert.equal(await actions.get(admin(false), 1), null);
    assert.deepEqual(await actions.update(admin(false), 1, edit), { ok: false, error: "failed" });
    assert.equal((await actions.get(admin(true), 1))!.place, "Yogastudio Zon");
    assert.deepEqual(await actions.update(admin(true), 1, { ...edit, country: "" }), { ok: false, error: "country" });
    assert.deepEqual(await actions.update(admin(true), 7, edit), { ok: false, error: "failed" });
    assert.deepEqual(await actions.update(admin(true), 1, edit), { ok: true });
    const kept = store.offers[0]!;
    assert.deepEqual([kept.place, kept.status, kept.priority, kept.notes, kept.updatedBy, kept.updatedAt], ["Yogastudio Zon (boven)", "suitable", 2, "Gebeld.", "eva", now]);
    assert.deepEqual([kept.createdAt, kept.locale], [now, "nl"], "when and in which language it came in stays");
  });

  it("removes an offer by itself after the retention time", async () => {
    const { store, actions } = setup();
    const day = 86_400_000;
    await store.add({ ...readOfferOk().offer, createdAt: new Date(now.getTime() - (RETENTION_DAYS + 1) * day) });
    await store.add({ ...readOfferOk().offer, createdAt: new Date(now.getTime() - (RETENTION_DAYS - 1) * day) });
    assert.equal((await actions.overview(admin(true)))!.offers.length, 1);
  });
});

function readOfferOk() {
  const r = readOffer(good, now);
  assert.ok(r.ok);
  return r;
}

describe("sorting the overview", () => {
  const base = readOfferOk().offer;
  const offers: Offer[] = [
    { ...base, id: 1, createdAt: new Date("2027-01-01"), country: "NL", city: "Utrecht", priority: 0, status: "declined", availableFrom: "" },
    { ...base, id: 2, createdAt: new Date("2027-01-02"), country: "BE", city: "Gent", priority: 3, status: "contacted", availableFrom: "2027-04-20" },
    { ...base, id: 3, createdAt: new Date("2027-01-03"), country: "BE", city: "Antwerpen", priority: 0, status: "new", availableFrom: "2027-04-12" },
  ];
  const ids = (key: Parameters<typeof sortOffers>[1]) => sortOffers(offers, key).map((o) => o.id);
  it("orders by priority, date, country, status and first free day", () => {
    assert.deepEqual(ids("priority"), [2, 3, 1]);
    assert.deepEqual(ids("received"), [3, 2, 1]);
    assert.deepEqual(ids("country"), [3, 2, 1]);
    assert.deepEqual(ids("status"), [3, 2, 1]);
    assert.deepEqual(ids("from"), [3, 2, 1]);
    assert.deepEqual(offers.map((o) => o.id), [1, 2, 3], "the list itself is left alone");
  });
});

describe("the texts", () => {
  it("are complete in every language", () => {
    const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? keys(v as object).map((s) => `${k}.${s}`) : [k]));
    const en = keys(venueTexts.en).sort();
    for (const locale of ["nl", "fr", "de", "bg", "es", "pl"]) {
      const t = venueTexts[locale];
      assert.ok(t, locale);
      assert.deepEqual(keys(t).sort(), en, locale);
      assert.notEqual(t.send, venueTexts.en.send, locale);
    }
  });
});
