/** Where an offer stands for the organisers. */
export const STATUSES = ["new", "contacted", "suitable", "declined"] as const;
export type OfferStatus = (typeof STATUSES)[number];
/** 0 = none … 3 = highest. */
export const MAX_PRIORITY = 3;

/** What a visitor sends: who, where, when it is free and what it costs. Dates are calendar days (YYYY-MM-DD) or empty. */
export type OfferFields = {
  name: string;
  email: string;
  phone: string;
  place: string;
  line1: string;
  line2: string;
  postalCode: string;
  city: string;
  /** ISO 3166-1 alpha-2; offers from the first version have a name as typed. */
  country: string;
  lat: number | null;
  lng: number | null;
  availableFrom: string;
  availableTo: string;
  capacity: number | null;
  costs: string;
  remarks: string;
};
/** The organisers' own administration of an offer. */
export type OfferAdmin = { status: OfferStatus; priority: number; notes: string };

export type NewOffer = OfferFields & OfferAdmin & { createdAt: Date; locale: string; updatedAt: Date | null; updatedBy: string };
export type Offer = NewOffer & { id: number };
export type OfferPatch = OfferFields & OfferAdmin & { updatedAt: Date; updatedBy: string };

export interface OfferStore {
  add(offer: NewOffer): Promise<Offer>;
  /** Newest first. */
  list(limit: number): Promise<Offer[]>;
  get(id: number): Promise<Offer | null>;
  /** Null when there was no such offer. */
  update(id: number, patch: OfferPatch): Promise<Offer | null>;
  /** Gone for good; false when there was no such offer. */
  remove(id: number): Promise<boolean>;
  /** Removes what came in before `before`; says how many. */
  purge(before: Date): Promise<number>;
}
