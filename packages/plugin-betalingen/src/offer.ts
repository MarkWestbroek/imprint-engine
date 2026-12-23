import type { ImprintInstance } from "@imprint/extension-api";

/**
 * What is for sale. The plugin sells whatever a source offers and knows
 * nothing about events itself: tickets for events are the first source
 * (./event-tickets.ts), photos can be a second.
 */
export type OfferType = {
  code: string;
  name: string;
  priceCents: number;
  /** How many there are; absent = no limit of its own. */
  quantity?: number;
};

export type Offer = {
  title: string;
  /** Path of its page, without the language prefix. */
  href: string;
  /** No longer for sale (the event has begun). */
  closed: boolean;
  types: OfferType[];
  /** The limit over all types together. */
  max?: number;
  when(locale: string): string;
  place: string;
};

export interface OfferSource {
  kind: string;
  offer(imprint: ImprintInstance, item: string): Promise<Offer | null>;
}
