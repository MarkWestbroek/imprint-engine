import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { AdminContext } from "@imprint/runtime-admin";
import type { Overview } from "../src/actions";
import { period, venuesScreen } from "../src/admin-screen";
import type { Offer } from "../src/store";

const admin = {} as AdminContext;
const offer: Offer = { id: 1, createdAt: new Date("2027-01-10T12:00:00Z"), locale: "nl", name: "Anna <b>", email: "anna@example.org", phone: "+32 9 123 45 67", place: "Yogastudio Zon", line1: "Hoofdstraat 1", line2: "", postalCode: "9000", city: "Gent", country: "BE", lat: 51.05, lng: 3.72, availableFrom: "2027-04-12", availableTo: "2027-04-18", capacity: 40, costs: "donatie", remarks: "Trap, geen lift.", status: "contacted", priority: 2, notes: "Gebeld op 12 jan.", updatedAt: new Date("2027-01-12T09:00:00Z"), updatedBy: "eva" };
const render = async (path: string[], data: Overview | null) => {
  const node = await venuesScreen({ overview: async () => data, get: async (_admin, id) => data?.offers.find((o) => o.id === id) ?? null })({ admin, path, call: async () => null });
  return node === null ? null : renderToStaticMarkup(<>{node}</>);
};

test("the overview lists who offered what, when and for how much", async () => {
  const html = (await render([], { offers: [offer, { ...offer, id: 2, place: "Zaal Noord", lat: null, lng: null, availableTo: "", costs: "" }], limit: 500, retentionDays: 365 }))!;
  for (const part of ["Yogastudio Zon", "Anna &lt;b&gt;", "mailto:anna@example.org", "2027-04-12 to 2027-04-18", "from 2027-04-12", "about 40 people", "donatie", "Trap, geen lift.", "2 in all", "no point on the map", "1 without a point on the map", "365 days", "Hoofdstraat 1 · 9000 Gent · Belgium", "tel:+3291234567", "Contacted", "★★", "Gebeld op 12 jan.", 'href="/admin/locaties/1"', "Sort by"]) assert.ok(html.includes(part), part);
});

test("one offer opens to read, correct and keep notes on", async () => {
  const data = { offers: [offer, { ...offer, id: 2, country: "België", line1: "Hoofdstraat 1, Gent, België" }], limit: 500, retentionDays: 365 };
  const html = (await render(["1"], data))!;
  for (const part of ["All offered places", "Yogastudio Zon", "Your administration", "Gebeld op 12 jan.", 'value="Hoofdstraat 1"', 'value="+32 9 123 45 67"', "by eva", "Save", "Remove"]) assert.ok(html.includes(part), part);
  assert.match((await render(["2"], data))!, /typed the country as “België”/);
  assert.equal(await render(["9"], data), null);
  assert.equal(await render(["1", "x"], data), null);
  assert.equal(await render(["abc"], data), null);
});

test("without offers, without rights and on another path", async () => {
  assert.match((await render([], { offers: [], limit: 500, retentionDays: 365 }))!, /no offers yet/);
  assert.match((await render([], null))!, /For editors only/);
  assert.equal(await render(["x"], { offers: [], limit: 500, retentionDays: 365 }), null);
});

test("the period reads as a sentence part", () => {
  assert.equal(period({ availableFrom: "", availableTo: "" }), "not said");
  assert.equal(period({ availableFrom: "", availableTo: "2027-05-01" }), "until 2027-05-01");
});
