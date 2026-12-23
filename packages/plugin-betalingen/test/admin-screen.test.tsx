import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { AdminContext } from "@imprint/runtime-admin";
import type { Overview } from "../src/actions";
import { paymentsScreen } from "../src/admin-screen";
import { betalingenPlugin } from "../src/index";

const admin = {} as AdminContext;
const order = {
  id: 1, ref: "ABCD2345", token: "tok_secret", status: "paid", kind: "event", item: "evening", title: "Evening", locale: "nl", buyerName: "Anna <b>", buyerEmail: "anna@example.org",
  totalCents: 4000, test: false, createdAt: new Date("2027-01-10T12:00:00Z"), holdUntil: new Date(), paidAt: new Date(), mailedAt: null, oversold: true,
  lines: [{ code: "regular", name: "Regular", unitCents: 2500, quantity: 1 }, { code: "low", name: "Low income", unitCents: 1500, quantity: 1 }],
} as Overview["orders"][number];
const data: Overview = { mode: "live", mails: true, defaultLocale: "en", limit: 500, orders: [order, { ...order, id: 2, ref: "WXYZ6789", status: "pending", oversold: false }], sales: [{ kind: "event", item: "evening", title: "Evening", cents: 4000, types: [{ code: "low", name: "Low income", sold: 1 }, { code: "regular", name: "Regular", sold: 1 }] }] };
const render = async (path: string[], overview: (a: AdminContext, test: boolean) => Promise<Overview | null>) => {
  const node = await paymentsScreen(overview)({ admin, path, call: async () => null });
  return node === null ? null : renderToStaticMarkup(<>{node}</>);
};

test("the overview shows orders, buyers, totals and what needs a look", async () => {
  const asked: boolean[] = [];
  const html = (await render([], async (_a, t) => (asked.push(t), data)))!;
  for (const part of ["ABCD2345", "anna@example.org", "Anna &lt;b&gt;", "1 × Regular, 1 × Low income", "€40.00", "2027-01-10 12:00 UTC", "Not paid yet", "mail not sent yet", "over the maximum", "2 in all", "live Mollie key", 'href="/nl/tickets/order?token=tok_secret"']) assert.ok(html.includes(part), part);
  assert.equal(html.split("tok_secret").length, 2, "only a paid order links to its tickets");
  assert.deepEqual(asked, [false]);
  assert.match((await render(["test"], async (_a, t) => (asked.push(t), { ...data, mode: "test", orders: [], sales: [] })))!, /There are no test orders/);
  assert.deepEqual(asked, [false, true]);
});

test("not for readers or strangers, and no other paths", async () => {
  assert.match((await render([], async () => null))!, /For editors only/);
  assert.equal(await render(["x"], async () => data), null);
  assert.equal(await render(["test", "x"], async () => data), null);
  const plugin = betalingenPlugin();
  const overview = plugin.actions!.overview as unknown as (a: AdminContext, t: boolean) => Promise<Overview | null>;
  let listed = 0;
  const store = { dialect: "postgres", db: { select: () => (listed++, { from: () => ({ where: () => ({ orderBy: () => ({ limit: async () => [] }) }), innerJoin: () => ({ where: () => ({ groupBy: () => ({ orderBy: async () => [] }) }) }) }) }) } };
  const ctx = (session: unknown) => ({ imprint: { pluginDatabase: () => store, mail: null, defaultLocale: "en" }, auth: { editingSession: async () => session } }) as unknown as AdminContext;
  assert.equal(await overview(ctx(null), false), null);
  assert.equal(listed, 0);
  assert.deepEqual(await overview(ctx({ name: "x", role: "editor" }), false), { mode: "off", mails: false, defaultLocale: "en", sales: [], orders: [], limit: 500 });
  assert.deepEqual(plugin.menu, [{ group: "content", section: "Tickets", items: [{ href: "/admin/betalingen", label: "Orders" }] }]);
});
