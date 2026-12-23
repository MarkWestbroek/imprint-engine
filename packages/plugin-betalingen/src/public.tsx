import type { PublicRouteContext, PublicRouteResult } from "@imprint/runtime-admin";
import { TICKETS_PREFIX } from "./href";
import { textsIn } from "./messages";
import { OrderPage, TicketPage } from "./order-view";

/**
 * `/tickets/order` (after paying, and from the mail) and `/tickets/ticket`
 * (from the QR code). Both prerender: who it is about sits in the address and
 * is asked in the browser, so nothing personal is in the HTML or the cache.
 */
export async function paymentsPublicRoute({ imprint, slug, call, locale: asked }: PublicRouteContext): Promise<PublicRouteResult | null> {
  if (slug[0] !== TICKETS_PREFIX || slug.length !== 2) return null;
  const locale = asked ?? imprint.uiLocale;
  const t = textsIn(locale);
  if (slug[1] === "order") return { render: <OrderPage call={call} locale={locale} />, metadata: { title: t.order } };
  if (slug[1] === "ticket") return { render: <TicketPage call={call} locale={locale} />, metadata: { title: t.ticket } };
  return null;
}
