import { runPluginAction, type AdminContext } from "@imprint/runtime-admin";
import { PAYMENTS } from "./storage";

/**
 * The site's `POST /api/payments/webhook`: Mollie sends only an id. An
 * unknown id gets a 200 too (it tells a stranger nothing); a 500 makes Mollie
 * report again later, up to ten times in 26 hours.
 */
export async function paymentsWebhook(admin: AdminContext, request: Request): Promise<Response> {
  const id = await request.formData().then((f) => f.get("id"), () => null);
  if (typeof id !== "string" || !id) return new Response("no id", { status: 400 });
  try {
    await runPluginAction(admin, PAYMENTS, "webhook", [id]);
    return new Response("ok");
  } catch (err) {
    console.error("betalingen: webhook failed", err);
    return new Response("try again", { status: 500 });
  }
}
