import { and, asc, eq, lte } from "drizzle-orm";
import type { PgDb } from "@imprint/content-core/db-store.pg";
import type { BookingPagePatch, BookingPageRow, BookingRequestRow, BookingStore, NewBookingPage, NewBookingRequest } from "./booking-store";
import { prikkerBookingPages, prikkerBookingRequests } from "./db-schema.pg";

const page = (r: typeof prikkerBookingPages.$inferSelect | undefined): BookingPageRow | null => (r ? ({ ...r } as BookingPageRow) : null);

/** Appointment pages on Postgres (db-schema.pg.ts), through the instance's own connection. */
export class PgBookingStore implements BookingStore {
  constructor(private readonly db: PgDb) {}

  async insertPage(row: NewBookingPage) {
    const [{ id }] = await this.db.insert(prikkerBookingPages).values(row).returning({ id: prikkerBookingPages.id });
    return id;
  }

  async pageByPublicHash(hash: string) {
    return page((await this.db.select().from(prikkerBookingPages).where(eq(prikkerBookingPages.publicHash, hash)).limit(1))[0]);
  }

  async pageByAdminHash(hash: string) {
    return page((await this.db.select().from(prikkerBookingPages).where(eq(prikkerBookingPages.adminHash, hash)).limit(1))[0]);
  }

  async updatePage(id: number, patch: BookingPagePatch) {
    if (Object.keys(patch).length) await this.db.update(prikkerBookingPages).set(patch).where(eq(prikkerBookingPages.id, id));
  }

  async deletePage(id: number) {
    await this.db.delete(prikkerBookingPages).where(eq(prikkerBookingPages.id, id));
  }

  async requestsOf(pageId: number): Promise<BookingRequestRow[]> {
    return this.db.select().from(prikkerBookingRequests).where(eq(prikkerBookingRequests.pageId, pageId)).orderBy(asc(prikkerBookingRequests.startsAt));
  }

  async insertRequest(row: NewBookingRequest) {
    const made = await this.db.insert(prikkerBookingRequests).values(row).onConflictDoNothing().returning({ id: prikkerBookingRequests.id });
    return made[0]?.id ?? null;
  }

  async deleteRequest(pageId: number, id: number) {
    await this.db.delete(prikkerBookingRequests).where(and(eq(prikkerBookingRequests.pageId, pageId), eq(prikkerBookingRequests.id, id)));
  }

  async deleteExpired(now: Date, requestsBefore: Date) {
    const gone = await this.db.delete(prikkerBookingPages).where(lte(prikkerBookingPages.deleteAfter, now)).returning({ id: prikkerBookingPages.id });
    await this.db.delete(prikkerBookingRequests).where(lte(prikkerBookingRequests.endsAt, requestsBefore));
    return gone.length;
  }
}
