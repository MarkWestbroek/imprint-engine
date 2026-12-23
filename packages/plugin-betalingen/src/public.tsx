import type { PublicRouteContext, PublicRouteResult } from "@imprint/runtime-admin";
import { TICKETS_PREFIX } from "./href";
import { textsIn } from "./messages";
import { OrderPage, TicketPage } from "./order-view";
import { TicketForm } from "./ticket-form";

/**
 * `/tickets/order` (after paying, and from the mail) and `/tickets/ticket`
 * (from the QR code), and `/tickets/demo`: a trial purchase, linked from
 * nowhere. All prerender: who it is about sits in the address and
 * is asked in the browser, so nothing personal is in the HTML or the cache.
 */
export async function paymentsPublicRoute({ imprint, slug, call, locale: asked }: PublicRouteContext): Promise<PublicRouteResult | null> {
  if (slug[0] !== TICKETS_PREFIX || slug.length !== 2) return null;
  const locale = asked ?? imprint.uiLocale;
  const t = textsIn(locale);
  if (slug[1] === "order") return { render: <OrderPage call={call} locale={locale} />, metadata: { title: t.order } };
  if (slug[1] === "ticket") return { render: <TicketPage call={call} locale={locale} />, metadata: { title: t.ticket } };
  if (slug[1] === "demo")
    return {
      render: (
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t.demoTitle}</h1>
          <p className="mt-2">{t.demoIntro}</p>
          <TicketForm kind="demo" item="demo" call={call} locale={locale} empty={t.demoClosed} />
        </div>
      ),
      metadata: { title: t.demoTitle },
    };
  return null;
}
