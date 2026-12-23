import { paymentsWebhook } from "@imprint/plugin-betalingen";
import { admin } from "@/lib/admin";

/** Mollie reports here that a payment changed; the status itself is asked at Mollie. */
export const POST = (request: Request) => paymentsWebhook(admin, request);
