import type { PluginScreenProps } from "@imprint/runtime-admin";
import { LocalTime } from "@imprint/runtime-admin/admin";
import { MapIsland } from "@imprint/widgets-standard/map";
import type { Overview } from "./actions";
import { RemoveOffer } from "./remove-button";
import type { Offer } from "./store";

/**
 * `/admin/locaties`: the places visitors offered, on a map and in a list,
 * newest first. For editors: it shows names and email addresses.
 */
const th = "py-2 pr-4";
const td = "py-3 pr-4";

export const period = (o: Pick<Offer, "availableFrom" | "availableTo">) =>
  o.availableFrom && o.availableTo ? `${o.availableFrom} to ${o.availableTo}` : o.availableFrom ? `from ${o.availableFrom}` : o.availableTo ? `until ${o.availableTo}` : "not said";

/** Markdown would run what a visitor typed; a popup gets plain text. */
const plain = (s: string) => s.replace(/[\\`*_{}\[\]()#+\-.!<>|~]/g, "\\$&");

export function venuesScreen(overview: (admin: PluginScreenProps["admin"]) => Promise<Overview | null>) {
  return async function VenuesScreen({ admin, path, call }: PluginScreenProps) {
    if (path.length > 0) return null;
    const data = await overview(admin);
    if (!data) return <p className="text-sm text-muted">For editors only, with a database.</p>;
    const onMap = data.offers.filter((o) => o.lat !== null && o.lng !== null);

    return (
      <div className="space-y-6" data-wide="">
        <h1 className="text-2xl font-semibold">Offered places</h1>
        <p className="max-w-2xl text-sm text-muted">
          Places visitors offered for a meeting. An offer is removed by itself {data.retentionDays} days after it came in; remove it earlier when
          you no longer need it.
        </p>

        {data.offers.length === 0 ? (
          <p className="text-sm text-muted">There are no offers yet.</p>
        ) : (
          <>
            {onMap.length > 0 ? (
              <section aria-label="Map of the offers">
                <MapIsland
                  height={420}
                  zoom={9}
                  markers={onMap.map((o) => ({
                    lat: o.lat!,
                    lng: o.lng!,
                    label: o.place,
                    markdown: [plain(o.name), `Free: ${plain(period(o))}`, o.costs ? `Costs: ${plain(o.costs)}` : ""].filter(Boolean).join("  \n"),
                  }))}
                />
                {onMap.length < data.offers.length && (
                  <p className="mt-2 text-xs text-muted">{data.offers.length - onMap.length} without a point on the map: see the list.</p>
                )}
              </section>
            ) : (
              <p className="text-sm text-muted">None of the offers has a point on the map.</p>
            )}

            <section aria-label="Offers">
              <p className="text-sm text-muted">
                {data.offers.length} in all{data.offers.length >= data.limit ? ` (the newest ${data.limit})` : ""}.
              </p>
              <table className="mt-2 w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                    <th className={th}>Received</th>
                    <th className={th}>Place</th>
                    <th className={th}>From</th>
                    <th className={th}>Free</th>
                    <th className={th}>Costs</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody>
                  {data.offers.map((o) => (
                    <tr key={o.id} className="border-b border-line align-top">
                      <td className={td}>
                        <LocalTime at={o.createdAt} />
                      </td>
                      <td className={td}>
                        <span className="font-medium">{o.place}</span>
                        <div className="text-xs text-muted">
                          {[o.address, o.country].filter(Boolean).join(" · ")}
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
                        <div className="text-xs text-muted">form in {o.locale}</div>
                      </td>
                      <td className={td}>{period(o)}</td>
                      <td className={td}>{o.costs || "—"}</td>
                      <td className="py-3 text-right">
                        <RemoveOffer id={o.id} label={o.place} call={call} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    );
  };
}
