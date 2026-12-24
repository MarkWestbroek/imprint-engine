"use client";

import { useId, useMemo, useSyncExternalStore } from "react";
import { countryOptions, type PostalAddress } from "@imprint/content-core/address";

export type AddressLabels = { line1: string; line2?: string; postalCode: string; city: string; country: string; chooseCountry: string };

/**
 * The fields of a postal address (content-core/address): street and number,
 * an optional second line, postal code, town and the country from the ISO
 * list, named in the reader's language. Controlled: the form that uses it
 * keeps the value, so a search can fill it in.
 */
export function AddressFields({
  value,
  onChange,
  labels,
  locale,
  preferred,
  countryRequired = false,
  inputClassName = "mt-1 w-full rounded-md border border-line bg-background px-3 py-2 focus:border-accent focus:outline-none",
}: {
  value: PostalAddress;
  onChange: (next: PostalAddress) => void;
  labels: AddressLabels;
  locale: string;
  /** Country codes to put first in the list. */
  preferred?: readonly string[];
  countryRequired?: boolean;
  inputClassName?: string;
}) {
  const id = useId();
  // The names come from the browser, after mounting: a server may spell or sort them differently.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const preferredKey = (preferred ?? []).join(",");
  const options = useMemo(() => (mounted ? countryOptions(locale, preferredKey ? preferredKey.split(",") : []) : []), [mounted, locale, preferredKey]);
  const nPreferred = preferredKey ? options.findIndex((o) => !preferredKey.split(",").includes(o.code)) : 0;

  const text = (key: "line1" | "line2" | "postalCode" | "city", label: string, maxLength: number, autoComplete: string) => (
    <div>
      <label htmlFor={`${id}-${key}`} className="block text-sm font-medium">
        {label}
      </label>
      <input id={`${id}-${key}`} name={key} value={value[key]} maxLength={maxLength} autoComplete={autoComplete} onChange={(e) => onChange({ ...value, [key]: e.target.value })} className={inputClassName} />
    </div>
  );

  return (
    <div className="space-y-5">
      {text("line1", labels.line1, 200, "address-line1")}
      {labels.line2 !== undefined && text("line2", labels.line2, 200, "address-line2")}
      <div className="grid gap-5 sm:grid-cols-3">
        {text("postalCode", labels.postalCode, 20, "postal-code")}
        {text("city", labels.city, 120, "address-level2")}
        <div>
          <label htmlFor={`${id}-country`} className="block text-sm font-medium">
            {labels.country}
          </label>
          <select id={`${id}-country`} name="country" value={value.country} required={countryRequired} autoComplete="country" onChange={(e) => onChange({ ...value, country: e.target.value })} className={inputClassName}>
            <option value="">{labels.chooseCountry}</option>
            {/* Before the names are there, the chosen country must still be an option. */}
            {options.length === 0 && value.country ? <option value={value.country}>{value.country}</option> : null}
            {nPreferred > 0 ? (
              <>
                {options.slice(0, nPreferred).map((o) => (
                  <option key={o.code} value={o.code}>
                    {o.name}
                  </option>
                ))}
                <option disabled>──────────</option>
                {options.slice(nPreferred).map((o) => (
                  <option key={o.code} value={o.code}>
                    {o.name}
                  </option>
                ))}
              </>
            ) : (
              options.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.name}
                </option>
              ))
            )}
          </select>
        </div>
      </div>
    </div>
  );
}
