import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { catalogLocales } from "@imprint/content-core/messages";
import { EventList } from "../src/event-list";
import { eventHref, formatDay, formatWhen, isPast, withZone } from "../src/href";
import { messages } from "../src/messages";
import { parseCoordinates, placesOf } from "../src/places";
import { EventSchema } from "../src/schemas";
import { eventWhen } from "../src/when";

const sofia = EventSchema.parse({
  slug: "sofia",
  title: "Evening in Sofia",
  start: "2027-04-10T19:00+03:00",
  end: "2027-04-10T21:30+03:00",
  location: "Sofia",
  coordinates: "42.6977, 23.3219",
  timeZone: "Europe/Sofia",
  online: true,
});

test("an event shows the clock of its own place, not the Dutch one", () => {
  assert.match(formatWhen(sofia.start, sofia.end, "en", sofia.timeZone), /^Saturday,? 10 April 2027, 19:00–21:30$/); // the comma depends on the ICU version
  assert.equal(formatWhen(sofia.start, "", "nl"), "zaterdag 10 april 2027, 18:00");
  assert.equal(withZone("2027-04-10T19:00", "Europe/Sofia"), "2027-04-10T19:00+03:00");
});

test("the agenda in six languages, with the addresses of that side of the site", () => {
  assert.deepEqual(catalogLocales(messages), ["en", "nl", "fr", "de", "bg", "es", "pl"]);
  const expected: Record<string, [string, string]> = {
    en: ["10 April", "also online"],
    nl: ["zaterdag 10 april", "ook online"],
    fr: ["samedi 10 avril", "aussi en ligne"],
    de: ["Samstag, 10. April", "auch online"],
    bg: ["събота, 10 април", "и онлайн"],
    es: ["sábado, 10 de abril", "también en línea"],
    pl: ["sobota, 10 kwietnia", "także online"],
  };
  for (const [locale, [day, online]] of Object.entries(expected)) {
    const prefix = locale === "en" ? "" : `/${locale}`;
    const html = renderToStaticMarkup(<EventList events={[sofia]} locale={locale} prefix={prefix} />);
    assert.ok(html.includes(day), `${locale}: ${html}`);
    assert.ok(html.includes(online), locale);
    assert.ok(html.includes(`href="${prefix}/events/sofia"`), locale);
    assert.ok(html.includes("19:00") && !html.includes("18:00"), locale);
  }
  assert.equal(formatDay(sofia.start, "nl"), "zaterdag 10 april 2027");
  assert.equal(eventHref("sofia", "/bg"), "/bg/events/sofia");
});

test("a component that is told no language stays Dutch", () => {
  assert.ok(renderToStaticMarkup(<EventList events={[]} />).includes("Geen evenementen."));
});

test("coordinates: as a map site copies them, and nothing else", () => {
  assert.deepEqual(parseCoordinates("42.6977, 23.3219"), { lat: 42.6977, lng: 23.3219 });
  assert.deepEqual(parseCoordinates("-33.86,151.2"), { lat: -33.86, lng: 151.2 });
  for (const wrong of ["", "Sofia", "42,6977 23,3219", "95.0, 10.0", "10, 190"]) assert.equal(parseCoordinates(wrong), null, wrong);
  assert.equal(EventSchema.safeParse({ ...sofia, coordinates: "Sofia" }).success, false);
  assert.equal(EventSchema.safeParse({ ...sofia, timeZone: "Sofia" }).success, false);
});

test("one marker per place; events without coordinates are not on the map", () => {
  const utrecht = { ...sofia, slug: "utrecht", coordinates: "52.0907, 5.1214", timeZone: "Europe/Amsterdam" };
  const places = placesOf([sofia, { ...sofia, slug: "sofia-2", coordinates: "42.69770,23.32190" }, utrecht, { ...sofia, slug: "nowhere", coordinates: "" }]);
  assert.deepEqual(places.map((p) => p.events.map((e) => e.slug)), [["sofia", "sofia-2"], ["utrecht"]]);
});

test("an event from before these fields still parses, in Dutch time and off the map", () => {
  const old = EventSchema.parse({ slug: "a", title: "A", start: "2026-11-30T15:00+01:00" });
  assert.deepEqual([old.coordinates, old.timeZone], ["", "Europe/Amsterdam"]);
});

test("a day without a time yet: the day and 'time to be announced', never the stored time", () => {
  const tour = EventSchema.parse({ ...sofia, start: "2027-04-10T00:00+03:00", end: "", timeToCome: true });
  assert.match(eventWhen(tour, "en"), /^Saturday,? 10 April 2027 \(time to be announced\)$/);
  assert.equal(eventWhen(tour, "nl"), "zaterdag 10 april 2027 (tijd volgt)");
  assert.equal(eventWhen(sofia, "nl"), formatWhen(sofia.start, sofia.end, "nl", sofia.timeZone));
  for (const locale of catalogLocales(messages)) {
    const html = renderToStaticMarkup(<EventList events={[tour]} locale={locale} />);
    assert.ok(html.includes(messages[locale as keyof typeof messages].timeToCome), locale);
    assert.ok(!html.includes("00:00"), locale);
  }
  // Coming until the day itself is over.
  assert.equal(isPast(tour, new Date("2027-04-10T18:00+03:00")), false);
  assert.equal(isPast(tour, new Date("2027-04-11T01:00+03:00")), true);
});
