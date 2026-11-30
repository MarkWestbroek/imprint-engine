import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bestIds, compareTally, rankIds, type Tally } from "../src/rank";

const t = (yes: number, maybe: number, no: number): Tally => ({ yes, maybe, no });
const opts = (...tallies: Tally[]) => tallies.map((tally, i) => ({ id: i + 1, position: i, tally }));
const by = (o: { tally: Tally }) => o.tally;

describe("rank", () => {
  it("a sure yes outweighs maybes, then maybe, then fewest no", () => {
    assert.ok(compareTally(t(1, 0, 1), t(0, 2, 0)) < 0);
    assert.ok(compareTally(t(1, 1, 0), t(1, 0, 1)) < 0);
    assert.ok(compareTally(t(1, 0, 0), t(1, 0, 1)) < 0);
    assert.equal(compareTally(t(2, 1, 0), t(2, 1, 0)), 0);
  });

  it("the case from the manage page: 1 and 3 are equally best, not 1 alone", () => {
    // wo 10:00 ja+nee, wo 14:00 2× misschien, do 10:00 nee+ja, do 14:00 2× misschien
    const o = opts(t(1, 0, 1), t(0, 2, 0), t(1, 0, 1), t(0, 2, 0));
    assert.deepEqual(rankIds(o, by), [1, 3, 2, 4]);
    assert.deepEqual(bestIds(o, by), [1, 3]);
  });

  it("one clear winner, and the order entered breaks ties in the list", () => {
    const o = opts(t(0, 1, 1), t(2, 0, 0), t(0, 1, 1));
    assert.deepEqual(rankIds(o, by), [2, 1, 3]);
    assert.deepEqual(bestIds(o, by), [2]);
  });

  it("nothing is best when nobody can make any moment", () => {
    assert.deepEqual(bestIds(opts(t(0, 0, 2), t(0, 0, 1)), by), []);
    assert.deepEqual(bestIds([], by), []);
  });
});
