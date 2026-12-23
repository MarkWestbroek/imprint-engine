import assert from "node:assert/strict";
import { test } from "node:test";
import { isoToLocalInput, localInputToIso, localStamp, utcStamp } from "../src/admin/local-time";

// The zone is the process's; the checks hold in any zone because they go there and back.
test("a datetime-local value and its ISO moment are each other's inverse", () => {
  const iso = "2027-04-29T17:30:00.000Z";
  const local = isoToLocalInput(iso);
  assert.match(local, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.equal(localInputToIso(local), iso);
  assert.equal(local.replace("T", " "), localStamp(new Date(iso)));
});

test("empty and unreadable values stay empty", () => {
  assert.equal(isoToLocalInput(undefined), "");
  assert.equal(isoToLocalInput("geen datum"), "");
  assert.equal(localInputToIso(""), "");
  assert.equal(localInputToIso("geen datum"), "");
});

test("the server render names UTC", () => {
  assert.equal(utcStamp(new Date("2026-12-23T18:49:12Z")), "2026-12-23 18:49 UTC");
  assert.equal(utcStamp(new Date("2026-12-23T18:49:12Z"), true), "2026-12-23 18:49:12 UTC");
});
