import type { Event } from "./schemas";

/** Where events are, for the map (pure: no store, no React). */

export type Position = { lat: number; lng: number };

/** "42.6977, 23.3219" (as a map site copies it) as a position; null when it is not one. */
export function parseCoordinates(text: string | undefined): Position | null {
  const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text ?? "");
  if (!m) return null;
  const [lat, lng] = [Number(m[1]), Number(m[2])];
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** The events that have a position, one entry per spot: several evenings at one venue share a marker. */
export function placesOf(events: Event[]): (Position & { events: Event[] })[] {
  const spots = new Map<string, Position & { events: Event[] }>();
  for (const event of events) {
    const at = parseCoordinates(event.coordinates);
    if (!at) continue;
    const key = `${at.lat.toFixed(4)},${at.lng.toFixed(4)}`; // about ten metres
    const spot = spots.get(key);
    if (spot) spot.events.push(event);
    else spots.set(key, { ...at, events: [event] });
  }
  return [...spots.values()];
}
