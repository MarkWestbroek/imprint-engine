import assert from "node:assert/strict";
import { test } from "node:test";
import { greetingName } from "../src/mail";

test("the site greets the relay with the domain of its sender, not with an address of the container", () => {
  assert.equal(greetingName("Mark Westbroek <noreply@MarkWestbroek.nl>"), "markwestbroek.nl");
  assert.equal(greetingName("noreply@example.org"), "example.org");
  assert.equal(greetingName("geen adres"), undefined);
});
