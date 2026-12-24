"use client";

import { useMemo, useState } from "react";
import { countryName, formatAddress } from "@imprint/content-core/address";
import type { PluginCall } from "@imprint/runtime-admin";
import { LocalTime } from "@imprint/runtime-admin/admin";
import { period, SORTS, sortOffers, stars, STATUS_LABEL, type SortKey } from "./labels";
import { RemoveOffer } from "./remove-button";
import { STATUSES, type Offer, type OfferStatus } from "./store";

const th = "py-2 pr-4";
const td = "py-3 pr-4";
const selectCls = "rounded-md border border-line bg-background px-2 py-1";

/** The offers as a list an editor can sort and narrow down; a click on the place opens it. */
export function OffersTable({ offers, base, call }: { offers: Offer[]; /** `/admin/locaties` */ base: string; call: PluginCall }) {
  const [sort, setSort] = useState<SortKey>("priority");
  const [only, setOnly] = useState<OfferStatus | "">("");
  const shown = useMemo(
    () =>
      sortOffers(
        only ? offers.filter((o) => o.status === only) : offers,
        sort,
        (code) => countryName(code, "en")
      ),
    [offers, sort, only]
  );

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <label>
          Sort by{" "}
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectCls}>
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Show{" "}
          <select value={only} onChange={(e) => setOnly(e.target.value as OfferStatus | "")} className={selectCls}>
            <option value="">every status</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]} ({offers.filter((o) => o.status === s).length})
              </option>
            ))}
          </select>
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No offers with this status.</p>
      ) : (
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className={th}>Received</th>
              <th className={th}>Place</th>
              <th className={th}>From</th>
              <th className={th}>Free</th>
              <th className={th}>Costs</th>
              <th className={th}>Status</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {shown.map((o) => (
              <tr key={o.id} className="border-b border-line align-top">
                <td className={td}>
                  <LocalTime at={o.createdAt} />
                </td>
                <td className={td}>
                  <a href={`${base}/${o.id}`} className="font-medium underline underline-offset-2">
                    {o.place}
                  </a>
                  <div className="text-xs text-muted">
                    {formatAddress(o, "en").join(" · ")}
                    {o.lat === null ? " · no point on the map" : ""}
                  </div>
                  {o.capacity !== null && <div className="text-xs text-muted">about {o.capacity} people</div>}
                  {o.remarks && <p className="mt-1 max-w-md whitespace-pre-wrap text-xs">{o.remarks}</p>}
                </td>
                <td className={td}>
                  {o.name}
                  <div className="text-xs">
                    <a href={`mailto:${o.email}`} className="underline underline-offset-2">
                      {o.email}
                    </a>
                  </div>
                  {o.phone && (
                    <div className="text-xs">
                      <a href={`tel:${o.phone.replace(/[^+0-9]/g, "")}`} className="underline underline-offset-2">
                        {o.phone}
                      </a>
                    </div>
                  )}
                  <div className="text-xs text-muted">form in {o.locale}</div>
                </td>
                <td className={td}>{period(o)}</td>
                <td className={td}>{o.costs || "—"}</td>
                <td className={td}>
                  {STATUS_LABEL[o.status] ?? o.status}
                  {o.priority > 0 && (
                    <span className="ml-1" aria-label={`priority ${o.priority} of 3`}>
                      {stars(o.priority)}
                    </span>
                  )}
                  {o.notes && <p className="mt-1 max-w-xs whitespace-pre-wrap text-xs text-muted">{o.notes.length > 160 ? `${o.notes.slice(0, 160)}…` : o.notes}</p>}
                </td>
                <td className="py-3 text-right">
                  <a href={`${base}/${o.id}`} className="mr-3 text-xs underline underline-offset-2">
                    Open
                  </a>
                  <RemoveOffer id={o.id} label={o.place} call={call} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
