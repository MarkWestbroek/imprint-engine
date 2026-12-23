import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { errorText } from "../src/admin-server/error-text";

test("a schema error becomes one readable line per field", () => {
  const schema = z.object({ start: z.string().regex(/^\d{4}-\d{2}-\d{2}T/, "Choose a date and a time"), title: z.string().min(1, "Give it a title") });
  const result = schema.safeParse({ start: "2027-04-05", title: "" });
  assert.equal(errorText(result.error), "start: Choose a date and a time\ntitle: Give it a title");
});

test("any other error keeps its own message", () => {
  assert.equal(errorText(new Error("Item needs a slug/name")), "Item needs a slug/name");
  assert.equal(errorText("stuk"), "stuk");
});
