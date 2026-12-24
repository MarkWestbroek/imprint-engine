import type { ImprintInstance } from "@imprint/extension-api";
import type { AdminContext } from "@imprint/runtime-admin";
import { busyFromIcs } from "./busy";
import { BookingService, type BookInput, type BookingCreateInput, type BookingManageView, type BookingPageView, type BusyReader } from "./booking-service";
import { MemoryBookingStore, type BookingStore } from "./booking-store";
import { PgBookingStore } from "./booking-store.pg";
import { fetchCalendar } from "./fetch-calendar";
import { bookingManagePath, bookingPath } from "./href";
import { inviteIcs } from "./invite";
import { bookingAskedMail, bookingCreatedMail, bookingRequestMail } from "./mail";
import { PRIKKER } from "./storage";
import { formatMomentLine, zoneLabel } from "./time";
import { hashToken } from "./tokens";
import type { ActionResult, CreateResult, Visitor } from "./actions";

/**
 * The actions of appointment pages (plan §8.4, phase 4 step 3), through the
 * site's plugin dispatcher. Around the rules of booking-service.ts: reading
 * the owner's calendar (fetch-calendar.ts, briefly remembered), the mails
 * (the request goes out as a calendar invitation) and rate limits.
 */

const stores = new WeakMap<ImprintInstance, BookingStore>();
const dev = globalThis as { __prikkerDevBookings?: MemoryBookingStore };

export function bookingStoreOf(imprint: ImprintInstance): BookingStore | null {
  const known = stores.get(imprint);
  if (known) return known;
  const handle = imprint.pluginDatabase(PRIKKER);
  let store: BookingStore | null = null;
  if (handle?.dialect === "postgres") store = new PgBookingStore(handle.db);
  else if (!handle && imprint.dialect === "file" && process.env.NODE_ENV !== "production") store = dev.__prikkerDevBookings ??= new MemoryBookingStore();
  if (store) stores.set(imprint, store);
  return store;
}

const NO_STORE: ActionResult = { ok: false, error: "Afspraakpagina's werken op deze site niet: er is geen database voor (Postgres)." };

const CACHE_MS = 5 * 60_000;
const DAY_MS = 86_400_000;
type Cached = { at: number; from: number; to: number; busy: { start: number; end: number }[] };
const calendars = new Map<string, Cached>();

/**
 * The busy times behind a calendar address, without subjects. Remembered for
 * five minutes (by a hash of the address, never the address itself), so a
 * visitor choosing a place doesn't make the owner's calendar host answer
 * every click. Something "onder voorbehoud" counts as busy.
 */
export const readCalendarBusy: BusyReader = async (calendarUrl, from, to, zone) => {
  const key = `${hashToken(calendarUrl)}:${zone}`;
  const now = Date.now();
  const hit = calendars.get(key);
  if (hit && now - hit.at < CACHE_MS && from >= hit.from && to <= hit.to) return hit.busy;
  const ics = await fetchCalendar(calendarUrl);
  let busy: Cached["busy"];
  try {
    busy = busyFromIcs(ics, from - DAY_MS, to + DAY_MS, zone).map((b) => ({ start: b.start, end: b.end }));
  } catch {
    throw Object.assign(new Error("not a calendar"), { userMessage: "Op dit adres staat geen agenda die we kunnen lezen (iCalendar)." });
  }
  if (calendars.size > 500) for (const [k, v] of calendars) if (now - v.at >= CACHE_MS) calendars.delete(k);
  if (calendars.size <= 500) calendars.set(key, { at: now, from: from - DAY_MS, to: to + DAY_MS, busy });
  return busy;
};

type Deps = {
  limited: (ip: string | undefined, purpose: string, max: number) => boolean;
  clientIp: () => Promise<string | undefined>;
  site: (admin: AdminContext) => Promise<{ name: string; baseUrl: string }>;
  visitorOf: (admin: AdminContext) => Promise<Visitor>;
};

export function bookingActions(prefix: string, deps: Deps) {
  const service = (admin: AdminContext) => {
    const store = bookingStoreOf(admin.imprint);
    return store ? new BookingService(store, readCalendarBusy) : null;
  };

  async function bookingCreate(admin: AdminContext, input: BookingCreateInput, honeypot?: string): Promise<CreateResult> {
    const svc = service(admin);
    if (!svc) return NO_STORE;
    if (honeypot) return { ok: true, pending: true };
    if (deps.limited(await deps.clientIp(), "booking-create", 6)) return { ok: false, error: "Te veel afspraakpagina's achter elkaar; probeer het over tien minuten nog eens." };
    const mailer = admin.imprint.mail;
    // A page without mail can never deliver a request: say so before anything is stored.
    if (!mailer && process.env.NODE_ENV === "production") return { ok: false, error: "Mail is op deze site nog niet ingesteld; een afspraakpagina kan zijn verzoeken dan niet versturen." };
    const who = await deps.visitorOf(admin);
    const verifiedUser = who.verified ? who.name! : undefined;
    const made = await svc.create(verifiedUser ? { ...input, ownerEmail: who.email! } : input, { verifiedUser });
    if (!made.ok) return made;
    const { name, baseUrl } = await deps.site(admin);
    const manageUrl = baseUrl + bookingManagePath(prefix, made.adminToken);
    const bookUrl = baseUrl + bookingPath(prefix, made.publicToken);
    const shown = made.pending ? {} : { adminToken: made.adminToken, publicToken: made.publicToken };
    if (!mailer) {
      console.info(`[prikker] no mailer configured; appointment page management link: ${manageUrl}`);
      return made.pending ? { ok: true, pending: true, devManageUrl: manageUrl } : { ok: true, ...shown, mailed: false };
    }
    const owner = verifiedUser ? who.email! : String(input.ownerEmail).trim();
    try {
      await mailer.send({ to: owner, ...bookingCreatedMail({ site: name, title: String(input.title).trim(), ownerName: String(input.ownerName).trim(), manageUrl, bookUrl, pending: made.pending }) });
    } catch (err) {
      console.error("[prikker] mail failed", err);
      if (made.pending) {
        await svc.remove(made.adminToken);
        return { ok: false, error: "De bevestigingsmail kon niet worden verstuurd. Probeer het later nog eens." };
      }
      return { ok: true, ...shown, mailed: false };
    }
    return { ok: true, pending: made.pending, ...shown, mailed: true };
  }

  async function bookingView(admin: AdminContext, publicToken: string): Promise<ActionResult & { page?: BookingPageView }> {
    const svc = service(admin);
    if (!svc) return NO_STORE;
    if (deps.limited(await deps.clientIp(), "booking-view", 60)) return { ok: false, error: "Te vaak achter elkaar geladen; probeer het over tien minuten nog eens." };
    return svc.view(publicToken);
  }

  /** The request goes to the owner as an invitation; only then is it told to the visitor as sent. */
  async function bookingBook(admin: AdminContext, publicToken: string, input: BookInput, honeypot?: string): Promise<ActionResult & { startsAt?: string; endsAt?: string }> {
    const svc = service(admin);
    if (!svc) return NO_STORE;
    if (honeypot) return { ok: true };
    if (deps.limited(await deps.clientIp(), "booking-book", 5)) return { ok: false, error: "Te veel verzoeken achter elkaar; probeer het over tien minuten nog eens." };
    const r = await svc.book(publicToken, input);
    if (!r.ok) return r;
    const b = r.booked;
    const done = { ok: true, startsAt: b.startsAt.toISOString(), endsAt: b.endsAt.toISOString() };
    const { name: siteName, baseUrl } = await deps.site(admin);
    const moment = { startsAt: done.startsAt, endsAt: done.endsAt, day: null };
    const when = `${formatMomentLine(moment, b.page.timeZone)} (${zoneLabel(b.page.timeZone, b.startsAt)})`;
    const mailer = admin.imprint.mail;
    if (!mailer) {
      console.info(`[prikker] no mailer configured; appointment request from ${b.name} for ${when} is held but not sent`);
      return done;
    }
    const host = (() => {
      try {
        return new URL(baseUrl).hostname;
      } catch {
        return "localhost";
      }
    })();
    const description = [b.note, `Aangevraagd via ${siteName} (${b.page.title}).`].filter(Boolean).join("\n\n");
    try {
      await mailer.send({
        to: b.page.ownerEmail,
        replyTo: b.email,
        ...bookingRequestMail({ site: siteName, title: b.page.title, ownerName: b.page.ownerName, name: b.name, email: b.email, when, subject: b.subject, note: b.note }),
        icalEvent: {
          method: "REQUEST",
          content: inviteIcs({
            uid: `afspraak-${b.requestId}-${b.startsAt.getTime()}@${host}`,
            start: b.startsAt.getTime(),
            end: b.endsAt.getTime(),
            stamp: Date.now(),
            summary: b.subject || `${b.page.title}: ${b.name}`,
            description,
            location: b.page.location,
            organizer: { name: b.name, email: b.email },
            attendee: { name: b.page.ownerName, email: b.page.ownerEmail },
          }),
        },
      });
    } catch (err) {
      console.error("[prikker] mail failed", err);
      await svc.undo(publicToken, b.requestId);
      return { ok: false, error: "Het verzoek kon niet worden verstuurd. Probeer het later nog eens." };
    }
    await mailer
      .send({ to: b.email, ...bookingAskedMail({ site: siteName, title: b.page.title, ownerName: b.page.ownerName, name: b.name, when }) })
      .catch((err) => console.error("[prikker] mail failed", err));
    return done;
  }

  async function bookingManage(admin: AdminContext, adminToken: string): Promise<ActionResult & { page?: BookingManageView }> {
    return service(admin)?.manage(adminToken) ?? NO_STORE;
  }

  async function bookingRelease(admin: AdminContext, adminToken: string, requestId: number): Promise<ActionResult> {
    return service(admin)?.release(adminToken, requestId) ?? NO_STORE;
  }

  async function bookingExtend(admin: AdminContext, adminToken: string): Promise<ActionResult> {
    return service(admin)?.extend(adminToken) ?? NO_STORE;
  }

  async function bookingRemove(admin: AdminContext, adminToken: string): Promise<ActionResult> {
    return service(admin)?.remove(adminToken) ?? NO_STORE;
  }

  return { bookingCreate, bookingView, bookingBook, bookingManage, bookingRelease, bookingExtend, bookingRemove };
}
