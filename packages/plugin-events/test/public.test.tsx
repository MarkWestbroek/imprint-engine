import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { PublicRouteContext } from "@imprint/runtime-admin";
import { eventsPublicRoute } from "../src/public";
import { messages } from "../src/messages";

/** The route itself, on a store with one coming and one past event. */
const items = [
  {
    slug: "sofia",
    title: "Evening in Sofia",
    start: "2099-04-10T19:00+03:00",
    location: "Sofia",
    coordinates: "42.6977, 23.3219",
    timeZone: "Europe/Sofia",
    ticketLink: "https://example.org",
    rsvp: true,
    maxAttendees: 30,
  },
  { slug: "before", title: "Before", start: "2020-04-10T19:00+03:00" },
];
const store = {
  listItems: async () => items.map((data) => ({ slug: data.slug, data })),
  getItem: async (_type: string, slug: string) => {
    const data = items.find((i) => i.slug === slug);
    return data ? { slug, data } : null;
  },
};
const imprint = { store, writableStore: store, uiLocale: "nl" };

async function html(slug: string[], side: { locale?: string; pathPrefix?: string } = {}) {
  const hit = await eventsPublicRoute({ imprint, slug, members: false, session: null, ...side } as unknown as PublicRouteContext);
  assert.ok(hit && "render" in hit);
  return { markup: renderToStaticMarkup(<>{hit.render}</>).replaceAll("&#x27;", "'"), title: hit.metadata?.title };
}

test("the overview and an event's page in every language, under its own prefix", async () => {
  for (const [locale, t] of Object.entries(messages)) {
    const pathPrefix = locale === "en" ? "" : `/${locale}`;
    const agenda = await html(["events"], { locale, pathPrefix });
    assert.equal(agenda.title, t.agenda);
    for (const text of [t.agenda, t.earlier(1), `aria-label="${t.map}"`, `href="${pathPrefix}/events/sofia"`]) assert.ok(agenda.markup.includes(text), `${locale}: ${text}`);

    const page = await html(["events", "sofia"], { locale, pathPrefix });
    for (const text of [t.event, t.when, t.where, t.signUp, t.maximum(30), t.tickets, "19:00", `href="${pathPrefix}/events"`]) assert.ok(page.markup.includes(text), `${locale}: ${text}`);
    if (locale !== "nl") for (const dutch of ["Evenement<", "Wanneer", "Waar<", "Aanmelden", "Maximaal"]) assert.ok(!page.markup.includes(dutch), `${locale}: ${dutch}`);
  }
});

test("a site that passes no language gets its own (uiLocale); no map without coordinates", async () => {
  assert.ok((await html(["events"])).markup.includes("Agenda"));
  const before = await html(["events", "before"]);
  assert.ok(before.markup.includes("geweest"));
  assert.ok(!before.markup.includes("Evenementen op de kaart"));
});
