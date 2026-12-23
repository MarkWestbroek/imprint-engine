import type { PaymentStatus } from "./provider";

/** The rows of the plugin and what the service needs from their store. */
export type OrderStatus = "pending" | "paid" | "canceled" | "expired" | "failed";

export type Order = {
  id: number;
  ref: string;
  token: string;
  status: OrderStatus;
  kind: string;
  item: string;
  title: string;
  locale: string;
  buyerName: string;
  buyerEmail: string;
  totalCents: number;
  test: boolean;
  createdAt: Date;
  holdUntil: Date;
  paidAt: Date | null;
  mailedAt: Date | null;
  oversold: boolean;
};
export type NewOrder = Omit<Order, "id" | "status" | "paidAt" | "mailedAt" | "oversold">;
export type OrderLine = { code: string; name: string; unitCents: number; quantity: number };
/** `checkoutUrl`: the page to pay on, for a buyer who left it; kept from the first save. */
export type PaymentRow = { orderId: number; provider: string; providerId: string; checkoutUrl?: string | null; status: PaymentStatus; amountCents: number; updatedAt: Date };
export type Ticket = { orderId: number; position: number; code: string; name: string; issuedAt: Date };

/** An order with what is in it, for the seller's overview. */
export type OrderRow = Order & { lines: OrderLine[] };
/** What was paid for one item: per kind of ticket how many, and the money together. */
export type ItemSales = { kind: string; item: string; title: string; cents: number; types: { code: string; name: string; sold: number }[] };

/** The most that may be sold: per code, and over all together. */
export type Limits = { perCode: Record<string, number | undefined>; max?: number };

export interface PaymentStore {
  /** Sold or held now, per code. */
  taken(kind: string, item: string, test: boolean, now: Date): Promise<Record<string, number>>;
  /** Write the order if it fits within the limits; null when it does not. Two at once can never both get the last place. */
  reserve(order: NewOrder, lines: OrderLine[], limits: Limits): Promise<Order | null>;
  orderByToken(token: string): Promise<Order | null>;
  orderByRef(ref: string): Promise<Order | null>;
  linesOf(orderId: number): Promise<OrderLine[]>;
  paymentOf(orderId: number): Promise<PaymentRow | null>;
  savePayment(row: PaymentRow): Promise<void>;
  /**
   * Give an order its outcome, once: a paid order stays paid and gets its
   * tickets (`codes`: one per ticket) exactly one time, however often this is
   * called. `oversold` is judged against `limits` when it was no longer held.
   */
  settle(orderId: number, status: Exclude<OrderStatus, "pending">, now: Date, codes: () => string, limits: Limits | null): Promise<Order | null>;
  ticketsOf(orderId: number): Promise<Ticket[]>;
  ticketByCode(code: string): Promise<{ ticket: Ticket; order: Order } | null>;
  /** True for the one caller that may send the mail. */
  claimMail(orderId: number, now: Date): Promise<boolean>;
  releaseMail(orderId: number): Promise<void>;
  /** Remove what was never paid and was made before `before`. */
  purgeUnpaid(before: Date): Promise<number>;
  /** The newest orders, real or test, whatever their status. */
  listOrders(test: boolean, limit: number): Promise<OrderRow[]>;
  /** What was paid, per item. */
  sales(test: boolean): Promise<ItemSales[]>;
}

/** Does `lines` still fit next to what is taken? */
export function fits(taken: Record<string, number>, lines: OrderLine[], limits: Limits): boolean {
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
  const wanted: Record<string, number> = {};
  for (const l of lines) wanted[l.code] = (wanted[l.code] ?? 0) + l.quantity;
  if (limits.max !== undefined && sum(taken) + sum(wanted) > limits.max) return false;
  return Object.entries(wanted).every(([code, n]) => {
    const most = limits.perCode[code];
    return most === undefined || (taken[code] ?? 0) + n <= most;
  });
}

/** Rows per item and code (ordered by item) folded into one entry per item. */
export function foldSales(rows: { kind: string; item: string; title: string; code: string; name: string; sold: number; cents: number }[]): ItemSales[] {
  const out: ItemSales[] = [];
  for (const r of rows) {
    let entry = out.find((s) => s.kind === r.kind && s.item === r.item);
    if (!entry) out.push((entry = { kind: r.kind, item: r.item, title: r.title, cents: 0, types: [] }));
    entry.cents += r.cents;
    entry.types.push({ code: r.code, name: r.name, sold: r.sold });
  }
  return out;
}
