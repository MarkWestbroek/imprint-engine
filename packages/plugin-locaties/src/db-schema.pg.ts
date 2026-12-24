import { bigserial, doublePrecision, index, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

/**
 * Offers of a place for a meeting (design/locatie-aanmeldingen.md). Not
 * content: a name and an email address of a visitor, so a row can be deleted
 * for good and is deleted by itself a year after it came in. No history.
 */
export const offers = pgTable(
  "locaties_offers",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3, mode: "date" }).notNull(),
    /** The language the form was filled in, for the answer. */
    locale: varchar("locale", { length: 5 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    place: varchar("place", { length: 200 }).notNull(),
    address: varchar("address", { length: 300 }).notNull(),
    country: varchar("country", { length: 80 }).notNull(),
    /** The point on the map; absent when only an address was given. */
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    /** Calendar days (YYYY-MM-DD), empty = not said. */
    availableFrom: varchar("available_from", { length: 10 }).notNull(),
    availableTo: varchar("available_to", { length: 10 }).notNull(),
    capacity: integer("capacity"),
    costs: varchar("costs", { length: 500 }).notNull(),
    remarks: text("remarks").notNull(),
  },
  (t) => [index("locaties_offers_created").on(t.createdAt)]
);
