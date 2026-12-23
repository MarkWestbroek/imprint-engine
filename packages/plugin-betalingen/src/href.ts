/** Addresses of the plugin's pages (browser-safe). The secret travels as `token`, which the web server keeps out of its log (deploy/vps/Caddyfile.snippet). */
export const TICKETS_PREFIX = "tickets";
export const orderPath = (token: string, prefix = "") => `${prefix}/${TICKETS_PREFIX}/order?token=${token}`;
export const ticketPath = (code: string, prefix = "") => `${prefix}/${TICKETS_PREFIX}/ticket?token=${code}`;
/** A trial purchase with a test key; linked from nowhere. */
export const DEMO_PATH = `/${TICKETS_PREFIX}/demo`;
/** Where the payment service reports; the site has the route. */
export const WEBHOOK_PATH = "/api/payments/webhook";
