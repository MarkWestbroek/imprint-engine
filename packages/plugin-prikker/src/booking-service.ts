import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type { BookingPageRow, BookingRequestRow, BookingStore } from "./booking-store";
import { INVITE_EMAIL_RE } from "./invite";
import { BOOKING_DAYS, PENDING_DAYS } from "./retention";
import { publicTokenFor, validTimeZone, type Result } from "./service";
import { freeSlots, parseRules, slotWindow, type BookingRules, type Span } from "./slots";
import { hashToken, isToken, newToken } from "./tokens";

/**
 * Appointment pages (plan §8.4, phase 4 step 3), over any `BookingStore`.
 * React-free and Next-free: actions.ts adds the mails and the rate limits.
 *
 * The owner gives a published calendar address (busy/free is enough), the
 * hours appointments may fall in and how long one takes. A visitor with the
 * page's link sees only the free places and asks for one; the owner gets the
 * request as a calendar invitation by mail and accepts it there. The site
 * never writes into the calendar.
 *
 * A request holds its place from the moment it is made — the published
 * calendar lags behind, often by hours — until it is over or the owner
 * releases it.
 */

export { BOOKING_DAYS };
/** Requests are removed this long after their end. */
export const REQUEST_KEEP_DAYS = 1;
/** Per page per 24 hours: the owner's mailbox is not a target. */
export const MAX_REQUESTS_PER_DAY = 12;
const DAY_MS = 86_400_000;

export type BookingCreateInput = {
  title: string;
  description?: string;
  location?: string;
  ownerName: string;
  ownerEmail: string;
  /** The published address of the owner's calendar (https or webcal). */
  calendarUrl: string;
  rules: Partial<Record<keyof BookingRules, unknown>>;
};

export type BookInput = { start: string; name: string; email: string; subject?: string; note?: string };

export type BookingPageView = {
  title: string;
  description: string;
  location: string;
  ownerName: string;
  durationMinutes: number;
  timeZone: string;
  /** ISO starts of the free places, earliest first. */
  slots: string[];
};

export type BookingRequestView = { id: number; startsAt: string; endsAt: string; name: string; email: string; subject: string; note: string; createdAt: string };

export type BookingManageView = Omit<BookingPageView, "slots"> & {
  publicToken: string;
  ownerEmail: string;
  rules: BookingRules;
  requests: BookingRequestView[];
  /** How many places are free right now; null when the calendar couldn't be read. */
  freeCount: number | null;
  calendarError: string | null;
  confirmedNow: boolean;
  deleteAfter: string;
};

/** What the mails need after a request was stored. */
export type Booked = {
  requestId: number;
  startsAt: Date;
  endsAt: Date;
  name: string;
  email: string;
  subject: string;
  note: string;
  page: { title: string; location: string; ownerName: string; ownerEmail: string; timeZone: string };
};

/** Reads the busy times of a calendar address within [from, to); throws an Error whose `userMessage` may be shown. */
export type BusyReader = (calendarUrl: string, from: number, to: number, zone: string) => Promise<Span[]>;

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const readError = (err: unknown, fallback: string) => (typeof (err as { userMessage?: unknown })?.userMessage === "string" ? (err as { userMessage: string }).userMessage : fallback);

const keyOf = (publicToken: string) => createHash("sha256").update(`prikker-booking-key:${publicToken}`).digest();

/** The calendar address, readable only with the page's public link. */
export function sealAddress(address: string, publicToken: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyOf(publicToken), iv);
  const body = Buffer.concat([cipher.update(address, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function openAddress(sealed: string, publicToken: string): string | null {
  try {
    const raw = Buffer.from(sealed, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", keyOf(publicToken), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

const rulesOf = (p: BookingPageRow): BookingRules => ({
  durationMinutes: p.durationMinutes,
  days: [...p.days].map(Number),
  from: p.dayFrom,
  until: p.dayUntil,
  bufferMinutes: p.bufferMinutes,
  noticeHours: p.noticeHours,
  horizonDays: p.horizonDays,
  timeZone: p.timeZone,
});

const requestView = (r: BookingRequestRow): BookingRequestView => ({
  id: r.id,
  startsAt: r.startsAt.toISOString(),
  endsAt: r.endsAt.toISOString(),
  name: r.name,
  email: r.email,
  subject: r.subject,
  note: r.note,
  createdAt: r.createdAt.toISOString(),
});

export class BookingService {
  constructor(
    private readonly store: BookingStore,
    private readonly readBusy: BusyReader,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** A verified account makes an open page; anyone else a pending one, until the mailed management link is opened. */
  async create(input: BookingCreateInput, maker: { verifiedUser?: string } = {}): Promise<Result<{ adminToken: string; publicToken: string; pending: boolean }>> {
    const now = this.now();
    const title = text(input?.title, 160);
    if (title.length < 2) return fail("Geef een titel van minstens twee tekens.");
    const description = String(input.description ?? "").trim();
    if (description.length > 2000) return fail("De toelichting is te lang (hooguit 2.000 tekens).");
    const ownerName = text(input.ownerName, 80);
    if (!ownerName) return fail("Vul je naam in.");
    const ownerEmail = text(input.ownerEmail, 254).toLowerCase();
    if (!INVITE_EMAIL_RE.test(ownerEmail)) return fail("Vul een geldig e-mailadres in; daar komen de beheerlink en de afspraakverzoeken naartoe.");
    const parsed = parseRules(input.rules);
    if ("error" in parsed) return fail(parsed.error);
    if (!validTimeZone(parsed.rules.timeZone)) return fail("Onbekende tijdzone.");
    const calendarUrl = text(input.calendarUrl, 2000);
    if (!calendarUrl) return fail("Plak het adres van je agenda.");
    // Read it once now: a wrong address is said at once, not to the first visitor.
    const [from, to] = slotWindow(parsed.rules, now.getTime());
    try {
      await this.readBusy(calendarUrl, from, to, parsed.rules.timeZone);
    } catch (err) {
      return fail(readError(err, "Op dit adres staat geen agenda die we kunnen lezen."));
    }

    const adminToken = newToken();
    const publicToken = publicTokenFor(adminToken);
    const pending = !maker.verifiedUser;
    await this.purge();
    await this.store.insertPage({
      publicHash: hashToken(publicToken),
      adminHash: hashToken(adminToken),
      status: pending ? "pending" : "open",
      title,
      description,
      location: text(input.location, 200),
      ownerName,
      ownerEmail,
      calendarCipher: sealAddress(calendarUrl, publicToken),
      durationMinutes: parsed.rules.durationMinutes,
      days: parsed.rules.days.join(""),
      dayFrom: parsed.rules.from,
      dayUntil: parsed.rules.until,
      bufferMinutes: parsed.rules.bufferMinutes,
      noticeHours: parsed.rules.noticeHours,
      horizonDays: parsed.rules.horizonDays,
      timeZone: parsed.rules.timeZone,
      createdAt: now,
      confirmedAt: pending ? null : now,
      updatedAt: now,
      deleteAfter: new Date(now.getTime() + (pending ? PENDING_DAYS : BOOKING_DAYS) * DAY_MS),
    });
    return { ok: true, adminToken, publicToken, pending };
  }

  private async byPublic(token: unknown): Promise<BookingPageRow | null> {
    if (!isToken(token)) return null;
    const page = await this.store.pageByPublicHash(hashToken(token));
    return page && page.status === "open" && page.deleteAfter.getTime() > this.now().getTime() ? page : null;
  }

  private async byAdmin(token: unknown): Promise<BookingPageRow | null> {
    if (!isToken(token)) return null;
    const page = await this.store.pageByAdminHash(hashToken(token));
    return page && page.deleteAfter.getTime() > this.now().getTime() ? page : null;
  }

  /** The free places right now: the calendar and the requests already made. Throws what `readBusy` throws. */
  private async slotsOf(page: BookingPageRow, publicToken: string, requests: BookingRequestRow[]): Promise<number[]> {
    const address = openAddress(page.calendarCipher, publicToken);
    if (!address) throw new Error("calendar address unreadable");
    const rules = rulesOf(page);
    const now = this.now().getTime();
    const [from, to] = slotWindow(rules, now);
    const margin = rules.bufferMinutes * 60_000 + rules.durationMinutes * 60_000;
    const calendar = await this.readBusy(address, from - margin, to + margin, rules.timeZone);
    const held = requests.map((r) => ({ start: r.startsAt.getTime(), end: r.endsAt.getTime() }));
    return freeSlots(rules, [...calendar, ...held], now);
  }

  /** What a visitor sees: the page and its free places, nothing of the calendar itself. */
  async view(publicToken: unknown): Promise<Result<{ page: BookingPageView }>> {
    const page = await this.byPublic(publicToken);
    if (!page) return fail("Deze link klopt niet, of de afspraakpagina bestaat niet meer.");
    let slots: number[];
    try {
      slots = await this.slotsOf(page, publicToken as string, await this.store.requestsOf(page.id));
    } catch {
      return fail(`De agenda van ${page.ownerName} is nu niet te lezen. Probeer het later nog eens.`);
    }
    return {
      ok: true,
      page: {
        title: page.title,
        description: page.description,
        location: page.location,
        ownerName: page.ownerName,
        durationMinutes: page.durationMinutes,
        timeZone: page.timeZone,
        slots: slots.map((s) => new Date(s).toISOString()),
      },
    };
  }

  /** Ask for a place. It is checked again against the calendar and the other requests, then held. */
  async book(publicToken: unknown, input: BookInput): Promise<Result<{ booked: Booked }>> {
    const page = await this.byPublic(publicToken);
    if (!page) return fail("Deze link klopt niet, of de afspraakpagina bestaat niet meer.");
    const name = text(input?.name, 80);
    if (!name) return fail("Vul je naam in.");
    const email = text(input.email, 254).toLowerCase();
    if (!INVITE_EMAIL_RE.test(email)) return fail("Vul een geldig e-mailadres in; daar komt het antwoord op je verzoek naartoe.");
    const start = typeof input.start === "string" && input.start.length <= 40 ? Date.parse(input.start) : NaN;
    if (Number.isNaN(start)) return fail("Kies een moment.");
    const now = this.now();
    const requests = await this.store.requestsOf(page.id);
    if (requests.filter((r) => now.getTime() - r.createdAt.getTime() < DAY_MS).length >= MAX_REQUESTS_PER_DAY) {
      return fail("Er zijn vandaag al veel verzoeken gedaan via deze pagina. Probeer het morgen nog eens.");
    }
    let slots: number[];
    try {
      slots = await this.slotsOf(page, publicToken as string, requests);
    } catch {
      return fail(`De agenda van ${page.ownerName} is nu niet te lezen. Probeer het later nog eens.`);
    }
    const taken = "Dit moment is net bezet geraakt. Kies een ander moment.";
    if (!slots.includes(start)) return fail(taken);
    const startsAt = new Date(start);
    const endsAt = new Date(start + page.durationMinutes * 60_000);
    const subject = text(input.subject, 160);
    const note = text(input.note, 1000);
    const requestId = await this.store.insertRequest({ pageId: page.id, startsAt, endsAt, name, email, subject, note, createdAt: now });
    if (requestId === null) return fail(taken);
    return {
      ok: true,
      booked: { requestId, startsAt, endsAt, name, email, subject, note, page: { title: page.title, location: page.location, ownerName: page.ownerName, ownerEmail: page.ownerEmail, timeZone: page.timeZone } },
    };
  }

  /** Take a request back that could not be mailed: the owner never heard of it, so the place is free again. */
  async undo(publicToken: unknown, requestId: number): Promise<void> {
    const page = await this.byPublic(publicToken);
    if (page) await this.store.deleteRequest(page.id, requestId);
  }

  /** The owner's page. The first opening of the mailed link confirms a pending page. */
  async manage(adminToken: unknown): Promise<Result<{ page: BookingManageView }>> {
    let page = await this.byAdmin(adminToken);
    if (!page) return fail("Deze beheerlink klopt niet, of de afspraakpagina bestaat niet meer.");
    const now = this.now();
    let confirmedNow = false;
    if (page.status === "pending") {
      const patch = { status: "open" as const, confirmedAt: now, updatedAt: now, deleteAfter: new Date(now.getTime() + BOOKING_DAYS * DAY_MS) };
      await this.store.updatePage(page.id, patch);
      page = { ...page, ...patch };
      confirmedNow = true;
    }
    const publicToken = publicTokenFor(adminToken as string);
    const requests = (await this.store.requestsOf(page.id)).filter((r) => r.endsAt.getTime() > now.getTime());
    let freeCount: number | null = null;
    let calendarError: string | null = null;
    try {
      freeCount = (await this.slotsOf(page, publicToken, requests)).length;
    } catch (err) {
      calendarError = readError(err, "Je agenda is nu niet te lezen op het adres dat je opgaf.");
    }
    return {
      ok: true,
      page: {
        title: page.title,
        description: page.description,
        location: page.location,
        ownerName: page.ownerName,
        ownerEmail: page.ownerEmail,
        durationMinutes: page.durationMinutes,
        timeZone: page.timeZone,
        publicToken,
        rules: rulesOf(page),
        requests: requests.map(requestView),
        freeCount,
        calendarError,
        confirmedNow,
        deleteAfter: page.deleteAfter.toISOString(),
      },
    };
  }

  /** Give a requested place back (the owner declined, or it was a mistake). */
  async release(adminToken: unknown, requestId: unknown): Promise<Result> {
    const page = await this.byAdmin(adminToken);
    if (!page || page.status === "pending") return fail("Deze beheerlink klopt niet.");
    await this.store.deleteRequest(page.id, Number(requestId));
    return { ok: true };
  }

  /** Another `BOOKING_DAYS` from now. */
  async extend(adminToken: unknown): Promise<Result> {
    const page = await this.byAdmin(adminToken);
    if (!page || page.status === "pending") return fail("Deze beheerlink klopt niet.");
    const now = this.now();
    await this.store.updatePage(page.id, { updatedAt: now, deleteAfter: new Date(now.getTime() + BOOKING_DAYS * DAY_MS) });
    return { ok: true };
  }

  /** Remove the page for good, now, with its requests. */
  async remove(adminToken: unknown): Promise<Result> {
    const page = await this.byAdmin(adminToken);
    if (!page) return fail("Deze beheerlink klopt niet, of de afspraakpagina is al verwijderd.");
    await this.store.deletePage(page.id);
    return { ok: true };
  }

  /** The retention period: pages past their date, and requests that are over. */
  async purge(): Promise<number> {
    const now = this.now();
    return this.store.deleteExpired(now, new Date(now.getTime() - REQUEST_KEEP_DAYS * DAY_MS));
  }
}
