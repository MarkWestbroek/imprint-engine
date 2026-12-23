import type { PluginScreenProps } from "@imprint/runtime-admin";
import type { Overview } from "./actions";
import { orderPath } from "./href";
import { formatMoney } from "./money";

/**
 * `/admin/betalingen` (and `/test`): what was sold and who ordered, newest
 * first. For editors: it shows names and email addresses. Reading only;
 * refunds are made at the payment service.
 */
const STATUS: Record<string, string> = { paid: "Paid", pending: "Not paid yet", canceled: "Canceled", expired: "Expired", failed: "Failed" };
const MODE = {
  off: "There is no Mollie key: nothing is for sale now.",
  test: "The site has a Mollie test key: every new order is a test.",
  live: "The site sells with a live Mollie key.",
};
const when = (d: Date) => new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam" });
const th = "py-2 pr-4";
const td = "py-3 pr-4";

export function paymentsScreen(overview: (admin: PluginScreenProps["admin"], test: boolean) => Promise<Overview | null>) {
  return async function PaymentsScreen({ admin, path }: PluginScreenProps) {
    const test = path[0] === "test";
    if (path.length > (test ? 1 : 0)) return null;
    const data = await overview(admin, test);
    if (!data) return <p className="text-sm text-muted">For editors only, with a database.</p>;
    const tab = (href: string, label: string, current: boolean) => (
      <a href={href} aria-current={current ? "page" : undefined} className={current ? "border-b-2 border-accent pb-1 font-semibold" : "pb-1 text-muted hover:text-foreground"}>
        {label}
      </a>
    );

    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <p className="max-w-2xl text-sm text-muted">{MODE[data.mode]} Refunds are made in the Mollie dashboard; this page only shows.</p>
        <nav aria-label="Kind of orders" className="flex gap-6 border-b border-line text-sm">
          {tab("/admin/betalingen", "Real orders", !test)}
          {tab("/admin/betalingen/test", "Test orders", test)}
        </nav>

        {data.sales.length > 0 && (
          <section aria-label="Sold">
            <h2 className="text-lg font-semibold">Sold</h2>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                  <th className={th}>For</th>
                  <th className={th}>Tickets</th>
                  <th className="py-2 text-right">Received</th>
                </tr>
              </thead>
              <tbody>
                {data.sales.map((s) => (
                  <tr key={`${s.kind}:${s.item}`} className="border-b border-line align-top">
                    <td className={td}>
                      <span className="font-medium">{s.title}</span>
                      <div className="text-xs text-muted">{s.item}</div>
                    </td>
                    <td className={td}>
                      {s.types.map((t) => `${t.sold} × ${t.name}`).join(", ")} ({s.types.reduce((n, t) => n + t.sold, 0)} in all)
                    </td>
                    <td className="py-3 text-right">{formatMoney(s.cents, "en")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section aria-label="Orders">
          <h2 className="text-lg font-semibold">{test ? "Test orders" : "Orders"}</h2>
          {data.orders.length === 0 ? (
            <p className="mt-2 text-sm text-muted">{test ? "There are no test orders." : "Nobody has ordered yet."}</p>
          ) : (
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                  <th className={th}>Ordered</th>
                  <th className={th}>Number</th>
                  <th className={th}>Buyer</th>
                  <th className={th}>What</th>
                  <th className={`${th} text-right`}>Total</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id} className="border-b border-line align-top">
                    <td className={`${td} whitespace-nowrap`}>{when(o.createdAt)}</td>
                    <td className={`${td} font-mono`}>{o.ref}</td>
                    <td className={td}>
                      {o.buyerName}
                      <div className="text-xs text-muted">{o.buyerEmail}</div>
                    </td>
                    <td className={td}>
                      {o.title}
                      <div className="text-xs text-muted">{o.lines.map((l) => `${l.quantity} × ${l.name}`).join(", ")}</div>
                    </td>
                    <td className={`${td} whitespace-nowrap text-right`}>{formatMoney(o.totalCents, "en")}</td>
                    <td className="py-3">
                      {STATUS[o.status] ?? o.status}
                      {o.status === "paid" && (
                        <div className="text-xs text-muted">
                          <a href={orderPath(o.token, o.locale === data.defaultLocale ? "" : `/${o.locale}`)} className="underline hover:text-foreground">
                            Tickets
                          </a>
                          {data.mails && !o.mailedAt && " · mail not sent yet"}
                        </div>
                      )}
                      {o.oversold && <div className="text-xs font-semibold">Paid after the tickets were gone: over the maximum</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {data.orders.length === data.limit && <p className="mt-2 text-sm text-muted">These are the newest {data.limit} orders.</p>}
        </section>
      </div>
    );
  };
}
