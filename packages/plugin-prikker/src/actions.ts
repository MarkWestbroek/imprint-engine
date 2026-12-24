import { headers } from "next/headers";
import type { ImprintInstance } from "@imprint/extension-api";
import type { AdminContext } from "@imprint/runtime-admin";
import { bookingActions } from "./booking-actions";
import { busyFromIcs, exportRange, readWindow, type Busy } from "./busy";
import { CalendarFetchError, fetchCalendar } from "./fetch-calendar";
import { managePath, participatePath } from "./href";
import { createdMail, respondedMail } from "./mail";
import { PrikkerService, validTimeZone, type CreateInput, type EditInput, type ManageView, type PollView, type RespondInput } from "./service";
import type { PrikkerStore } from "./store";
import { MemoryPrikkerStore } from "./store.memory";
import { PgPrikkerStore } from "./store.pg";
import { PRIKKER } from "./storage";
import { W } from "./words";

/**
 * The prikker's actions, through the site's plugin dispatcher. Nobody needs
 * an account to answer; the secrets come from the browser (read from the
 * link's `#`) as arguments, never from a URL. Around the rules of
 * service.ts this adds the session, the mails and a per-IP rate limit.
 */

export type ActionResult = { ok: boolean; error?: string };
export type CreateResult = ActionResult & {
  /** Waits for the organiser to open the mailed management link. */
  pending?: boolean;
  /** Only for an open poll (verified account): the links, to show at once. */
  adminToken?: string;
  publicToken?: string;
  mailed?: boolean;
  /** Without a mailer, outside production: the management link, shown instead of mailed. */
  devManageUrl?: string;
};
export type Visitor = { signedIn: boolean; name: string | null; email: string | null; verified: boolean };

const stores = new WeakMap<ImprintInstance, PrikkerStore>();
let devStore: MemoryPrikkerStore | null = null;

/** The plugin's own tables (`imprint.pluginDatabase`), or — without a database, outside production — memory, to try it. */
export function prikkerStoreOf(imprint: ImprintInstance): PrikkerStore | null {
  const known = stores.get(imprint);
  if (known) return known;
  const handle = imprint.pluginDatabase(PRIKKER);
  let store: PrikkerStore | null = null;
  if (handle?.dialect === "postgres") store = new PgPrikkerStore(handle.db);
  else if (!handle && imprint.dialect === "file" && process.env.NODE_ENV !== "production") store = devStore ??= new MemoryPrikkerStore();
  if (store) stores.set(imprint, store);
  return store;
}

const NO_STORE: ActionResult = { ok: false, error: "De prikker werkt op deze site niet: er is geen database voor (Postgres)." };

const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();
function limited(ip: string | undefined, purpose: string, max: number, now = Date.now()): boolean {
  if (!ip) return false;
  const key = `${purpose}:${ip}`;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  return recent.length > max;
}

async function clientIp(): Promise<string | undefined> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || undefined;
}

async function site(admin: AdminContext): Promise<{ name: string; baseUrl: string }> {
  const s = await admin.imprint.store.getSiteConfig();
  return { name: s.name, baseUrl: s.baseUrl.replace(/\/+$/, "") };
}

async function visitorOf(admin: AdminContext): Promise<Visitor> {
  const session = await admin.auth.getSession();
  if (!session) return { signedIn: false, name: null, email: null, verified: false };
  const user = await admin.imprint.users?.get(session.name);
  return { signedIn: true, name: session.name, email: user?.email ?? null, verified: !!user?.email && !!user.emailVerified };
}

export function prikkerActions(prefix: string) {
  const service = (admin: AdminContext) => {
    const store = prikkerStoreOf(admin.imprint);
    return store ? new PrikkerService(store) : null;
  };

  /** Who is looking: a signed-in member gets name and address filled in, and a verified one skips the confirmation mail. */
  async function visitor(admin: AdminContext): Promise<Visitor> {
    return visitorOf(admin);
  }

  async function create(admin: AdminContext, input: CreateInput, honeypot?: string): Promise<CreateResult> {
    const svc = service(admin);
    if (!svc) return NO_STORE;
    if (honeypot) return { ok: true, pending: true }; // a bot filled the hidden field: pretend it worked
    if (limited(await clientIp(), "prikker-create", 10)) return { ok: false, error: `Te veel ${W.nouns} achter elkaar; probeer het over tien minuten nog eens.` };
    const who = await visitorOf(admin);
    const verifiedUser = who.verified ? who.name! : undefined;
    const made = await svc.create(verifiedUser ? { ...input, organizerEmail: who.email! } : input, { verifiedUser });
    if (!made.ok) return made;
    const { name, baseUrl } = await site(admin);
    const manageUrl = baseUrl + managePath(prefix, made.adminToken);
    const participateUrl = baseUrl + participatePath(prefix, made.publicToken);
    const shown = made.pending ? {} : { adminToken: made.adminToken, publicToken: made.publicToken };
    const mailer = admin.imprint.mail;
    if (!mailer) {
      if (!made.pending) return { ok: true, ...shown, mailed: false };
      if (process.env.NODE_ENV === "production") {
        await svc.remove(made.adminToken);
        return { ok: false, error: `Mail is op deze site nog niet ingesteld. Log in met een bevestigd account om toch ${W.a} te maken.` };
      }
      console.info(`[prikker] no mailer configured; management link: ${manageUrl}`);
      return { ok: true, pending: true, devManageUrl: manageUrl };
    }
    const organizer = verifiedUser ? who.email! : String(input.organizerEmail).trim();
    try {
      await mailer.send({ to: organizer, ...createdMail({ site: name, title: String(input.title).trim(), organizerName: String(input.organizerName).trim(), manageUrl, participateUrl, pending: made.pending }) });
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

  async function view(admin: AdminContext, publicToken: string, editToken?: string): Promise<(ActionResult & { poll?: PollView })> {
    const svc = service(admin);
    if (!svc) return NO_STORE;
    return svc.view(publicToken, editToken);
  }

  async function respond(admin: AdminContext, publicToken: string, input: RespondInput, editToken?: string): Promise<ActionResult & { editToken?: string }> {
    const svc = service(admin);
    if (!svc) return NO_STORE;
    if (limited(await clientIp(), "prikker-respond", 30)) return { ok: false, error: "Te veel antwoorden achter elkaar; probeer het over tien minuten nog eens." };
    const session = await admin.auth.getSession();
    const r = await svc.respond(publicToken, input, editToken, session?.name);
    if (!r.ok) return r;
    const email = String(input.email ?? "").trim();
    const mailer = admin.imprint.mail;
    if (r.isNew && email && mailer) {
      const [{ name, baseUrl }, v] = await Promise.all([site(admin), svc.view(publicToken)]);
      const title = v.ok ? v.poll.title : `${W.noun}`;
      await mailer
        .send({ to: email, ...respondedMail({ site: name, title, name: String(input.name).trim(), editUrl: baseUrl + participatePath(prefix, publicToken, r.editToken) }) })
        .catch((err) => console.error("[prikker] mail failed", err));
    }
    return { ok: true, editToken: r.editToken };
  }

  /**
   * "Vul in vanuit mijn agenda" with a published address (level B): fetch it
   * once, read only the busy times around this poll's moments, and send
   * those back without subjects. The address and the calendar are not
   * stored and not logged; the participant's browser makes the suggestions.
   */
  async function calendarFromUrl(
    admin: AdminContext,
    publicToken: string,
    url: string,
    zone?: string
  ): Promise<ActionResult & { busy?: Busy[]; covered?: [number, number] | null }> {
    const svc = service(admin);
    if (!svc) return NO_STORE;
    if (limited(await clientIp(), "prikker-calendar", 20)) return { ok: false, error: "Te vaak een agenda opgehaald; probeer het over tien minuten nog eens." };
    const m = await svc.momentsFor(publicToken);
    if (!m.ok) return m;
    const z = typeof zone === "string" && validTimeZone(zone) ? zone : m.timeZone;
    let ics: string;
    try {
      ics = await fetchCalendar(url);
    } catch (err) {
      return { ok: false, error: err instanceof CalendarFetchError ? err.userMessage : "De agenda kon niet worden opgehaald." };
    }
    try {
      const [from, to] = readWindow(m.moments, m.durationMinutes, z);
      const busy = busyFromIcs(ics, from, to, z).map((b) => ({ ...b, summary: "" }));
      return { ok: true, busy, covered: exportRange(ics) };
    } catch {
      return { ok: false, error: "Op dit adres staat geen agenda die we kunnen lezen (iCalendar)." };
    }
  }

  async function withdraw(admin: AdminContext, publicToken: string, editToken: string): Promise<ActionResult> {
    return service(admin)?.withdraw(publicToken, editToken) ?? NO_STORE;
  }

  async function manage(admin: AdminContext, adminToken: string): Promise<ActionResult & { poll?: ManageView }> {
    const svc = service(admin);
    if (!svc) return NO_STORE;
    const r = await svc.manage(adminToken);
    return r.ok ? { ok: true, poll: r.poll } : r;
  }

  async function choose(admin: AdminContext, adminToken: string, optionId: number | null): Promise<ActionResult> {
    return service(admin)?.choose(adminToken, optionId === null ? null : Number(optionId)) ?? NO_STORE;
  }

  async function edit(admin: AdminContext, adminToken: string, input: EditInput): Promise<ActionResult & { added?: number }> {
    return service(admin)?.edit(adminToken, input) ?? NO_STORE;
  }

  async function setOpen(admin: AdminContext, adminToken: string, open: boolean): Promise<ActionResult> {
    return service(admin)?.setOpen(adminToken, !!open) ?? NO_STORE;
  }

  async function remove(admin: AdminContext, adminToken: string): Promise<ActionResult> {
    return service(admin)?.remove(adminToken) ?? NO_STORE;
  }

  return { visitor, create, view, respond, calendarFromUrl, withdraw, manage, choose, edit, setOpen, remove, ...bookingActions(prefix, { limited, clientIp, site, visitorOf }) };
}
