import { desc, eq, lt } from "drizzle-orm";
import type { PgDb } from "@imprint/content-core/db-store.pg";
import { offers } from "./db-schema.pg";
import type { NewOffer, Offer, OfferPatch, OfferStore } from "./store";

/** The plugin's table on Postgres, through the instance's own connection (`imprint.pluginDatabase`). */
export class PgOfferStore implements OfferStore {
  constructor(private readonly db: PgDb) {}

  async add(offer: NewOffer): Promise<Offer> {
    const [row] = await this.db.insert(offers).values(offer).returning();
    return row as Offer;
  }

  async list(limit: number): Promise<Offer[]> {
    return (await this.db.select().from(offers).orderBy(desc(offers.createdAt), desc(offers.id)).limit(limit)) as Offer[];
  }

  async get(id: number): Promise<Offer | null> {
    const [row] = await this.db.select().from(offers).where(eq(offers.id, id)).limit(1);
    return (row as Offer | undefined) ?? null;
  }

  async update(id: number, patch: OfferPatch): Promise<Offer | null> {
    const [row] = await this.db.update(offers).set(patch).where(eq(offers.id, id)).returning();
    return (row as Offer | undefined) ?? null;
  }

  async remove(id: number): Promise<boolean> {
    return (await this.db.delete(offers).where(eq(offers.id, id)).returning({ id: offers.id })).length > 0;
  }

  async purge(before: Date): Promise<number> {
    return (await this.db.delete(offers).where(lt(offers.createdAt, before)).returning({ id: offers.id })).length;
  }
}
