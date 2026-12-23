import { headers } from "next/headers";
import QRCode from "qrcode";
import type { ImprintInstance } from "@imprint/extension-api";
import type { AdminContext } from "@imprint/runtime-admin";
import { orderPath, ticketPath, WEBHOOK_PATH } from "./href";
import { ticketsMail } from "./mail";
import type { OfferSource } from "./offer";
import type { PaymentProvider } from "./provider";
import { PaymentService, type OfferView, type OrderError, type OrderInput } from "./service";
import { PAYMENTS } from "./storage";
import type { ItemSales, Order, OrderRow, OrderStatus, PaymentStore } from "./store";
import { PgPaymentStore } from "./store.pg";
import { isToken } from "./tokens";

/**
 * The plugin's actions, through the site's dispatcher: nobody needs an
 * account. Around the rules of service.ts this adds the addresses, the mail
 * and a limit per IP address.
 */
export type PlaceResult = { ok: true; url: string } | { ok: false; error: OrderError | "busy" | "failed" };
export type TicketView = { name: string; url: string; qr: string };
export type OrderView = {
  ref: string;
  status: OrderStatus;
  test: boolean;
  title: string;
  href: string | null;
  when: string;
  place: string;
  /** Where to pay, while that can still be done. */
  checkoutUrl: string | null;
  /** Set when the mail went out. */
  mailedTo: string | null;
  tickets: TicketView[];
};
export type SingleTicketView = { ref: string; test: boolean; title: string; when: string; place: string; name: string; buyer: string; qr: string };

/** The seller's overview (admin-screen.tsx). */
export type Overview = {
  /** off = no key, nothing for sale. */
  mode: "off" | "test" | "live";
  /** Whether the site can mail tickets at all. */
  mails: boolean;
  defaultLocale: string;
  sales: ItemSales[];
  orders: OrderRow[];
  limit: number;
};
const OVERVIEW_LIMIT = 500;

export type PaymentsOptions = {
  /** Null = nothing is for sale (no key). */
  provider: PaymentProvider | null;
  sources: OfferSource[];
  /** Where the site is reached, when that is not the `baseUrl` of its settings (a test copy). */
  baseUrl?: string;
};

const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();
async function limited(purpose: string, max: number): Promise<boolean> {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0]!.trim();
  if (!ip) return false;
  const now = Date.now();
  const key = `${purpose}:${ip}`;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  return recent.length > max;
}

const stores = new WeakMap<ImprintInstance, PaymentStore>();
function storeOf(imprint: ImprintInstance): PaymentStore | null {
  const known = stores.get(imprint);
  if (known) return known;
  const handle = imprint.pluginDatabase(PAYMENTS);
  if (handle?.dialect !== "postgres") return null;
  const store = new PgPaymentStore(handle.db);
  stores.set(imprint, store);
  return store;
}

/** An address the payment service can call: https, and not this computer. */
export function reachable(baseUrl: string): boolean {
  const url = new URL(baseUrl);
  return url.protocol === "https:" && !/^(localhost|127\.|\[::1\]|10\.|192\.168\.)/.test(url.hostname);
}

export function paymentActions(opts: PaymentsOptions) {
  const offerOf = async (imprint: ImprintInstance, kind: string, item: string) =>
    (await opts.sources.find((s) => s.kind === kind)?.offer(imprint, String(item))) ?? null;

  function serviceOf({ imprint }: AdminContext): { service: PaymentService; store: PaymentStore } | null {
    const store = storeOf(imprint);
    if (!store || !opts.provider) return null;
    // Real tickets must reach the buyer: without mail, no sale. A test may go without.
    if (!opts.provider.test && !imprint.mail) {
      console.error("betalingen: a live key but no mail (SMTP): nothing is for sale");
      return null;
    }
    return { store, service: new PaymentService(store, opts.provider, imprint.id, (kind, item) => offerOf(imprint, kind, item)) };
  }

  const prefixOf = (imprint: ImprintInstance, locale: string) => (locale === imprint.defaultLocale ? "" : `/${locale}`);

  async function baseOf(imprint: ImprintInstance): Promise<{ name: string; base: string }> {
    const site = await imprint.store.getSiteConfig();
    return { name: site.name, base: (opts.baseUrl || site.baseUrl).replace(/\/+$/, "") };
  }

  /** Mail the tickets of a paid order, once. Throws when the mail did not go out; the next call tries again. */
  async function deliver(imprint: ImprintInstance, store: PaymentStore, order: Order): Promise<void> {
    if (order.status !== "paid" || order.mailedAt || !imprint.mail) return;
    if (!(await store.claimMail(order.id, new Date()))) return;
    try {
      const { name, base } = await baseOf(imprint);
      const prefix = prefixOf(imprint, order.locale);
      const offer = await offerOf(imprint, order.kind, order.item);
      const tickets = await store.ticketsOf(order.id);
      await imprint.mail.send(
        ticketsMail({
          site: name,
          order,
          lines: await store.linesOf(order.id),
          when: offer?.when(order.locale) ?? "",
          place: offer?.place ?? "",
          orderUrl: base + orderPath(order.token, prefix),
          qr: await Promise.all(tickets.map((t) => QRCode.toBuffer(base + ticketPath(t.code, prefix), { width: 480, margin: 2 }))),
        })
      );
    } catch (err) {
      await store.releaseMail(order.id);
      throw err;
    }
  }

  const tryDeliver = (imprint: ImprintInstance, store: PaymentStore, order: Order) =>
    deliver(imprint, store, order).catch((err) => console.error(`betalingen: mail for order ${order.ref} failed`, err));

  return {
    /** What is for sale for this item now; null = show nothing. */
    async offer(admin: AdminContext, kind: string, item: string): Promise<OfferView | null> {
      return (await serviceOf(admin)?.service.view(String(kind), String(item))) ?? null;
    },

    async order(admin: AdminContext, input: OrderInput, honeypot?: string): Promise<PlaceResult> {
      const own = serviceOf(admin);
      if (!own || honeypot || !input || typeof input !== "object") return { ok: false, error: "failed" };
      if (await limited("order", 10)) return { ok: false, error: "busy" };
      const { imprint } = admin;
      const locale = imprint.locales.includes(input.locale) ? input.locale : imprint.defaultLocale;
      const { base } = await baseOf(imprint);
      const pageOf = (order: Order) => base + orderPath(order.token, prefixOf(imprint, locale));
      const made = await own.service.order({ ...input, kind: String(input.kind), item: String(input.item), locale }, (order) => ({
        returnUrl: pageOf(order),
        webhookUrl: reachable(base) ? base + WEBHOOK_PATH : undefined,
      }));
      if (!made.ok) return made;
      await tryDeliver(imprint, own.store, made.order);
      return { ok: true, url: made.checkoutUrl ?? pageOf(made.order) };
    },

    /** The order page asks this while it waits. */
    async status(admin: AdminContext, token: string): Promise<OrderView | null> {
      const own = serviceOf(admin);
      if (!own || (await limited("status", 600))) return null;
      const { imprint } = admin;
      const order = await own.service.byToken(token);
      if (!order) return null;
      await tryDeliver(imprint, own.store, order);
      const offer = await offerOf(imprint, order.kind, order.item);
      const { base } = await baseOf(imprint);
      const prefix = prefixOf(imprint, order.locale);
      const mailed = order.status === "paid" && !!(await own.store.orderByToken(order.token))?.mailedAt;
      return {
        ref: order.ref,
        status: order.status,
        test: order.test,
        title: order.title,
        href: offer ? prefix + offer.href : null,
        when: offer?.when(order.locale) ?? "",
        place: offer?.place ?? "",
        checkoutUrl: await own.service.checkoutOf(order),
        mailedTo: mailed ? order.buyerEmail : null,
        tickets: await Promise.all(
          (await own.store.ticketsOf(order.id)).map(async (t) => {
            const url = base + ticketPath(t.code, prefix);
            return { name: t.name, url, qr: await QRCode.toDataURL(url, { width: 480, margin: 2 }) };
          })
        ),
      };
    },

    /** One ticket, as its QR code opens it. */
    async ticket(admin: AdminContext, code: string): Promise<SingleTicketView | null> {
      const own = serviceOf(admin);
      if (!own || !isToken(code) || (await limited("ticket", 200))) return null;
      const hit = await own.store.ticketByCode(code);
      if (!hit || hit.order.status !== "paid") return null;
      const { order, ticket } = hit;
      const offer = await offerOf(admin.imprint, order.kind, order.item);
      const { base } = await baseOf(admin.imprint);
      const url = base + ticketPath(ticket.code, prefixOf(admin.imprint, order.locale));
      return {
        ref: order.ref,
        test: order.test,
        title: order.title,
        when: offer?.when(order.locale) ?? "",
        place: offer?.place ?? "",
        name: ticket.name,
        buyer: order.buyerName,
        qr: await QRCode.toDataURL(url, { width: 480, margin: 2 }),
      };
    },

    /** For the admin screen: names and addresses, so for editors only. Also without a key: what was sold stays visible. */
    async overview(admin: AdminContext, test: boolean): Promise<Overview | null> {
      const store = storeOf(admin.imprint);
      if (!store || !(await admin.auth.editingSession())) return null;
      return {
        mode: opts.provider ? (opts.provider.test ? "test" : "live") : "off",
        mails: !!admin.imprint.mail,
        defaultLocale: admin.imprint.defaultLocale,
        sales: await store.sales(test === true),
        orders: await store.listOrders(test === true, OVERVIEW_LIMIT),
        limit: OVERVIEW_LIMIT,
      };
    },

    /**
     * Behind the site's webhook route. Anybody may call it: all it does is ask
     * the payment service about an id. Throws when that or the mail failed, so
     * the service reports again.
     */
    async webhook(admin: AdminContext, id: string): Promise<void> {
      const own = serviceOf(admin);
      if (!own || typeof id !== "string") return;
      const order = await own.service.notified(id);
      if (order) await deliver(admin.imprint, own.store, order);
    },
  };
}
