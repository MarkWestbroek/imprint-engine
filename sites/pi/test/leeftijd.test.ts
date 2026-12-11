import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { leeftijd, leeftijdNaarCode } from "../src/lib/leeftijd";

describe("leeftijd: an age on the day of the visit", () => {
  it("counts whole years, from a date, a month or a year", () => {
    assert.equal(leeftijd("1969-03-15", new Date(2026, 2, 14)), 56);
    assert.equal(leeftijd("1969-03-15", new Date(2026, 2, 15)), 57);
    assert.equal(leeftijd("1969-03", new Date(2026, 1, 28)), 56);
    assert.equal(leeftijd("1969-03", new Date(2026, 2, 1)), 57);
    assert.equal(leeftijd("1969", new Date(2026, 0, 1)), 57);
  });

  it("turns the tokens into inline code for the text viewer, and leaves the rest alone", () => {
    assert.equal(leeftijdNaarCode("Ik ben {{leeftijd:1969}} jaar ({{ leeftijd:2000-05 }})."), "Ik ben `leeftijd:1969` jaar (`leeftijd:2000-05`).");
    assert.equal(leeftijdNaarCode("{{leeftijd:69}} en {{iets}}"), "{{leeftijd:69}} en {{iets}}");
  });
});
