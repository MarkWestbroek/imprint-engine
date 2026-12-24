import type { NewOffer, Offer, OfferStore } from "../src/store";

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
