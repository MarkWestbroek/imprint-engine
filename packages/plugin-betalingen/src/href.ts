/** Addresses of the plugin's pages (browser-safe). The secret travels as `token`, which the web server keeps out of its log (deploy/vps/Caddyfile.snippet). */
export const TICKETS_PREFIX = "tickets";
export const orderPath = (token: string, prefix = "") => `${prefix}/${TICKETS_PREFIX}/order?token=${token}`;
export const ticketPath = (code: string, prefix = "") => `${prefix}/${TICKETS_PREFIX}/ticket?token=${code}`;
/** Where the payment service reports; the site has the route. */
export const WEBHOOK_PATH = "/api/payments/webhook";
