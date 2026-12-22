import { messagesFor } from "@imprint/content-core/messages";
import { MapIsland } from "@imprint/widgets-standard/map";
import { eventHref, formatWhen } from "./href";
import { EVENTS_LOCALE, messages } from "./messages";
import { placesOf } from "./places";
import type { Event } from "./schemas";

/**
 * Events on a map: a marker per place, and in its popup the events there with
 * their date and a link. Nothing when no event has coordinates. The list next
 * to it says the same, for who cannot use a map.
 */
export function EventsMap({
  events,
  locale = EVENTS_LOCALE,
  prefix = "",
  height = 420,
  zoom = 9,
}: {
  events: Event[];
  locale?: string;
  prefix?: string;
  height?: number;
  /** For a single place; more places fit themselves. */
  zoom?: number;
}) {
  const places = placesOf(events);
  if (places.length === 0) return null;
  const t = messagesFor(messages, locale);
  return (
    <div role="region" aria-label={t.map}>
      <MapIsland
        height={height}
        zoom={zoom}
        labels={{ zoomIn: t.zoomIn, zoomOut: t.zoomOut }}
        markers={places.map((p) => ({
          lat: p.lat,
          lng: p.lng,
          label: p.events[0]!.location || undefined,
          links: p.events.map((e) => ({ label: e.title, href: eventHref(e.slug, prefix), detail: formatWhen(e.start, e.end, locale, e.timeZone) })),
        }))}
      />
    </div>
  );
}
