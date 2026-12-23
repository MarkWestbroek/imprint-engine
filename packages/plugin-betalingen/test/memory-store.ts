import { fits, foldSales, type NewOrder, type Order, type OrderLine, type PaymentRow, type PaymentStore, type Ticket } from "../src/store";

/** The store in memory, for the rules without a database. Every method runs without awaiting, so nothing comes in between. */
export class MemoryPaymentStore implements PaymentStore {
  orders: Order[] = [];
  lines = new Map<number, OrderLine[]>();
  payments = new Map<number, PaymentRow>();
  tickets: Ticket[] = [];

  private count(kind: string, item: string, test: boolean, now: Date, except = 0) {
    const out: Record<string, number> = {};
    for (const o of this.orders) {
      if (o.id === except || o.kind !== kind || o.item !== item || o.test !== test) continue;
      if (o.status !== "paid" && !(o.status === "pending" && o.holdUntil > now)) continue;
      for (const l of this.lines.get(o.id)!) out[l.code] = (out[l.code] ?? 0) + l.quantity;
    }
    return out;
  }
  async taken(kind: string, item: string, test: boolean, now: Date) {
    return this.count(kind, item, test, now);
  }
  async reserve(order: NewOrder, lines: OrderLine[], limits: Parameters<typeof fits>[2]) {
    if (!fits(this.count(order.kind, order.item, order.test, order.createdAt), lines, limits)) return null;
    const row: Order = { ...order, id: this.orders.length + 1, status: "pending", paidAt: null, mailedAt: null, oversold: false };
    this.orders.push(row);
    this.lines.set(row.id, lines);
    return { ...row };
  }
  private copy(o: Order | undefined) {
    return o ? { ...o } : null;
  }
  async orderByToken(token: string) {
    return this.copy(this.orders.find((o) => o.token === token));
  }
  async orderByRef(ref: string) {
    return this.copy(this.orders.find((o) => o.ref === ref));
  }
  async linesOf(id: number) {
    return this.lines.get(id) ?? [];
  }
  async paymentOf(id: number) {
    return this.payments.get(id) ?? null;
  }
  async savePayment(row: PaymentRow) {
    this.payments.set(row.orderId, { checkoutUrl: this.payments.get(row.orderId)?.checkoutUrl, ...row });
  }
  async settle(id: number, status: "paid" | "canceled" | "expired" | "failed", now: Date, codes: () => string, limits: Parameters<typeof fits>[2] | null) {
    const o = this.orders.find((x) => x.id === id);
    if (!o) return null;
    if (o.status === "paid") return { ...o };
    if (status === "paid") {
      const lines = this.lines.get(id)!;
      const held = o.status === "pending" && o.holdUntil > now;
      o.oversold = !held && !!limits && !fits(this.count(o.kind, o.item, o.test, now, id), lines, limits);
      o.paidAt = now;
      lines.flatMap((l) => Array.from({ length: l.quantity }, () => l.name)).forEach((name, i) => this.tickets.push({ orderId: id, position: i + 1, code: codes(), name, issuedAt: now }));
    }
    o.status = status;
    return { ...o };
  }
  async ticketsOf(id: number) {
    return this.tickets.filter((t) => t.orderId === id);
  }
  async ticketByCode(code: string) {
    const ticket = this.tickets.find((t) => t.code === code);
    return ticket ? { ticket, order: this.copy(this.orders.find((o) => o.id === ticket.orderId))! } : null;
  }
  async claimMail(id: number, now: Date) {
    const o = this.orders.find((x) => x.id === id)!;
    if (o.mailedAt) return false;
    o.mailedAt = now;
    return true;
  }
  async releaseMail(id: number) {
    this.orders.find((x) => x.id === id)!.mailedAt = null;
  }
  async purgeUnpaid(before: Date) {
    const n = this.orders.length;
    this.orders = this.orders.filter((o) => o.status === "paid" || o.createdAt >= before);
    return n - this.orders.length;
  }
  async listOrders(test: boolean, limit: number) {
    return this.orders
      .filter((o) => o.test === test)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id)
      .slice(0, limit)
      .map((o) => ({ ...o, lines: this.lines.get(o.id)! }));
  }
  async sales(test: boolean) {
    const rows = new Map<string, { kind: string; item: string; title: string; code: string; name: string; sold: number; cents: number }>();
    for (const o of this.orders.filter((x) => x.status === "paid" && x.test === test)) {
      for (const l of this.lines.get(o.id)!) {
        const key = [o.kind, o.item, l.code].join("\u0000");
        const row = rows.get(key) ?? { kind: o.kind, item: o.item, title: o.title, code: l.code, name: l.name, sold: 0, cents: 0 };
        rows.set(key, { ...row, sold: row.sold + l.quantity, cents: row.cents + l.quantity * l.unitCents });
      }
    }
    return foldSales([...rows.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, r]) => r));
  }
}
