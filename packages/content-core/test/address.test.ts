import assert from "node:assert/strict";
import { test } from "node:test";
import { addressFromOsm, COUNTRY_CODES, countryName, countryOptions, formatAddress, isCountryCode, postalAddressSchema } from "../src/address";

test("the country list is ISO 3166-1 plus Kosovo, without doubles", () => {
  assert.equal(COUNTRY_CODES.length, 250);
  assert.equal(new Set(COUNTRY_CODES).size, 250);
  assert.ok(COUNTRY_CODES.every((c) => /^[A-Z]{2}$/.test(c)));
  assert.ok(isCountryCode("NL") && isCountryCode("XK") && !isCountryCode("nl") && !isCountryCode("Nederland") && !isCountryCode(undefined));
});

test("a country has a name in every language; what is no code stays as it is", () => {
  assert.equal(countryName("NL", "nl"), "Nederland");
  assert.equal(countryName("NL", "en"), "Netherlands");
  assert.equal(countryName("DE", "fr"), "Allemagne");
  assert.equal(countryName("Nederland", "en"), "Nederland");
  assert.equal(countryName("NL", "not a locale"), "Netherlands");
});

test("the options: preferred first, the rest by name in that language", () => {
  const nl = countryOptions("nl", ["BG", "NL", "??"]);
  assert.equal(nl.length, 250);
  assert.deepEqual(nl.slice(0, 2), [{ code: "BG", name: "Bulgarije" }, { code: "NL", name: "Nederland" }]);
  const names = nl.slice(2).map((o) => o.name);
  assert.deepEqual(names, [...names].sort(new Intl.Collator("nl").compare));
  assert.ok(names.indexOf("Duitsland") < names.indexOf("Zweden"));
});

test("an address as lines, and the parts of a found address", () => {
  assert.deepEqual(formatAddress({ line1: "Hoofdstraat 1", line2: "", postalCode: "9000", city: "Gent", country: "BE" }, "nl"), ["Hoofdstraat 1", "9000 Gent", "België"]);
  assert.deepEqual(formatAddress({ city: "Sofia" }, "en"), ["Sofia"]);
  assert.deepEqual(addressFromOsm({ road: "Korenmarkt", house_number: "1", postcode: "9000", city: "Gent", country_code: "be" }), { line1: "Korenmarkt 1", line2: "", postalCode: "9000", city: "Gent", country: "BE" });
  assert.equal(addressFromOsm({ road: "Baker Street", house_number: "221B", town: "London", country_code: "gb" }).line1, "221B Baker Street");
  assert.deepEqual(addressFromOsm({ village: "Rila", country_code: "zz" }), { line1: "", line2: "", postalCode: "", city: "Rila", country: "" });
  assert.equal(addressFromOsm({ locality: "Korenmarkt", house_number: "1", city: "Gent", country_code: "be" }).line1, "Korenmarkt 1");
  assert.equal(addressFromOsm({ house_number: "1", city: "Gent", country_code: "be" }).line1, "", "a number without a street says nothing");
  assert.equal(addressFromOsm(undefined).country, "");
});

test("the schema takes a code or nothing as country", () => {
  assert.deepEqual(postalAddressSchema.parse({ city: "Gent", country: "BE" }), { line1: "", line2: "", postalCode: "", city: "Gent", country: "BE" });
  assert.equal(postalAddressSchema.safeParse({ country: "Belgium" }).success, false);
});
