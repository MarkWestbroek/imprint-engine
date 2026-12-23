import { amountValue, parsePrice } from "./money";
import type { NewPayment, Payment, PaymentProvider, PaymentStatus } from "./provider";

/** Mollie's payments API (https://docs.mollie.com/reference/create-payment), over plain HTTP: two calls need no SDK. */
const API = "https://api.mollie.com/v2/payments";

/** The languages of Mollie's payment page; it has no Bulgarian. */
const LOCALES: Record<string, string> = { en: "en_GB", nl: "nl_NL", fr: "fr_FR", de: "de_DE", es: "es_ES", it: "it_IT", pl: "pl_PL", pt: "pt_PT" };

/**
 * Only methods that are settled within the hour or so that tickets are held:
 * a bank transfer stays open for twelve days and Klarna for two. Mollie shows
 * those of these that the account has switched on.
 */
const METHODS = ["ideal", "bancontact", "belfius", "kbc", "creditcard", "eps", "applepay", "paypal"];

/** "pending" and "authorized" are on their way: nothing to do yet. */
const STATUS: Record<string, PaymentStatus> = { open: "open", pending: "open", authorized: "open", paid: "paid", canceled: "canceled", expired: "expired", failed: "failed" };

type MolliePayment = {
  id: string;
  mode: string;
  status: string;
  amount: { currency: string; value: string };
  metadata?: { site?: string; ref?: string } | null;
  _links?: { checkout?: { href: string } };
};

export function mollieProvider(apiKey: string, fetcher: typeof fetch = fetch): PaymentProvider {
  if (!/^(test|live)_\w+$/.test(apiKey)) throw new Error("The Mollie API key must start with test_ or live_");

  async function call(url: string, body?: unknown): Promise<MolliePayment | null> {
    const res = await fetcher(url, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${apiKey}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 404 && !body) return null;
    const json = (await res.json().catch(() => null)) as (MolliePayment & { detail?: string }) | null;
    if (!res.ok || !json) throw new Error(`Mollie answered ${res.status}${json?.detail ? `: ${json.detail}` : ""}`);
    return json;
  }

  return {
    name: "mollie",
    test: apiKey.startsWith("test_"),

    async create(p: NewPayment) {
      const made = await call(API, {
        amount: { currency: "EUR", value: amountValue(p.amountCents) },
        description: p.description.slice(0, 255),
        redirectUrl: p.returnUrl,
        ...(p.webhookUrl ? { webhookUrl: p.webhookUrl } : {}),
        locale: LOCALES[p.locale] ?? "en_GB",
        method: METHODS,
        metadata: { site: p.site, ref: p.ref },
      });
      const checkoutUrl = made?._links?.checkout?.href;
      if (!made || !checkoutUrl) throw new Error("Mollie gave no payment page");
      return { id: made.id, checkoutUrl };
    },

    async get(id: string): Promise<Payment | null> {
      if (!/^tr_\w{1,60}$/.test(id)) return null;
      const p = await call(`${API}/${id}`);
      if (!p) return null;
      return {
        id: p.id,
        status: STATUS[p.status] ?? "open",
        amountCents: parsePrice(p.amount.value) ?? -1,
        currency: p.amount.currency,
        test: p.mode === "test",
        site: p.metadata?.site ?? "",
        ref: p.metadata?.ref ?? "",
      };
    },
  };
}
