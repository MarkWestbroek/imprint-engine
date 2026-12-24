import type { Offer, OfferStatus } from "./store";

/** Admin wording, shared by the server screen and its client parts. */
export const STATUS_LABEL: Record<OfferStatus, string> = { new: "New", contacted: "Contacted", suitable: "Suitable", declined: "Declined" };

export const period = (o: Pick<Offer, "availableFrom" | "availableTo">) =>
  o.availableFrom && o.availableTo ? `${o.availableFrom} to ${o.availableTo}` : o.availableFrom ? `from ${o.availableFrom}` : o.availableTo ? `until ${o.availableTo}` : "not said";

export const stars = (priority: number) => "★".repeat(Math.max(0, Math.min(3, priority)));

export type SortKey = "priority" | "received" | "country" | "status" | "from";
export const SORTS: { key: SortKey; label: string }[] = [
  { key: "priority", label: "Priority, then newest" },
  { key: "received", label: "Newest first" },
  { key: "country", label: "Country, then town" },
  { key: "status", label: "Status" },
  { key: "from", label: "Available from" },
];

const STATUS_ORDER: Record<string, number> = { new: 0, contacted: 1, suitable: 2, declined: 3 };
const newest = (a: Offer, b: Offer) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id;

/** A sorted copy; ties fall back to newest first. `countryOf` names a country for the reader. */
export function sortOffers(offers: Offer[], key: SortKey, countryOf: (code: string) => string = (c) => c): Offer[] {
  const by: Record<SortKey, (a: Offer, b: Offer) => number> = {
    priority: (a, b) => b.priority - a.priority,
    received: () => 0,
    country: (a, b) => countryOf(a.country).localeCompare(countryOf(b.country)) || a.city.localeCompare(b.city),
    status: (a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9) || b.priority - a.priority,
    // Offers without a first day come last.
    from: (a, b) => (a.availableFrom || "9999").localeCompare(b.availableFrom || "9999"),
  };
  return [...offers].sort((a, b) => by[key](a, b) || newest(a, b));
}
