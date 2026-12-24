import assert from "node:assert/strict";
import { test } from "node:test";
import { wordDiff } from "../src/translate/word-diff";

const marks = (parts: { text: string; changed: boolean }[]) => parts.map((p) => (p.changed ? `[${p.text}]` : p.text)).join("");

test("marks the words that went and the words that came", () => {
  const d = wordDiff("The dates may still change", "The dates are final now");
  assert.equal(marks(d.before), "The dates [may still change]");
  assert.equal(marks(d.after), "The dates [are final now]");
});

test("a rewritten text is one mark; the same text has none; line breaks stay", () => {
  assert.deepEqual(wordDiff("The dates may still change", "Stay tuned"), { before: [{ text: "The dates may still change", changed: true }], after: [{ text: "Stay tuned", changed: true }] });
  assert.equal(marks(wordDiff("Same text", "Same text").after), "Same text");
  assert.equal(marks(wordDiff("One.\n\nTwo.", "One.\n\nThree.").after), "One.\n\n[Three.]");
  assert.equal(marks(wordDiff("", "New").after), "[New]");
});

test("a very long text is not compared word by word", () => {
  const long = Array.from({ length: 700 }, (_, i) => `w${i}`).join(" ");
  assert.equal(wordDiff(long, long + " x").after.length, 1);
});
