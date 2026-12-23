import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { EventSchema } from "../src/schemas";

const base = { slug: "gent", title: "Gent" };

test("start and end are marked as moments, so the admin form shows a date and time picker", () => {
  const props = (z.toJSONSchema(EventSchema, { io: "input" }) as { properties: Record<string, Record<string, unknown>> }).properties;
  assert.deepEqual(props.start!["x-imprint"], { datetime: true });
  assert.deepEqual(props.end!["x-imprint"], { datetime: true });
});

test("what the picker gives is accepted; a day without a time is refused in plain words", () => {
  assert.equal(EventSchema.parse({ ...base, start: "2027-04-05T19:00" }).end, "");
  assert.equal(EventSchema.parse({ ...base, start: "2027-04-05T19:00+02:00", end: "2027-04-05T21:00" }).end, "2027-04-05T21:00");
  const refused = EventSchema.safeParse({ ...base, start: "2027-04-05" });
  assert.equal(refused.success, false);
  assert.match(refused.error!.issues[0]!.message, /Choose a date and a time/);
});
