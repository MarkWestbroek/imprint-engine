/**
 * The rows of appointment pages and the operations on them — nothing more
 * (like store.ts for polls). What is allowed lives in booking-service.ts.
 */
export const BOOKING_STATUSES = ["pending", "open"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type BookingPageRow = {
  id: number;
  publicHash: string;
  adminHash: string;
  status: BookingStatus;
  title: string;
  description: string;
  location: string;
  ownerName: string;
  ownerEmail: string;
  calendarCipher: string;
  durationMinutes: number;
  days: string;
  dayFrom: string;
  dayUntil: string;
  bufferMinutes: number;
  noticeHours: number;
  horizonDays: number;
  timeZone: string;
  createdAt: Date;
  confirmedAt: Date | null;
  updatedAt: Date;
  deleteAfter: Date;
};

export type BookingRequestRow = {
  id: number;
  pageId: number;
  startsAt: Date;
  endsAt: Date;
  name: string;
  email: string;
  subject: string;
  note: string;
  createdAt: Date;
};

export type NewBookingPage = Omit<BookingPageRow, "id">;
export type NewBookingRequest = Omit<BookingRequestRow, "id">;
export type BookingPagePatch = Partial<Pick<BookingPageRow, "status" | "confirmedAt" | "updatedAt" | "deleteAfter">>;

export interface BookingStore {
  insertPage(page: NewBookingPage): Promise<number>;
  pageByPublicHash(hash: string): Promise<BookingPageRow | null>;
  pageByAdminHash(hash: string): Promise<BookingPageRow | null>;
  updatePage(id: number, patch: BookingPagePatch): Promise<void>;
  /** For good, with its requests. */
  deletePage(id: number): Promise<void>;
  /** Earliest first. */
  requestsOf(pageId: number): Promise<BookingRequestRow[]>;
  /** null when that start was taken in the meantime. */
  insertRequest(request: NewBookingRequest): Promise<number | null>;
  deleteRequest(pageId: number, id: number): Promise<void>;
  /** Remove pages past their `deleteAfter` and requests that ended before `requestsBefore`; returns the number of pages. */
  deleteExpired(now: Date, requestsBefore: Date): Promise<number>;
}

/** In memory: tests, and a site without a database to try the plugin. */
export class MemoryBookingStore implements BookingStore {
  private pages: BookingPageRow[] = [];
  private requests: BookingRequestRow[] = [];
  private nextId = 1;

  async insertPage(page: NewBookingPage) {
    const id = this.nextId++;
    this.pages.push({ ...page, id });
    return id;
  }

  async pageByPublicHash(hash: string) {
    return copy(this.pages.find((p) => p.publicHash === hash));
  }

  async pageByAdminHash(hash: string) {
    return copy(this.pages.find((p) => p.adminHash === hash));
  }

  async updatePage(id: number, patch: BookingPagePatch) {
    const page = this.pages.find((p) => p.id === id);
    if (page) Object.assign(page, patch);
  }

  async deletePage(id: number) {
    this.requests = this.requests.filter((r) => r.pageId !== id);
    this.pages = this.pages.filter((p) => p.id !== id);
  }

  async requestsOf(pageId: number) {
    return this.requests.filter((r) => r.pageId === pageId).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()).map((r) => ({ ...r }));
  }

  async insertRequest(request: NewBookingRequest) {
    if (this.requests.some((r) => r.pageId === request.pageId && r.startsAt.getTime() === request.startsAt.getTime())) return null;
    const id = this.nextId++;
    this.requests.push({ ...request, id });
    return id;
  }

  async deleteRequest(pageId: number, id: number) {
    this.requests = this.requests.filter((r) => !(r.pageId === pageId && r.id === id));
  }

  async deleteExpired(now: Date, requestsBefore: Date) {
    const expired = this.pages.filter((p) => p.deleteAfter.getTime() <= now.getTime());
    for (const p of expired) await this.deletePage(p.id);
    this.requests = this.requests.filter((r) => r.endsAt.getTime() > requestsBefore.getTime());
    return expired.length;
  }
}

const copy = <T extends object>(row: T | undefined): T | null => (row ? { ...row } : null);
