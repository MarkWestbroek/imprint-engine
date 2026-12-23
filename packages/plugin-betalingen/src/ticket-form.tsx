"use client";

import { useEffect, useId, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { PlaceResult } from "./actions";
import { textsIn } from "./messages";
import { formatMoney } from "./money";
import type { OfferView } from "./service";

const inputCls = "mt-1 w-full rounded-md border border-line bg-background px-3 py-2 focus:border-accent focus:outline-none";

/**
 * The ticket sale on a prerendered page: what is left is asked in the
 * browser, so the page itself is the same for everyone. Shows nothing while
 * nothing is for sale (no key, no kinds, the event has begun).
 */
export function TicketForm({ kind, item, call, locale, termsHref, empty }: { kind: string; item: string; call?: PluginCall; locale: string; termsHref?: string; /** Said when nothing is for sale. */ empty?: string }) {
  const t = textsIn(locale);
  const id = useId();
  const [offer, setOffer] = useState<OfferView | null | undefined>(undefined);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => (call ? ((await call("betalingen", "offer", kind, item)) as OfferView | null) : null);
  useEffect(() => {
    let live = true;
    (call ? call("betalingen", "offer", kind, item) : Promise.resolve(null)).then(
      (view) => {
        if (!live) return;
        const found = view as OfferView | null;
        setOffer(found);
        const only = found?.types.length === 1 ? found.types[0]! : null;
        if (only && only.max > 0) setQuantities({ [only.code]: 1 });
      },
      () => undefined
    );
    return () => {
      live = false;
    };
  }, [call, kind, item]);

  if (!offer || !call) return empty && offer === null ? <p className="mt-4">{empty}</p> : null;
  const count = Object.values(quantities).reduce((a, b) => a + b, 0);
  const total = offer.types.reduce((sum, type) => sum + type.priceCents * (quantities[type.code] ?? 0), 0);
  const soldOut = offer.types.every((type) => type.max === 0);

  async function submit(form: FormData) {
    if (termsHref && !form.get("terms")) return setError(t.errors.terms);
    setBusy(true);
    setError(null);
    const input = { kind, item, locale, quantities, name: String(form.get("name") ?? ""), email: String(form.get("email") ?? "") };
    const result = (await call!("betalingen", "order", input, String(form.get("website") ?? "")).catch(() => ({ ok: false, error: "failed" }))) as PlaceResult;
    if (result.ok) return window.location.assign(result.url); // stays busy until the browser has left
    setError(t.errors[result.error]);
    if (result.error === "sold-out") {
      const fresh = await load().catch(() => null);
      setOffer(fresh);
      setQuantities((q) => Object.fromEntries((fresh?.types ?? []).map((type) => [type.code, Math.min(q[type.code] ?? 0, type.max)])));
    }
    setBusy(false);
  }

  return (
    <section aria-labelledby={`${id}-title`} className="mt-6 rounded-md border border-line p-5">
      <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight">
        {t.tickets}
      </h2>
      {offer.test && <p className="mt-2 rounded-md border border-line bg-surface px-3 py-2 text-sm">{t.test}</p>}
      {/* onSubmit, not a form action: React would clear the fields after an error. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit(new FormData(e.currentTarget));
        }}
        className="mt-3"
      >
        <ul className="divide-y divide-line">
          {offer.types.map((type) => (
            <li key={type.code} className="flex items-center justify-between gap-4 py-3">
              <label htmlFor={`${id}-${type.code}`}>
                <span className="font-semibold">{type.name}</span>
                <span className="block text-sm text-muted">{type.priceCents ? formatMoney(type.priceCents, locale) : t.free}</span>
              </label>
              {type.max === 0 ? (
                <span className="text-sm text-muted">{t.soldOut}</span>
              ) : (
                <select
                  id={`${id}-${type.code}`}
                  value={quantities[type.code] ?? 0}
                  onChange={(e) => setQuantities({ ...quantities, [type.code]: Number(e.target.value) })}
                  className="rounded-md border border-line bg-background px-3 py-2"
                >
                  {Array.from({ length: type.max + 1 }, (_, n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              )}
            </li>
          ))}
        </ul>
        {!soldOut && (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                {t.name}
                <input name="name" required maxLength={120} autoComplete="name" className={inputCls} />
              </label>
              <label className="block">
                {t.email}
                <input name="email" type="email" required maxLength={254} autoComplete="email" aria-describedby={`${id}-hint`} className={inputCls} />
                <span id={`${id}-hint`} className="mt-1 block text-sm text-muted">
                  {t.emailHint}
                </span>
              </label>
            </div>
            {/* Filled in by robots only. */}
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px" />
            {termsHref && (
              <label className="mt-4 flex items-start gap-2">
                <input name="terms" type="checkbox" className="mt-1.5" />
                <span>
                  {t.terms}{" "}
                  <a href={termsHref} target="_blank" className="text-accent underline">
                    {t.termsLink}
                  </a>
                </span>
              </label>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-lg" aria-live="polite">
                {t.total}: <strong>{formatMoney(total, locale)}</strong>
              </p>
              <button type="submit" disabled={busy || count === 0} className="rounded-full bg-accent px-6 py-2.5 font-semibold text-background hover:bg-accent-strong disabled:opacity-50">
                {busy ? t.busy : total > 0 || count === 0 ? t.pay : t.reserve}
              </button>
            </div>
            <p className="mt-3 text-sm text-muted">{t.privacy}</p>
          </>
        )}
        <p role="alert" className="mt-3 font-semibold empty:hidden">
          {error}
        </p>
      </form>
    </section>
  );
}
