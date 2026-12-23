import { text, bigint, bigserial, boolean, index, integer, pgTable, timestamp, unique, varchar } from "drizzle-orm/pg-core";

/**
 * Orders, their lines, payments and tickets (design/betalingen.md). Not
 * content: personal data that must be removable. Amounts are whole cents;
 * name and price are copied into the line when ordering, so a later change of
 * the event does not change what somebody bought.
 *
 * `token` (order) and `code` (ticket) are kept readable, unlike the prikker's
 * secrets: the mail goes out after the payment, when the buyer is not there
 * to hand the token over, and must be sendable again.
 */
const ts = (name: string) => timestamp(name, { withTimezone: true, precision: 3, mode: "date" });
const orderId = () =>
  bigint("order_id", { mode: "number" })
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" });

export const orders = pgTable(
  "betalingen_orders",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    /** The number the buyer and the seller talk about; not a secret. */
    ref: varchar("ref", { length: 12 }).notNull().unique(),
    /** Opens the order page; a secret. */
    token: varchar("token", { length: 22 }).notNull().unique(),
    /** pending · paid · canceled · expired · failed */
    status: varchar("status", { length: 16 }).notNull(),
    /** What it is for: the source ("event") and the item in it (its slug). */
    kind: varchar("kind", { length: 32 }).notNull(),
    item: varchar("item", { length: 200 }).notNull(),
    title: varchar("title", { length: 300 }).notNull(),
    locale: varchar("locale", { length: 5 }).notNull(),
    buyerName: varchar("buyer_name", { length: 120 }).notNull(),
    buyerEmail: varchar("buyer_email", { length: 254 }).notNull(),
    totalCents: integer("total_cents").notNull(),
    /** Made with a test key: no money, and not counted among the real ones. */
    test: boolean("test").notNull(),
    createdAt: ts("created_at").notNull(),
    /** An unpaid order keeps its tickets until here. */
    holdUntil: ts("hold_until").notNull(),
    paidAt: ts("paid_at"),
    mailedAt: ts("mailed_at"),
    /** Paid after its hold had lapsed and the last places were gone: the seller has to look at it. */
    oversold: boolean("oversold").notNull().default(false),
  },
  (t) => [index("idx_betalingen_orders_item").on(t.kind, t.item, t.status), index("idx_betalingen_orders_created").on(t.createdAt)]
);

export const orderLines = pgTable(
  "betalingen_lines",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    orderId: orderId(),
    code: varchar("code", { length: 40 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    unitCents: integer("unit_cents").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [index("idx_betalingen_lines_order").on(t.orderId)]
);

export const payments = pgTable(
  "betalingen_payments",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    orderId: orderId().unique(),
    provider: varchar("provider", { length: 16 }).notNull(),
    providerId: varchar("provider_id", { length: 64 }).notNull(),
    checkoutUrl: text("checkout_url"),
    status: varchar("status", { length: 16 }).notNull(),
    amountCents: integer("amount_cents").notNull(),
    updatedAt: ts("updated_at").notNull(),
  },
  (t) => [unique("uq_betalingen_payments_provider").on(t.provider, t.providerId)]
);

export const tickets = pgTable(
  "betalingen_tickets",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    orderId: orderId(),
    position: integer("position").notNull(),
    /** What the QR code says; a secret. */
    code: varchar("code", { length: 22 }).notNull().unique(),
    name: varchar("name", { length: 120 }).notNull(),
    issuedAt: ts("issued_at").notNull(),
  },
  // The database itself refuses to deliver an order twice.
  (t) => [unique("uq_betalingen_tickets_position").on(t.orderId, t.position)]
);
