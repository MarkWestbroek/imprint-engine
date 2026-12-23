import assert from "node:assert/strict";
import { test } from "node:test";
import { reachable } from "../src/actions";
import { mollieProvider } from "../src/mollie";
import { amountValue, formatMoney, parsePrice } from "../src/money";

/** What goes to Mollie and what comes back, against a stand-in for its API. */
type Call = { url: string; init: RequestInit };
const KEY = `test_${"x".repeat(30)}`;
function mollie(status: number, body: unknown) {
  const calls: Call[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { provider: mollieProvider(KEY, fetcher), calls };
}
const payment = { id: "tr_abc", mode: "test", status: "paid", amount: { currency: "EUR", value: "60.50" }, metadata: { site: "vedatour", ref: "ABCD2345" } };

test("creates a payment: amount as text, our own order number, no slow methods, no webhook where there is none", async () => {
  const { provider, calls } = mollie(201, { ...payment, status: "open", _links: { checkout: { href: "https://www.mollie.com/checkout/x" } } });
  assert.equal(provider.test, true);
  const base = { amountCents: 6050, description: "d".repeat(400), site: "vedatour", ref: "ABCD2345", returnUrl: "https://s.example/r" };
  assert.deepEqual(await provider.create({ ...base, locale: "bg", webhookUrl: "https://s.example/w" }), { id: "tr_abc", checkoutUrl: "https://www.mollie.com/checkout/x" });
  const sent = JSON.parse(String(calls[0]!.init.body));
  assert.deepEqual(sent.amount, { currency: "EUR", value: "60.50" });
  assert.equal(sent.locale, "en_GB"); // Mollie has no Bulgarian
  assert.equal(sent.webhookUrl, "https://s.example/w");
  assert.equal(sent.description.length, 255);
  assert.deepEqual(sent.metadata, { site: "vedatour", ref: "ABCD2345" });
  assert.ok(!sent.method.includes("banktransfer"));
  assert.equal((calls[0]!.init.headers as Record<string, string>).Authorization, `Bearer ${KEY}`);
  await provider.create({ ...base, locale: "nl" });
  const second = JSON.parse(String(calls[1]!.init.body));
  assert.equal(second.locale, "nl_NL");
  assert.ok(!("webhookUrl" in second));
});

test("reads a payment; what is on its way is open; unknown and odd ids are nothing", async () => {
  assert.deepEqual(await mollie(200, payment).provider.get("tr_abc"), { id: "tr_abc", status: "paid", amountCents: 6050, currency: "EUR", test: true, site: "vedatour", ref: "ABCD2345" });
  for (const status of ["open", "pending", "authorized", "something-new"]) assert.equal((await mollie(200, { ...payment, status, metadata: null }).provider.get("tr_abc"))!.status, "open");
  assert.equal(await mollie(404, { status: 404 }).provider.get("tr_abc"), null);
  const odd = mollie(200, payment);
  for (const id of ["../orders", "tr_a/b", "tr_", ""]) assert.equal(await odd.provider.get(id), null, id);
  assert.equal(odd.calls.length, 0);
});

test("an error from Mollie is an error, and never contains the key", async () => {
  await assert.rejects(mollie(422, { detail: "The amount is too low" }).provider.get("tr_abc"), (e: Error) => /422: The amount/.test(e.message) && !e.message.includes(KEY));
  assert.throws(() => mollieProvider("abc"), /must start with/);
});

test("money is whole cents", () => {
  for (const [text, cents] of [["25", 2500], ["25.00", 2500], ["10,50", 1050], ["0", 0], ["0.05", 5]] as const) assert.equal(parsePrice(text), cents, text);
  for (const wrong of ["", "-1", "1.5", "1.234,00", "gratis", "1e3"]) assert.equal(parsePrice(wrong), null, wrong);
  assert.deepEqual([amountValue(5), amountValue(1050), amountValue(120000)], ["0.05", "10.50", "1200.00"]);
  assert.match(formatMoney(1050, "nl"), /10,50/);
});

test("Mollie can only call a public https address", () => {
  assert.equal(reachable("https://vedatour.org"), true);
  for (const no of ["http://vedatour.org", "https://localhost:3990", "http://localhost:3990", "https://127.0.0.1", "https://192.168.1.4"]) assert.equal(reachable(no), false, no);
});
