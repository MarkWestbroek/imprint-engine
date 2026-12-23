import { eventHref, eventWhen, getEvent, isPast } from "@imprint/plugin-events";
import { parsePrice } from "./money";
import type { OfferSource } from "./offer";

/** Tickets for the events of plugin-events: the kinds in the event's `tickets`. Public events only. */
export function eventTickets(): OfferSource {
  return {
    kind: "event",
    async offer(imprint, slug) {
      const event = await getEvent(imprint.store, slug);
      if (!event || event.access !== "public") return null;
      // Without a known time: until the day is over; else until it begins.
      const closed = event.timeToCome ? isPast(event) : new Date(event.start).getTime() <= Date.now();
      return {
        title: event.title,
        href: eventHref(event.slug),
        closed,
        types: event.tickets.map((t) => ({ code: t.code, name: t.name, priceCents: parsePrice(t.price)!, quantity: t.quantity })),
        max: event.maxAttendees,
        when: (locale) => eventWhen(event, locale),
        place: [event.location, event.address !== event.location ? event.address : ""].filter(Boolean).join(", "),
      };
    },
  };
}
