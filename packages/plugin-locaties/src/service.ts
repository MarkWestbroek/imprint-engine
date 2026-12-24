import type { NewOffer } from "./store";

/**
 * The rules of an offer, without a database or a request: what a visitor may
 * send, and how long it is kept. Everything a browser sends is checked here
 * again; the form's own checks are a courtesy.
 */

/** An offer is removed by itself this long after it came in. */
export const RETENTION_DAYS = 365;
export const keptUntil = (createdAt: Date) => new Date(createdAt.getTime() + RETENTION_DAYS * 86_400_000);

export type OfferInput = {
  locale?: unknown;
  name?: unknown;
  email?: unknown;
  place?: unknown;
  address?: unknown;
  country?: unknown;
  lat?: unknown;
  lng?: unknown;
  availableFrom?: unknown;
  availableTo?: unknown;
  capacity?: unknown;
  costs?: unknown;
  remarks?: unknown;
  consent?: unknown;
};
export type OfferError = "name" | "email" | "place" | "country" | "where" | "period" | "capacity" | "consent";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : "");
const coord = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max ? Math.round(v * 1e6) / 1e6 : null);

export function readOffer(input: OfferInput, now: Date): { ok: true; offer: NewOffer } | { ok: false; error: OfferError } {
  const fail = (error: OfferError) => ({ ok: false as const, error });
  const name = str(input.name, 120);
  if (name.length < 2) return fail("name");
  const email = str(input.email, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("email");
  const place = str(input.place, 200);
  if (place.length < 2) return fail("place");
  const country = str(input.country, 80);
  if (country.length < 2) return fail("country");
  const address = str(input.address, 300);
  const lat = coord(input.lat, 90);
  const lng = coord(input.lng, 180);
  const point = lat !== null && lng !== null;
  // Somebody must be able to find it: an address or a point on the map.
  if (address.length < 3 && !point) return fail("where");
  const availableFrom = day(input.availableFrom);
  const availableTo = day(input.availableTo);
  if ((input.availableFrom && !availableFrom) || (input.availableTo && !availableTo) || (availableFrom && availableTo && availableFrom > availableTo)) return fail("period");
  let capacity: number | null = null;
  if (input.capacity !== undefined && input.capacity !== null && input.capacity !== "") {
    capacity = typeof input.capacity === "number" ? Math.round(input.capacity) : NaN;
    if (!(capacity >= 1 && capacity <= 100_000)) return fail("capacity");
  }
  if (input.consent !== true) return fail("consent");
  return {
    ok: true,
    offer: {
      createdAt: now,
      locale: str(input.locale, 5) || "en",
      name,
      email,
      place,
      address,
      country,
      lat: point ? lat : null,
      lng: point ? lng : null,
      availableFrom,
      availableTo,
      capacity,
      costs: str(input.costs, 500),
      remarks: typeof input.remarks === "string" ? input.remarks.trim().slice(0, 2000) : "",
    },
  };
}
