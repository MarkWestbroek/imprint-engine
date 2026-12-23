import Link from "next/link";
import { messagesFor } from "@imprint/content-core/messages";
import { eventHref, eventSummary, formatDay, formatMonth, formatTime } from "./href";
import { EVENTS_LOCALE, messages } from "./messages";
import type { Event } from "./schemas";

/** Events as an agenda: grouped by month, with day, time and place. Server-rendered. */
export function EventList({
  events,
  byMonth = true,
  showSummary = false,
  locale = EVENTS_LOCALE,
  prefix = "",
}: {
  events: Event[];
  byMonth?: boolean;
  showSummary?: boolean;
  locale?: string;
  /** Before the addresses ("/nl"), on a site with more languages. */
  prefix?: string;
}) {
  const t = messagesFor(messages, locale);
  if (events.length === 0) return <p className="text-muted">{t.none}</p>;
  const groups = new Map<string, Event[]>();
  for (const e of events) {
    const key = byMonth ? formatMonth(e.start, locale, e.timeZone) : "";
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return (
    <div className="space-y-6">
      {[...groups].map(([month, list]) => (
        <section key={month || "all"}>
          {month && <h3 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">{month}</h3>}
          <ul className="divide-y divide-line">
            {list.map((e) => (
              <li key={e.slug} className="flex gap-4 py-3">
                <time dateTime={e.timeToCome ? e.start.slice(0, 10) : e.start} className="w-28 shrink-0 text-sm text-muted">
                  {formatDay(e.start, locale, e.timeZone, false)}
                  <br />
                  {e.timeToCome ? t.timeToCome : formatTime(e.start, locale, e.timeZone)}
                  {!e.timeToCome && e.end && `–${formatTime(e.end, locale, e.timeZone)}`}
                </time>
                <div className="min-w-0">
                  <Link href={eventHref(e.slug, prefix)} className="font-semibold text-accent hover:underline">
                    {e.title}
                  </Link>
                  {(e.location || e.online) && (
                    <p className="text-sm text-muted">
                      {e.location}
                      {e.online && (e.location ? ` · ${t.andOnline}` : t.online)}
                    </p>
                  )}
                  {showSummary && eventSummary(e) && <p className="mt-1 text-[15px] leading-relaxed">{eventSummary(e)}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
