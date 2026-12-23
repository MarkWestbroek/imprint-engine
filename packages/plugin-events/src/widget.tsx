import Link from "next/link";
import { z } from "zod";
import { messagesFor } from "@imprint/content-core/messages";
import type { WidgetContext } from "@imprint/runtime-admin";
import { EventList } from "./event-list";
import { EventsMap } from "./events-map";
import { listEvents } from "./events";
import { eventsHref } from "./href";
import { placesOf } from "./places";
import { EVENTS_LOCALE, messages } from "./messages";

/**
 * The agenda as a block on a page: the next events of the site, one group
 * or one tag. Reads through the visitor's store, so a members-only event
 * never reaches a prerendered page. "Upcoming" is judged at render time, so
 * a prerendered page shows what was upcoming at its last build (revalidated
 * on saves; a daily rebuild keeps it fresh — backlog).
 */
export const EventsConfig = z.object({
  title: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(5),
  group: z.string().default(""),
  tag: z.string().default(""),
  /** Show what is over instead of what is coming. */
  past: z.boolean().default(false),
  showMore: z.boolean().default(true),
  /** What the block says when there are no events, instead of the standard line. */
  emptyText: z.string().optional(),
});
export type EventsConfig = z.infer<typeof EventsConfig>;

export async function EventsWidget({ config, ctx }: { config: EventsConfig; ctx: WidgetContext }) {
  const events = await listEvents(ctx.store, {
    group: config.group || undefined,
    tag: config.tag || undefined,
    when: config.past ? "past" : "upcoming",
  });
  const locale = ctx.locale ?? EVENTS_LOCALE;
  return (
    <section>
      {config.title && <h2 className="mb-2 text-2xl font-semibold tracking-tight">{config.title}</h2>}
      {events.length === 0 && config.emptyText ? (
        <p className="text-muted">{config.emptyText}</p>
      ) : (
        <EventList events={events.slice(0, config.limit)} byMonth={false} locale={locale} prefix={ctx.pathPrefix} />
      )}
      {config.showMore && (
        <p className="mt-3 text-sm">
          <Link href={eventsHref(ctx.pathPrefix)} className="font-semibold text-accent hover:underline">
            {messagesFor(messages, locale).wholeAgenda} →
          </Link>
        </p>
      )}
    </section>
  );
}

/**
 * The agenda on a map: a marker per place, filled from the events
 * themselves. An event is on it once it has coordinates.
 */
export const EventsMapConfig = z.object({
  title: z.string().optional(),
  group: z.string().default(""),
  tag: z.string().default(""),
  /** Also what is over (a tour's whole route). */
  past: z.boolean().default(false),
  height: z.number().int().min(120).max(1200).default(420),
});
export type EventsMapConfig = z.infer<typeof EventsMapConfig>;

export async function EventsMapWidget({ config, ctx }: { config: EventsMapConfig; ctx: WidgetContext }) {
  const events = await listEvents(ctx.store, {
    group: config.group || undefined,
    tag: config.tag || undefined,
    when: config.past ? undefined : "upcoming",
  });
  // No event with coordinates: no map, and then no heading above an empty space either.
  if (placesOf(events).length === 0) return null;
  return (
    <section>
      {config.title && <h2 className="mb-2 text-2xl font-semibold tracking-tight">{config.title}</h2>}
      <EventsMap events={events} locale={ctx.locale} prefix={ctx.pathPrefix} height={config.height} />
    </section>
  );
}
