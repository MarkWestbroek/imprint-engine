/** A place somebody offers for a meeting. Dates are calendar days (YYYY-MM-DD) or empty. */
export type NewOffer = {
  createdAt: Date;
  locale: string;
  name: string;
  email: string;
  place: string;
  address: string;
  country: string;
  lat: number | null;
  lng: number | null;
  availableFrom: string;
  availableTo: string;
  capacity: number | null;
  costs: string;
  remarks: string;
};
export type Offer = NewOffer & { id: number };

export interface OfferStore {
  add(offer: NewOffer): Promise<Offer>;
  /** Newest first. */
  list(limit: number): Promise<Offer[]>;
  /** Gone for good; false when there was no such offer. */
  remove(id: number): Promise<boolean>;
  /** Removes what came in before `before`; says how many. */
  purge(before: Date): Promise<number>;
}
