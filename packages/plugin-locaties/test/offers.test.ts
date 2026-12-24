import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AdminContext } from "@imprint/runtime-admin";
import { venueActions } from "../src/actions";
import { venueTexts } from "../src/messages";
import { readOffer, RETENTION_DAYS } from "../src/service";
import { MemoryOfferStore } from "./memory-store";

const now = new Date("2027-01-10T12:00:00Z");
const good = { locale: "nl", name: " Anna  Example ", email: "anna@example.org", place: "Yogastudio Zon", address: "Hoofdstraat 1, Gent", country: "België", lat: 51.05432123, lng: 3.72, availableFrom: "2027-04-12", availableTo: "2027-04-18", capacity: 40, costs: "donatie", remarks: "Trap, geen lift.\nParkeren voor de deur.", consent: true };
const admin = (editor: boolean) => ({ imprint: {}, auth: { editingSession: async () => (editor ? { name: "e", role: "editor" } : null) } }) as unknown as AdminContext;

describe("the rules of an offer", () => {
  it("keeps a complete offer, tidied", () => {
    const r = readOffer(good, now);
    assert.ok(r.ok);
    const { consent: _consent, ...rest } = good;
    assert.deepEqual(r.offer, { ...rest, createdAt: now, name: "Anna Example", lat: 51.054321 });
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
    assert.equal(bad({ address: "", lat: undefined, lng: undefined }), "where");
    assert.equal(bad({ address: "" }), "ok", "a point on the map is enough");
    assert.equal(bad({ lat: undefined, lng: undefined }), "ok", "an address is enough");
    assert.equal(bad({ availableFrom: "2027-05-01" }), "period");
    assert.equal(bad({ availableTo: "soon" }), "period");
    assert.equal(bad({ availableFrom: "", availableTo: "" }), "ok", "the period may be left open");
    assert.equal(bad({ capacity: 0 }), "capacity");
    assert.equal(bad({ capacity: undefined }), "ok");
    assert.equal(bad({ consent: "on" }), "consent");
    assert.equal(bad({ lat: 200 }), "ok", "an impossible point is dropped, the address stays");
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

describe("the texts", () => {
  it("are complete in every language", () => {
    const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? keys(v as object).map((s) => `${k}.${s}`) : [k]));
    const en = keys(venueTexts.en).sort();
    for (const locale of ["nl", "fr", "de", "bg", "es"]) {
      const t = venueTexts[locale];
      assert.ok(t, locale);
      assert.deepEqual(keys(t).sort(), en, locale);
      assert.notEqual(t.send, venueTexts.en.send, locale);
    }
  });
});
