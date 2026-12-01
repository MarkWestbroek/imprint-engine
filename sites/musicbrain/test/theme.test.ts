import assert from "node:assert/strict";
import { test } from "node:test";
import { isLight } from "../src/components/theme";

/** Which themes get the light drawing of an icon: decided by the background, not the theme's name. */
test("light and dark backgrounds, from the site's own themes", () => {
  assert.equal(isLight("#faf9f7"), true); // light
  assert.equal(isLight("#ffffff"), true);
  assert.equal(isLight("#0e1116"), false); // amber (the default)
  assert.equal(isLight("#0b0d10"), false); // dark
  assert.equal(isLight("#0a0118"), false); // neon
});

test("short hex counts too; any other notation keeps the default (dark) drawing", () => {
  assert.equal(isLight("#fff"), true);
  assert.equal(isLight(" #FAF9F7 "), true);
  assert.equal(isLight("rgb(250 249 247)"), false);
  assert.equal(isLight("oklch(0.98 0 0)"), false);
});
