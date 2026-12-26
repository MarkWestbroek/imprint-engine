import type { ScoreNote } from "./score";

/** The measures of a drawn score, shared by the drawing (server) and the player (client): no zod here, so it stays out of the browser. */

/** 95 → "1:35" */
export const clock = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** The drawing in its own units: names left of X0, time from X0 to X1, the time bar between BAR and TOP. */
export const W = 1400;
export const X0 = 196;
export const X1 = W - 14;
export const BAR = 32;
export const TOP = 66;
export const ROW = 27;

const r1 = (v: number) => +v.toFixed(1);
export const timeX = (t: number, duration: number): number => r1(X0 + ((X1 - X0) * Math.min(Math.max(t, 0), duration)) / duration);

/** Velocity in four steps, loudest last: enough to see, and few paths. */
export const LEVELS = [0.5, 0.65, 0.8, 1] as const;

/**
 * The notes of one voice as one path per loudness: a flat line per note, its
 * height between the voice's own lowest and highest note (at least 7
 * semitones, so a voice on one note does not jump about). One path keeps a
 * piece of 700 notes at some 10 kB instead of 700 elements.
 */
export function notePaths(notes: readonly ScoreNote[], duration: number, row = ROW): string[] {
  const paths = LEVELS.map(() => "");
  if (notes.length === 0) return paths;
  let low = 127;
  let high = 0;
  for (const [, , n] of notes) {
    low = Math.min(low, n);
    high = Math.max(high, n);
  }
  const span = Math.max(high - low, 7);
  const pad = row * 0.2;
  for (const [t, d, n, v] of notes) {
    if (t >= duration) continue;
    const x = timeX(t, duration);
    const width = Math.max(2.2, timeX(t + d, duration) - x - 0.6);
    const y = row - pad - ((row - 2 * pad) * (n - low)) / span;
    paths[Math.min(LEVELS.length - 1, Math.floor((v / 128) * LEVELS.length))] += `M${x} ${r1(y)}h${r1(width)}`;
  }
  return paths;
}

/** Seconds between labels on the time bar: some 6 to 14 of them. */
export function tickStep(duration: number): number {
  return [5, 10, 20, 30, 60, 120, 300, 600].find((s) => duration / s <= 14) ?? Math.ceil(duration / 14 / 600) * 600;
}
