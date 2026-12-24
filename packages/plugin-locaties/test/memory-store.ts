import type { NewOffer, Offer, OfferPatch, OfferStore } from "../src/store";

/** The store in memory, for the rules without a database. */
export class MemoryOfferStore implements OfferStore {
  offers: Offer[] = [];
  private next = 1;
  async add(offer: NewOffer) {
    const row = { ...offer, id: this.next++ };
    this.offers.push(row);
    return row;
  }
  async list(limit: number) {
    return [...this.offers].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id).slice(0, limit);
  }
  async get(id: number) {
    return this.offers.find((o) => o.id === id) ?? null;
  }
  async update(id: number, patch: OfferPatch) {
    const i = this.offers.findIndex((o) => o.id === id);
    if (i < 0) return null;
    return (this.offers[i] = { ...this.offers[i]!, ...patch });
  }
  async remove(id: number) {
    const before = this.offers.length;
    this.offers = this.offers.filter((o) => o.id !== id);
    return this.offers.length < before;
  }
  async purge(before: Date) {
    const n = this.offers.length;
    this.offers = this.offers.filter((o) => o.createdAt >= before);
    return n - this.offers.length;
  }
}
