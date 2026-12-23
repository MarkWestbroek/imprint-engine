import type { Offer } from "./offer";
import type { Payment, PaymentProvider } from "./provider";
import type { Limits, Order, OrderLine, OrderStatus, PaymentStore } from "./store";
import { isToken, newRef, newToken } from "./tokens";

/**
 * The rules of ordering and paying (design/betalingen.md), without Next, mail
 * or HTTP. Two of them carry the rest: prices come from the offer on the
 * server, never from the browser; and only what the payment service itself
 * says makes an order paid — the visitor coming back proves nothing.
 */

/** An unpaid order keeps its tickets this long: the slowest common method (Bancontact) stays open for an hour. */
export const HOLD_MINUTES = 65;
/** What was never paid is removed after this. */
export const UNPAID_DAYS = 7;
export const MAX_PER_TYPE = 10;
/** The order page asks again and again; the service is asked at most this often per order. */
const ASK_EVERY_MS = 2_000;

export type OrderInput = { kind: string; item: string; name: string; email: string; locale: string; quantities: Record<string, number> };
export type OrderError = "closed" | "name" | "email" | "nothing" | "sold-out" | "payment";
export type OrderResult = { ok: true; order: Order; checkoutUrl: string | null } | { ok: false; error: OrderError };
export type OfferView = { test: boolean; types: { code: string; name: string; priceCents: number; max: number }[] };

export type Urls = (order: Order) => { returnUrl: string; webhookUrl?: string };

const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;
const FINAL: Partial<Record<Payment["status"], Exclude<OrderStatus, "pending">>> = { paid: "paid", canceled: "canceled", expired: "expired", failed: "failed" };

export const limitsOf = (offer: Offer): Limits => ({ perCode: Object.fromEntries(offer.types.map((t) => [t.code, t.quantity])), max: offer.max });

export class PaymentService {
  constructor(
    private readonly store: PaymentStore,
    private readonly provider: PaymentProvider,
    /** The instance id: one Mollie account may serve more sites. */
    private readonly site: string,
    private readonly offerOf: (kind: string, item: string) => Promise<Offer | null>,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** What can be bought now; null when nothing is for sale. */
  async view(kind: string, item: string): Promise<OfferView | null> {
    const offer = await this.offerOf(kind, item);
    if (!offer || offer.closed || offer.types.length === 0) return null;
    const taken = await this.store.taken(kind, item, this.provider.test, this.now());
    const all = Object.values(taken).reduce((a, b) => a + b, 0);
    return {
      test: this.provider.test,
      types: offer.types.map((t) => ({
        code: t.code,
        name: t.name,
        priceCents: t.priceCents,
        max: Math.max(0, Math.min(MAX_PER_TYPE, (t.quantity ?? Infinity) - (taken[t.code] ?? 0), (offer.max ?? Infinity) - all)),
      })),
    };
  }

  async order(input: OrderInput, urls: Urls): Promise<OrderResult> {
    const offer = await this.offerOf(input.kind, input.item);
    if (!offer || offer.closed) return { ok: false, error: "closed" };
    const name = String(input.name ?? "").replace(/\s+/g, " ").trim();
    if (name.length < 2 || name.length > 120) return { ok: false, error: "name" };
    const email = String(input.email ?? "").trim();
    if (email.length > 254 || !EMAIL.test(email)) return { ok: false, error: "email" };

    const lines: OrderLine[] = [];
    for (const type of offer.types) {
      const quantity = Object.hasOwn(input.quantities ?? {}, type.code) ? Number(input.quantities[type.code]) : 0;
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_PER_TYPE) return { ok: false, error: "nothing" };
      if (quantity > 0) lines.push({ code: type.code, name: type.name, unitCents: type.priceCents, quantity });
    }
    if (lines.length === 0) return { ok: false, error: "nothing" };

    const now = this.now();
    await this.store.purgeUnpaid(new Date(now.getTime() - UNPAID_DAYS * 86_400_000));
    const order = await this.store.reserve(
      {
        ref: newRef(),
        token: newToken(),
        kind: input.kind,
        item: input.item,
        title: offer.title.slice(0, 300),
        locale: input.locale,
        buyerName: name,
        buyerEmail: email,
        totalCents: lines.reduce((sum, l) => sum + l.unitCents * l.quantity, 0),
        test: this.provider.test,
        createdAt: now,
        holdUntil: new Date(now.getTime() + HOLD_MINUTES * 60_000),
      },
      lines,
      limitsOf(offer)
    );
    if (!order) return { ok: false, error: "sold-out" };

    // Free tickets need no payment.
    if (order.totalCents === 0) return { ok: true, order: (await this.settle(order, "paid"))!, checkoutUrl: null };

    try {
      const made = await this.provider.create({
        amountCents: order.totalCents,
        description: `${order.ref} ${order.title}`,
        site: this.site,
        ref: order.ref,
        locale: order.locale,
        ...urls(order),
      });
      await this.store.savePayment({ orderId: order.id, provider: this.provider.name, providerId: made.id, checkoutUrl: made.checkoutUrl, status: "open", amountCents: order.totalCents, updatedAt: now });
      return { ok: true, order, checkoutUrl: made.checkoutUrl };
    } catch (err) {
      console.error(`betalingen: no payment for order ${order.ref}`, err);
      await this.settle(order, "failed"); // gives the tickets back
      return { ok: false, error: "payment" };
    }
  }

  /**
   * The payment service says something happened to payment `id`: ask it what.
   * Returns the order when it is one of ours; null for anything else.
   */
  async notified(id: string): Promise<Order | null> {
    const payment = await this.provider.get(id);
    if (!payment || payment.site !== this.site) return null;
    const order = await this.store.orderByRef(payment.ref);
    return order ? this.apply(order, payment) : null;
  }

  /** The order behind a secret link, brought up to date with the payment service while it is not decided. */
  async byToken(token: unknown): Promise<Order | null> {
    if (!isToken(token)) return null;
    const order = await this.store.orderByToken(token);
    if (!order || order.status !== "pending") return order;
    const known = await this.store.paymentOf(order.id);
    if (!known || known.provider !== this.provider.name || this.now().getTime() - known.updatedAt.getTime() < ASK_EVERY_MS) return order;
    try {
      const payment = await this.provider.get(known.providerId);
      return payment ? ((await this.apply(order, payment)) ?? order) : order;
    } catch (err) {
      console.error(`betalingen: cannot ask for the payment of order ${order.ref}`, err);
      return order;
    }
  }

  private async apply(order: Order, payment: Payment): Promise<Order | null> {
    const known = await this.store.paymentOf(order.id);
    const wrong =
      (known && known.providerId !== payment.id) ||
      payment.site !== this.site ||
      payment.ref !== order.ref ||
      payment.test !== order.test ||
      payment.currency !== "EUR" ||
      payment.amountCents !== order.totalCents;
    if (wrong) {
      console.error(`betalingen: payment ${payment.id} does not match order ${order.ref}; ignored`);
      return null;
    }
    await this.store.savePayment({ orderId: order.id, provider: this.provider.name, providerId: payment.id, status: payment.status, amountCents: payment.amountCents, updatedAt: this.now() });
    const outcome = FINAL[payment.status];
    return outcome ? this.settle(order, outcome) : order;
  }

  /** The page to pay on, while the tickets are held. */
  async checkoutOf(order: Order): Promise<string | null> {
    if (order.status !== "pending" || order.holdUntil <= this.now()) return null;
    return (await this.store.paymentOf(order.id))?.checkoutUrl ?? null;
  }

  private async settle(order: Order, status: Exclude<OrderStatus, "pending">): Promise<Order | null> {
    const offer = status === "paid" ? await this.offerOf(order.kind, order.item) : null;
    const settled = await this.store.settle(order.id, status, this.now(), newToken, offer ? limitsOf(offer) : null);
    if (settled?.oversold) console.error(`betalingen: order ${settled.ref} was paid after its hold lapsed and is over the maximum of ${settled.kind} ${settled.item}`);
    return settled;
  }
}
