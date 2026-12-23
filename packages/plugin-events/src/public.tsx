import Link from "next/link";
import { ANONYMOUS, contentResource, messagesFor, permit, userSubject } from "@imprint/content-core";
import { Markdown, type PluginCall, type PublicRouteContext, type PublicRouteResult } from "@imprint/runtime-admin";
import { AttendButton } from "./attend-button";
import { EventList } from "./event-list";
import { getEvent, listEvents } from "./events";
import { EventsMap } from "./events-map";
import { EVENTS_PREFIX, eventHref, eventSummary, eventsHref, isPast } from "./href";
import { messages } from "./messages";
import type { Event } from "./schemas";
import { eventWhen } from "./when";
import { mediaSrc } from "@imprint/runtime-admin/media-ref";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="font-semibold">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

function EventView({ event, call, locale, prefix, action }: { event: Event; call?: PluginCall; locale: string; prefix: string; action?: React.ReactNode }) {
  const over = isPast(event);
  const t = messagesFor(messages, locale);
  return (
    <article className="max-w-3xl">
      <Link href={eventsHref(prefix)} className="text-sm text-muted hover:underline">
        ← {t.agenda}
      </Link>
      <p className="mt-4 text-xs text-muted">
        {t.event}
        {over && ` · ${t.over}`}
        {event.group && (
          <>
            {" · "}
            <Link href={`/groups/${event.group}`} className="hover:underline">
              community
            </Link>
          </>
        )}
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">{event.title}</h1>
      <dl className="mt-6 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 rounded-md border border-line bg-surface p-5 text-[15px]">
        <Row label={t.when}>
          <time dateTime={event.timeToCome ? event.start.slice(0, 10) : event.start}>{eventWhen(event, locale)}</time>
          {event.repeat && <span className="block text-muted">{event.repeat}</span>}
        </Row>
        {(event.location || event.address || event.online) && (
          <Row label={t.where}>
            {event.locationLink ? (
              <a href={event.locationLink} className="text-accent underline" target="_blank" rel="noopener noreferrer">
                {event.location || event.address || t.place}
              </a>
            ) : (
              event.location
            )}
            {event.address && event.address !== event.location && <span className="block text-muted">{event.address}</span>}
            {event.online && <span className="block text-muted">{t.alsoOnline}</span>}
          </Row>
        )}
        {event.organizer && <Row label={t.organizer}>{event.organizer}</Row>}
        {event.rsvp && !over && (
          <Row label={t.signUp}>
            {event.maxAttendees ? <span className="block text-muted">{t.maximum(event.maxAttendees)}</span> : null}
            <AttendButton
              slug={event.slug}
              call={call}
              organizer={event.organizer}
              locale={locale}
              loginHref={`/account/login?next=${encodeURIComponent(eventHref(event.slug, prefix))}`}
            />
          </Row>
        )}
        {(event.externalLink || event.ticketLink) && (
          <Row label={t.links}>
            {event.externalLink && (
              <a href={event.externalLink} className="text-accent underline" target="_blank" rel="noopener noreferrer">
                {t.moreInfo}
              </a>
            )}
            {event.externalLink && event.ticketLink && " · "}
            {event.ticketLink && (
              <a href={event.ticketLink} className="text-accent underline" target="_blank" rel="noopener noreferrer">
                {t.tickets}
              </a>
            )}
          </Row>
        )}
      </dl>
      {!over && action}
      {event.image && (
        // eslint-disable-next-line @next/next/no-img-element -- remote or library image, sized by CSS
        <img src={mediaSrc(event.image)} alt="" className="mt-6 max-h-96 w-full rounded-md object-cover" />
      )}
      <div className="markdown mt-6" data-annotation-field="body">
        <Markdown>{event.body || event.summary}</Markdown>
      </div>
      {/* Without an address the point only says which town. */}
      {event.coordinates && (
        <div className="mt-6">
          <EventsMap events={[event]} locale={locale} prefix={prefix} height={280} zoom={event.address ? 14 : 9} />
        </div>
      )}
      {event.tags.length > 0 && (
        <ul className="mt-8 flex flex-wrap gap-2" aria-label={t.tags}>
          {event.tags.map((tag) => (
            <li key={tag} className="rounded-full border border-line px-3 py-0.5 text-sm text-muted">
              {tag}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/**
 * `/events`: the agenda (upcoming by month, then the most recent past ones);
 * `/events/<slug>`: one event. A non-public event goes to /members, where
 * the PDP decides for the subject at hand. The fixed texts are in the
 * language the site passes (`locale`), else the site's own (`uiLocale`).
 */
export async function eventsPublicRoute({ imprint, slug, members, session, subject: given, call, locale: asked, pathPrefix: prefix = "", itemAction }: PublicRouteContext): Promise<PublicRouteResult | null> {
  if (slug[0] !== EVENTS_PREFIX || slug.length > 2) return null;
  const subject = given ?? (session ? userSubject(session.name, session.role) : ANONYMOUS);
  const locale = asked ?? imprint.uiLocale;
  const t = messagesFor(messages, locale);
  const store = members ? imprint.storeFor(subject) : imprint.store;
  if (slug.length === 1) {
    const [upcoming, past] = await Promise.all([listEvents(store, { when: "upcoming" }), listEvents(store, { when: "past" })]);
    return {
      render: (
        <section>
          <h1 className="mb-6 text-3xl font-semibold tracking-tight">{t.agenda}</h1>
          <div className="mb-8 empty:hidden">
            <EventsMap events={upcoming} locale={locale} prefix={prefix} />
          </div>
          <EventList events={upcoming} showSummary locale={locale} prefix={prefix} />
          {past.length > 0 && (
            <details className="mt-10">
              <summary className="cursor-pointer text-lg font-semibold">{t.earlier(past.length)}</summary>
              <div className="mt-4">
                <EventList events={past.slice(0, 60)} locale={locale} prefix={prefix} />
              </div>
            </details>
          )}
        </section>
      ),
      metadata: { title: t.agenda },
    };
  }
  const raw = imprint.writableStore ? await getEvent(imprint.writableStore, slug[1]!) : null;
  if (!raw) return null;
  if (raw.access !== "public") {
    if (!members) return { redirect: `/members/${slug.join("/")}` };
    if (!(await permit(imprint.pdp, subject, "read", contentResource("event", raw.slug, raw)))) return null;
  }
  return { render: <EventView event={raw} call={call} locale={locale} prefix={prefix} action={itemAction?.({ type: "event", slug: raw.slug })} />, metadata: { title: raw.title, description: eventSummary(raw, 160) }, item: { type: "event", slug: raw.slug } };
}
