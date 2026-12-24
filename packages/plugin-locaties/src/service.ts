import { isCountryCode } from "@imprint/content-core/address";
import { MAX_PRIORITY, STATUSES, type NewOffer, type OfferAdmin, type OfferFields, type OfferStatus } from "./store";

/**
 * The rules of an offer, without a database or a request: what a visitor may
 * send, what an editor may change, and how long it is kept. Everything a
 * browser sends is checked here again; the form's own checks are a courtesy.
 */

/** An offer is removed by itself this long after it came in. */
export const RETENTION_DAYS = 365;
export const keptUntil = (createdAt: Date) => new Date(createdAt.getTime() + RETENTION_DAYS * 86_400_000);

export type OfferInput = Partial<Record<keyof OfferFields | "locale" | "consent" | keyof OfferAdmin, unknown>>;
export type OfferError = "name" | "email" | "phone" | "place" | "country" | "where" | "period" | "capacity" | "consent";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const lines = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, max) : "");
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : "");
const coord = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max ? Math.round(v * 1e6) / 1e6 : null);

type Read<T> = { ok: true; value: T } | { ok: false; error: OfferError };

function readFields(input: OfferInput): Read<OfferFields> {
  const fail = (error: OfferError) => ({ ok: false as const, error });
  const name = str(input.name, 120);
  if (name.length < 2) return fail("name");
  const email = str(input.email, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("email");
  const phone = str(input.phone, 40);
  if (phone && !(/^[+0-9 ()./-]+$/.test(phone) && phone.replace(/\D/g, "").length >= 6)) return fail("phone");
  const place = str(input.place, 200);
  if (place.length < 2) return fail("place");
  const country = str(input.country, 2);
  if (!isCountryCode(country)) return fail("country");
  const line1 = str(input.line1, 200);
  const line2 = str(input.line2, 200);
  const postalCode = str(input.postalCode, 20);
  const city = str(input.city, 120);
  const lat = coord(input.lat, 90);
  const lng = coord(input.lng, 180);
  const point = lat !== null && lng !== null;
  // Somebody must be able to find it: a street, a town or a point on the map.
  if (line1.length < 3 && city.length < 2 && !point) return fail("where");
  const availableFrom = day(input.availableFrom);
  const availableTo = day(input.availableTo);
  if ((input.availableFrom && !availableFrom) || (input.availableTo && !availableTo) || (availableFrom && availableTo && availableFrom > availableTo)) return fail("period");
  let capacity: number | null = null;
  if (input.capacity !== undefined && input.capacity !== null && input.capacity !== "") {
    capacity = typeof input.capacity === "number" ? Math.round(input.capacity) : NaN;
    if (!(capacity >= 1 && capacity <= 100_000)) return fail("capacity");
  }
  return {
    ok: true,
    value: { name, email, phone, place, line1, line2, postalCode, city, country, lat: point ? lat : null, lng: point ? lng : null, availableFrom, availableTo, capacity, costs: str(input.costs, 500), remarks: lines(input.remarks, 2000) },
  };
}

/** What a visitor sent, as a new offer. */
export function readOffer(input: OfferInput, now: Date): { ok: true; offer: NewOffer } | { ok: false; error: OfferError } {
  const read = readFields(input);
  if (!read.ok) return read;
  if (input.consent !== true) return { ok: false, error: "consent" };
  return { ok: true, offer: { ...read.value, createdAt: now, locale: str(input.locale, 5) || "en", status: "new", priority: 0, notes: "", updatedAt: null, updatedBy: "" } };
}

/** What an editor changed: the same rules for the offer itself, plus the organisers' own administration. */
export function readEdit(input: OfferInput): { ok: true; edit: OfferFields & OfferAdmin } | { ok: false; error: OfferError } {
  const read = readFields(input);
  if (!read.ok) return read;
  const status = STATUSES.includes(input.status as OfferStatus) ? (input.status as OfferStatus) : "new";
  const priority = typeof input.priority === "number" && Number.isInteger(input.priority) ? Math.min(MAX_PRIORITY, Math.max(0, input.priority)) : 0;
  return { ok: true, edit: { ...read.value, status, priority, notes: lines(input.notes, 5000) } };
}
