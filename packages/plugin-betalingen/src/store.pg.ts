import { and, asc, desc, eq, inArray, gt, isNull, lt, ne, or, sql } from "drizzle-orm";
import type { PgDb } from "@imprint/content-core/db-store.pg";
import { orderLines, orders, payments, tickets } from "./db-schema.pg";
import { fits, foldSales, type ItemSales, type OrderRow, type Limits, type NewOrder, type Order, type OrderLine, type OrderStatus, type PaymentRow, type PaymentStore, type Ticket } from "./store";

type Tx = Parameters<Parameters<PgDb["transaction"]>[0]>[0];
const asOrder = (r: typeof orders.$inferSelect | undefined): Order | null => (r ? (r as Order) : null);

/** The plugin's tables on Postgres, through the instance's own connection (`imprint.pluginDatabase`). */
export class PgPaymentStore implements PaymentStore {
  constructor(private readonly db: PgDb) {}

  /** One at a time per item, until the transaction ends: counting and writing are one step. */
  private async lock(tx: Tx, kind: string, item: string) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`betalingen:${kind}:${item}`}, 0))`);
  }

  private async count(db: PgDb | Tx, kind: string, item: string, test: boolean, now: Date, except = 0): Promise<Record<string, number>> {
    const rows = await db
      .select({ code: orderLines.code, n: sql<string>`sum(${orderLines.quantity})` })
      .from(orderLines)
      .innerJoin(orders, eq(orders.id, orderLines.orderId))
      .where(
        and(
          eq(orders.kind, kind),
          eq(orders.item, item),
          eq(orders.test, test),
          ne(orders.id, except),
          or(eq(orders.status, "paid"), and(eq(orders.status, "pending"), gt(orders.holdUntil, now)))
        )
      )
      .groupBy(orderLines.code);
    return Object.fromEntries(rows.map((r) => [r.code, Number(r.n)]));
  }

  taken(kind: string, item: string, test: boolean, now: Date) {
    return this.count(this.db, kind, item, test, now);
  }

  async reserve(order: NewOrder, lines: OrderLine[], limits: Limits): Promise<Order | null> {
    return this.db.transaction(async (tx) => {
      await this.lock(tx, order.kind, order.item);
      if (!fits(await this.count(tx, order.kind, order.item, order.test, order.createdAt), lines, limits)) return null;
      const [row] = await tx.insert(orders).values({ ...order, status: "pending" }).returning();
      await tx.insert(orderLines).values(lines.map((l) => ({ ...l, orderId: row!.id })));
      return asOrder(row);
    });
  }

  async orderByToken(token: string) {
    return asOrder((await this.db.select().from(orders).where(eq(orders.token, token)).limit(1))[0]);
  }

  async orderByRef(ref: string) {
    return asOrder((await this.db.select().from(orders).where(eq(orders.ref, ref)).limit(1))[0]);
  }

  async linesOf(orderId: number): Promise<OrderLine[]> {
    const { code, name, unitCents, quantity } = orderLines;
    return this.db.select({ code, name, unitCents, quantity }).from(orderLines).where(eq(orderLines.orderId, orderId)).orderBy(asc(orderLines.id));
  }

  async paymentOf(orderId: number): Promise<PaymentRow | null> {
    return ((await this.db.select().from(payments).where(eq(payments.orderId, orderId)).limit(1))[0] as PaymentRow | undefined) ?? null;
  }

  async savePayment(row: PaymentRow) {
    await this.db
      .insert(payments)
      .values(row)
      .onConflictDoUpdate({ target: payments.orderId, set: { status: row.status, updatedAt: row.updatedAt } });
  }

  async settle(orderId: number, status: Exclude<OrderStatus, "pending">, now: Date, codes: () => string, limits: Limits | null): Promise<Order | null> {
    return this.db.transaction(async (tx) => {
      const [found] = await tx.select({ kind: orders.kind, item: orders.item }).from(orders).where(eq(orders.id, orderId));
      if (!found) return null;
      await this.lock(tx, found.kind, found.item);
      const order = asOrder((await tx.select().from(orders).where(eq(orders.id, orderId)).for("update"))[0])!;
      if (order.status === "paid") return order;
      if (status !== "paid") return asOrder((await tx.update(orders).set({ status }).where(eq(orders.id, orderId)).returning())[0]);

      const lines = await tx.select().from(orderLines).where(eq(orderLines.orderId, orderId)).orderBy(asc(orderLines.id));
      const held = order.status === "pending" && order.holdUntil > now;
      const oversold = !held && !!limits && !fits(await this.count(tx, order.kind, order.item, order.test, now, order.id), lines, limits);
      const rows = lines.flatMap((l) => Array.from({ length: l.quantity }, () => l.name)).map((name, i) => ({ orderId, position: i + 1, code: codes(), name, issuedAt: now }));
      if (rows.length) await tx.insert(tickets).values(rows);
      return asOrder((await tx.update(orders).set({ status, paidAt: now, oversold }).where(eq(orders.id, orderId)).returning())[0]);
    });
  }

  async ticketsOf(orderId: number): Promise<Ticket[]> {
    return this.db.select().from(tickets).where(eq(tickets.orderId, orderId)).orderBy(asc(tickets.position));
  }

  async ticketByCode(code: string) {
    const [row] = await this.db.select().from(tickets).innerJoin(orders, eq(orders.id, tickets.orderId)).where(eq(tickets.code, code)).limit(1);
    return row ? { ticket: row.betalingen_tickets, order: asOrder(row.betalingen_orders)! } : null;
  }

  async claimMail(orderId: number, now: Date) {
    const won = await this.db.update(orders).set({ mailedAt: now }).where(and(eq(orders.id, orderId), isNull(orders.mailedAt))).returning({ id: orders.id });
    return won.length === 1;
  }

  async releaseMail(orderId: number) {
    await this.db.update(orders).set({ mailedAt: null }).where(eq(orders.id, orderId));
  }

  async purgeUnpaid(before: Date) {
    return (await this.db.delete(orders).where(and(ne(orders.status, "paid"), lt(orders.createdAt, before))).returning({ id: orders.id })).length;
  }

  async listOrders(test: boolean, limit: number): Promise<OrderRow[]> {
    const rows = await this.db.select().from(orders).where(eq(orders.test, test)).orderBy(desc(orders.createdAt), desc(orders.id)).limit(limit);
    if (rows.length === 0) return [];
    const { orderId, code, name, unitCents, quantity } = orderLines;
    const lines = await this.db
      .select({ orderId, code, name, unitCents, quantity })
      .from(orderLines)
      .where(inArray(orderId, rows.map((r) => r.id)))
      .orderBy(asc(orderLines.id));
    return rows.map((r) => ({ ...asOrder(r)!, lines: lines.filter((l) => l.orderId === r.id).map(({ orderId: _, ...line }) => line) }));
  }

  async sales(test: boolean): Promise<ItemSales[]> {
    const rows = await this.db
      .select({
        kind: orders.kind,
        item: orders.item,
        title: sql<string>`max(${orders.title})`,
        code: orderLines.code,
        name: sql<string>`max(${orderLines.name})`,
        sold: sql<string>`sum(${orderLines.quantity})`,
        cents: sql<string>`sum(${orderLines.quantity} * ${orderLines.unitCents})`,
      })
      .from(orderLines)
      .innerJoin(orders, eq(orders.id, orderLines.orderId))
      .where(and(eq(orders.status, "paid"), eq(orders.test, test)))
      .groupBy(orders.kind, orders.item, orderLines.code)
      .orderBy(orders.kind, orders.item, orderLines.code);
    return foldSales(rows.map((r) => ({ ...r, sold: Number(r.sold), cents: Number(r.cents) })));
  }
}
