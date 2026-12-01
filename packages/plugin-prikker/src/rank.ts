/**
 * Which moments are best: deterministic and explainable in one sentence.
 * "Most yes; on a tie, most maybe; then fewest no." A sure yes outweighs any
 * number of maybes. Moments that are equal on all three are equally good:
 * they all get the label "Beste", so the organiser sees that a choice is
 * theirs and no moment wins only because it was entered first.
 * Pure (no node imports): used by the service and in the browser.
 */
export type Tally = { yes: number; maybe: number; no: number };

/** Negative when `a` is better than `b`, 0 when equally good. */
export function compareTally(a: Tally, b: Tally): number {
  return b.yes - a.yes || b.maybe - a.maybe || a.no - b.no;
}

/** Ids best first; equal moments keep their own order (the order they were entered). */
export function rankIds<T extends { id: number; position?: number }>(options: T[], tally: (o: T) => Tally): number[] {
  return options
    .map((o, i) => ({ o, i }))
    .sort((x, y) => compareTally(tally(x.o), tally(y.o)) || (x.o.position ?? x.i) - (y.o.position ?? y.i))
    .map(({ o }) => o.id);
}

/**
 * The best moments: every moment equal to the best one. Empty when nobody
 * can make any moment (no yes and no maybe anywhere): then nothing is "best".
 */
export function bestIds<T extends { id: number }>(options: T[], tally: (o: T) => Tally): number[] {
  let top: Tally | undefined;
  for (const o of options) {
    const t = tally(o);
    if (!top || compareTally(t, top) < 0) top = t;
  }
  if (!top || top.yes + top.maybe === 0) return [];
  return options.filter((o) => compareTally(tally(o), top!) === 0).map((o) => o.id);
}
