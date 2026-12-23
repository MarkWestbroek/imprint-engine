import { definePlugin, type ImprintPlugin, type PluginAction } from "@imprint/runtime-admin";
import { paymentActions } from "./actions";
import { paymentsScreen } from "./admin-screen";
import { demoTickets } from "./demo-tickets";
import { eventTickets } from "./event-tickets";
import { mollieProvider } from "./mollie";
import type { OfferSource } from "./offer";
import type { PaymentProvider } from "./provider";
import { paymentsPublicRoute } from "./public";
import { PAYMENTS, paymentsStorage } from "./storage";

/**
 * @imprint/plugin-betalingen — paying online without an account
 * (design/betalingen.md): order, pay at Mollie, get tickets with a QR code by
 * mail. The money goes straight to the account whose key the site has.
 *
 * A site switches it on with `plugins: [eventsPlugin(), betalingenPlugin({
 * mollieApiKey: process.env.MOLLIE_API_KEY })]` (Postgres), puts `TicketForm`
 * on an event's page (`itemAction` of the public route), and has a route
 * `POST /api/payments/webhook` with `paymentsWebhook`. Without a key nothing
 * is for sale and nothing is shown.
 *
 * Node scripts import the React-free entries: `./storage`, `./service`.
 */
export function betalingenPlugin(
  opts: { mollieApiKey?: string; baseUrl?: string; sources?: OfferSource[]; /** Another service, or a stand-in for tests. */ provider?: PaymentProvider } = {}
): ImprintPlugin {
  const provider = opts.provider ?? (opts.mollieApiKey ? mollieProvider(opts.mollieApiKey) : null);
  // The trial purchase never exists next to real money.
  const sources = [...(opts.sources ?? [eventTickets()]), ...(provider?.test ? [demoTickets()] : [])];
  const actions = paymentActions({ provider, sources, baseUrl: opts.baseUrl });
  return definePlugin({
    name: PAYMENTS,
    version: "0.1.0",
    storage: paymentsStorage,
    menu: [{ group: "content", section: "Tickets", items: [{ href: `/admin/${PAYMENTS}`, label: "Orders" }] }],
    screen: paymentsScreen(actions.overview),
    actions: actions as unknown as Record<string, PluginAction>,
    publicRoute: paymentsPublicRoute,
  });
}

export { eventTickets } from "./event-tickets";
export { orderPath, ticketPath, TICKETS_PREFIX, WEBHOOK_PATH } from "./href";
export type { Offer, OfferSource, OfferType } from "./offer";
export type { PaymentProvider } from "./provider";
export { paymentsStorage, pluginStorage } from "./storage";
export { TicketForm } from "./ticket-form";
export { paymentsWebhook } from "./webhook";
