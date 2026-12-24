"use client";

import { useState } from "react";
import { isCountryCode, type PostalAddress } from "@imprint/content-core/address";
import type { PluginCall } from "@imprint/runtime-admin";
import { AddressFields } from "@imprint/widgets-standard/address";
import { MapIsland } from "@imprint/widgets-standard/map";
import type { SaveResult } from "./actions";
import { STATUS_LABEL } from "./labels";
import { textsIn } from "./messages";
import { RemoveOffer } from "./remove-button";
import { MAX_PRIORITY, STATUSES, type Offer, type OfferStatus } from "./store";

const inputCls = "mt-1 w-full rounded-md border border-line bg-background px-3 py-2 focus:border-accent focus:outline-none";
const PRIORITY_LABEL = ["None", "★ Low", "★★ Middle", "★★★ High"];

/**
 * One offer, for an editor: the organisers' own administration (status,
 * priority, notes) first, then what the visitor sent, which can be corrected.
 */
export function OfferEditor({ offer, base, call }: { offer: Offer; /** `/admin/locaties` */ base: string; call: PluginCall }) {
  const errors = textsIn("en").errors;
  const [status, setStatus] = useState<OfferStatus>(offer.status);
  const [priority, setPriority] = useState(offer.priority);
  const [notes, setNotes] = useState(offer.notes);
  const [text, setText] = useState({
    name: offer.name,
    email: offer.email,
    phone: offer.phone,
    place: offer.place,
    availableFrom: offer.availableFrom,
    availableTo: offer.availableTo,
    capacity: offer.capacity === null ? "" : String(offer.capacity),
    costs: offer.costs,
    remarks: offer.remarks,
  });
  // An offer from the first version has a country name as typed: the editor chooses the country once.
  const legacyCountry = isCountryCode(offer.country) ? "" : offer.country;
  const [address, setAddress] = useState<PostalAddress>({ line1: offer.line1, line2: offer.line2, postalCode: offer.postalCode, city: offer.city, country: legacyCountry ? "" : offer.country });
  const [point, setPoint] = useState(offer.lat !== null && offer.lng !== null ? { lat: offer.lat, lng: offer.lng } : null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);
    const input = { ...text, ...address, capacity: text.capacity.trim() === "" ? undefined : Number(text.capacity), lat: point?.lat, lng: point?.lng, status, priority, notes };
    const result = (await call("locaties", "update", offer.id, input).catch(() => ({ ok: false, error: "failed" }))) as SaveResult;
    setBusy(false);
    setMessage(result.ok ? { ok: true, text: "Saved." } : { ok: false, text: errors[result.error] });
  }

  const field = (key: keyof typeof text, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-medium">
      {label}
      <input value={text[key]} onChange={(e) => setText({ ...text, [key]: e.target.value })} className={inputCls} {...extra} />
    </label>
  );

  return (
    <form
      className="max-w-3xl space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <section className="space-y-5 rounded-xl border border-line p-4" aria-label="Administration">
        <h2 className="text-lg font-semibold">Your administration</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value as OfferStatus)} className={inputCls}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Priority
            <select value={priority} onChange={(e) => setPriority(Number(e.target.value))} className={inputCls}>
              {PRIORITY_LABEL.slice(0, MAX_PRIORITY + 1).map((label, i) => (
                <option key={label} value={i}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm font-medium">
          Notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={6} maxLength={5000} className={inputCls} placeholder="Who called or mailed, when, and what was agreed." />
        </label>
        <p className="text-xs text-muted">Only editors see this. It is removed together with the offer.</p>
      </section>

      <section className="space-y-5" aria-label="The offer">
        <h2 className="text-lg font-semibold">The offer</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          {field("name", "Name", { required: true, maxLength: 120 })}
          {field("email", "Email address", { required: true, type: "email", maxLength: 254 })}
          {field("phone", "Phone number", { type: "tel", maxLength: 40 })}
        </div>
        {field("place", "Name of the place", { required: true, maxLength: 200 })}
        {legacyCountry && (
          <p className="text-sm">
            The visitor typed the country as “{legacyCountry}”. Choose it from the list below; check the address lines too.
          </p>
        )}
        <AddressFields value={address} onChange={setAddress} locale="en" countryRequired labels={{ line1: "Street and number", line2: "Second address line", postalCode: "Postal code", city: "Town", country: "Country", chooseCountry: "Choose a country" }} inputClassName={inputCls} />
        <div>
          <p className="text-sm font-medium">Point on the map</p>
          <p className="text-sm text-muted">Click on the map to move the point.</p>
          <div className="mt-2">
            <MapIsland height={320} zoom={point ? 13 : 4} center={point ?? { lat: 49.5, lng: 10 }} markers={point ? [point] : []} onPick={(p) => setPoint({ lat: p.lat, lng: p.lng })} />
          </div>
          {point ? (
            <p className="mt-2 text-sm">
              {point.lat.toFixed(4)}, {point.lng.toFixed(4)}{" "}
              <button type="button" onClick={() => setPoint(null)} className="ml-2 underline underline-offset-2">
                Remove the point
              </button>
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">No point on the map.</p>
          )}
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {field("availableFrom", "Available from", { type: "date" })}
          {field("availableTo", "until", { type: "date" })}
          {field("capacity", "People, roughly", { type: "number", min: 1, max: 100000 })}
        </div>
        {field("costs", "Costs", { maxLength: 500 })}
        <label className="block text-sm font-medium">
          What the visitor added
          <textarea value={text.remarks} onChange={(e) => setText({ ...text, remarks: e.target.value })} rows={4} maxLength={2000} className={inputCls} />
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className="rounded-md bg-accent px-5 py-2.5 font-semibold text-background disabled:opacity-60">
          {busy ? "Saving…" : "Save"}
        </button>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm" : "text-sm font-medium text-red-600"}>
            {message.text}
          </p>
        )}
        <span className="ml-auto">
          <RemoveOffer id={offer.id} label={offer.place} call={call} after={base} />
        </span>
      </div>
    </form>
  );
}
