"use client";

import { useId, useRef, useState } from "react";
import { addressFromOsm, emptyAddress, type OsmAddress, type PostalAddress } from "@imprint/content-core/address";
import type { PluginCall } from "@imprint/runtime-admin";
import { AddressFields } from "@imprint/widgets-standard/address";
import { MapIsland } from "@imprint/widgets-standard/map";
import type { SendResult } from "./actions";
import { textsIn } from "./messages";

const inputCls = "mt-1 w-full rounded-md border border-line bg-background px-3 py-2 focus:border-accent focus:outline-none";
type Point = { lat: number; lng: number };
type Hit = Point & { label: string; address: PostalAddress };

/**
 * The form with which a visitor offers a place for a meeting: who, where
 * (an address, and a point found by searching or by a click on the map),
 * when it is free and what it costs. Shows nothing without the site's
 * dispatcher. The search asks OpenStreetMap's Nominatim from the browser,
 * only when the visitor presses the button; what it finds fills the address
 * fields (content-core/address), which the visitor can still correct.
 */
export function VenueOfferForm({
  call,
  locale,
  center = { lat: 49.5, lng: 10 },
  zoom = 4,
  preferredCountries,
}: {
  call?: PluginCall;
  locale: string;
  /** Where the empty map looks. */
  center?: Point;
  zoom?: number;
  /** Country codes to put first in the list (the countries of a tour). */
  preferredCountries?: readonly string[];
}) {
  const t = textsIn(locale);
  const id = useId();
  const opened = useRef(Date.now());
  const [point, setPoint] = useState<Point | null>(null);
  const [view, setView] = useState<Point | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [address, setAddress] = useState<PostalAddress>(emptyAddress);
  /** What the last search filled in: only that, or an empty field, is overwritten by the next. */
  const filled = useRef<PostalAddress>(emptyAddress);

  if (!call) return null;
  if (done) {
    return (
      <div role="status" className="mt-4 rounded-xl border border-line bg-surface p-5">
        <p className="text-lg font-semibold">{t.thanksTitle}</p>
        <p className="mt-2">{t.thanks}</p>
        <button
          type="button"
          className="mt-4 underline underline-offset-2"
          onClick={() => {
            opened.current = Date.now();
            setPoint(null);
            setAddress(emptyAddress);
            filled.current = emptyAddress;
            setHits(null);
            setQuery("");
            setDone(false);
          }}
        >
          {t.another}
        </button>
      </div>
    );
  }

  async function search() {
    const q = query.trim();
    if (q.length < 3) return;
    setSearching(true);
    setSearchNote(null);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=${encodeURIComponent(locale)}&q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error(String(res.status));
      const found = ((await res.json()) as { lat: string; lon: string; display_name: string; address?: OsmAddress }[])
        .map((r) => ({ lat: Number(r.lat), lng: Number(r.lon), label: r.display_name, address: addressFromOsm(r.address) }))
        .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng))
        // The same address is often found more than once (a square and its street).
        .filter((r, i, all) => all.findIndex((o) => o.label === r.label) === i);
      setHits(found);
      if (found.length === 0) setSearchNote(t.searchNone);
      else if (found.length === 1) choose(found[0]!);
    } catch {
      setHits(null);
      setSearchNote(t.searchFailed);
    }
    setSearching(false);
  }

  function choose(hit: Hit) {
    setPoint({ lat: hit.lat, lng: hit.lng });
    setView({ lat: hit.lat, lng: hit.lng });
    // The found address fills what the visitor left empty or what an earlier search put there.
    const before = filled.current;
    filled.current = hit.address;
    setAddress((now) => {
      const next = { ...now };
      for (const key of ["line1", "postalCode", "city", "country"] as const) if (!now[key].trim() || now[key] === before[key]) next[key] = hit.address[key];
      return next;
    });
  }

  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    const capacity = String(form.get("capacity") ?? "").trim();
    const input = {
      locale,
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      place: String(form.get("place") ?? ""),
      ...address,
      lat: point?.lat,
      lng: point?.lng,
      availableFrom: String(form.get("from") ?? ""),
      availableTo: String(form.get("to") ?? ""),
      capacity: capacity === "" ? undefined : Number(capacity),
      costs: String(form.get("costs") ?? ""),
      remarks: String(form.get("remarks") ?? ""),
      consent: form.get("consent") === "on",
    };
    const result = (await call!("locaties", "send", input, String(form.get("website") ?? ""), Date.now() - opened.current).catch(() => ({ ok: false, error: "failed" }))) as SendResult;
    setBusy(false);
    if (result.ok) return setDone(true);
    setError(t.errors[result.error]);
  }

  const field = (name: string, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="block text-sm font-medium">
        {label}
      </label>
      <input id={`${id}-${name}`} name={name} className={inputCls} aria-describedby={hint ? `${id}-${name}-hint` : undefined} {...extra} />
      {hint && (
        <p id={`${id}-${name}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );

  return (
    <form
      className="mt-4 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit(new FormData(e.currentTarget));
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", t.name, { required: true, maxLength: 120, autoComplete: "name" })}
        {field("email", t.email, { required: true, type: "email", maxLength: 254, autoComplete: "email" }, t.emailHint)}
      </div>
      {field("phone", t.phone, { type: "tel", maxLength: 40, autoComplete: "tel" }, t.phoneHint)}
      {field("place", t.place, { required: true, maxLength: 200 }, t.placeHint)}

      <fieldset className="rounded-xl border border-line p-4">
        <legend className="px-1 text-sm font-medium">{t.mapTitle}</legend>
        <p className="text-sm text-muted">{t.mapHint}</p>
        <div className="mt-3 flex gap-2">
          <input
            aria-label={t.search}
            placeholder={t.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void search();
              }
            }}
            className="w-full rounded-md border border-line bg-background px-3 py-2 focus:border-accent focus:outline-none"
          />
          <button type="button" onClick={() => void search()} disabled={searching} className="shrink-0 rounded-md border border-line px-4 py-2 font-medium hover:border-accent disabled:opacity-50">
            {searching ? t.searching : t.searchButton}
          </button>
        </div>
        {searchNote && (
          <p role="status" className="mt-2 text-sm">
            {searchNote}
          </p>
        )}
        {hits && hits.length > 1 && (
          <ul className="mt-2 space-y-1 text-sm">
            {hits.map((hit) => (
              <li key={`${hit.lat},${hit.lng}`}>
                <button type="button" onClick={() => choose(hit)} className="text-left underline underline-offset-2">
                  {hit.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3">
          <MapIsland
            height={320}
            zoom={point ? 13 : zoom}
            center={view ?? center}
            markers={point ? [point] : []}
            labels={{ zoomIn: t.zoomIn, zoomOut: t.zoomOut }}
            onPick={(p) => setPoint({ lat: p.lat, lng: p.lng })}
          />
        </div>
        {point && (
          <p className="mt-2 text-sm">
            {t.picked} {point.lat.toFixed(4)}, {point.lng.toFixed(4)}{" "}
            <button type="button" onClick={() => setPoint(null)} className="ml-2 underline underline-offset-2">
              {t.clearPoint}
            </button>
          </p>
        )}
        <div className="mt-5">
          <AddressFields
            value={address}
            onChange={setAddress}
            locale={locale}
            preferred={preferredCountries}
            countryRequired
            labels={{ line1: t.line1, postalCode: t.postalCode, city: t.city, country: t.country, chooseCountry: t.chooseCountry }}
            inputClassName={inputCls}
          />
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-3">
        {field("from", t.from, { type: "date" })}
        {field("to", t.to, { type: "date" })}
        {field("capacity", t.capacity, { type: "number", min: 1, max: 100000, inputMode: "numeric" })}
      </div>
      {field("costs", t.costs, { maxLength: 500 }, t.costsHint)}
      <div>
        <label htmlFor={`${id}-remarks`} className="block text-sm font-medium">
          {t.remarks}
        </label>
        <textarea id={`${id}-remarks`} name="remarks" rows={4} maxLength={2000} className={inputCls} />
      </div>
      {/* Not for people: a machine that fills in every field gives itself away. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>{t.consent}</span>
      </label>
      {error && (
        <p role="alert" className="font-medium text-red-600">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="rounded-md bg-accent px-5 py-2.5 font-semibold text-background disabled:opacity-60">
        {busy ? t.sending : t.send}
      </button>
    </form>
  );
}
