import type { PluginScreenProps } from "@imprint/runtime-admin";
import { LocalTime } from "@imprint/runtime-admin/admin";
import { MapIsland } from "@imprint/widgets-standard/map";
import type { Overview } from "./actions";
import { period, stars, STATUS_LABEL } from "./labels";
import { OfferEditor } from "./offer-editor";
import { OffersTable } from "./offers-table";
import { VENUES } from "./storage";
import type { Offer } from "./store";

/**
 * `/admin/locaties`: the places visitors offered, on a map and in a list an
 * editor can sort; `/admin/locaties/<id>` opens one offer to read, correct
 * and keep notes on. For editors: it shows names and email addresses.
 */
const BASE = `/admin/${VENUES}`;

/** Markdown would run what a visitor typed; a popup gets plain text. */
const plain = (s: string) => s.replace(/[\\`*_{}\[\]()#+\-.!<>|~]/g, "\\$&");

type Sources = { overview: (admin: PluginScreenProps["admin"]) => Promise<Overview | null>; get: (admin: PluginScreenProps["admin"], id: number) => Promise<Offer | null> };

export function venuesScreen({ overview, get }: Sources) {
  return async function VenuesScreen({ admin, path, call }: PluginScreenProps) {
    if (path.length === 1 && /^\d{1,15}$/.test(path[0]!)) {
      const offer = await get(admin, Number(path[0]));
      if (!offer) return null;
      return (
        <div className="space-y-6">
          <p className="text-sm">
            <a href={BASE} className="underline underline-offset-2">
              ← All offered places
            </a>
          </p>
          <h1 className="text-2xl font-semibold">{offer.place}</h1>
          <p className="text-sm text-muted">
            Received <LocalTime at={offer.createdAt} />, form in {offer.locale}.
            {offer.updatedAt ? (
              <>
                {" "}
                Last changed <LocalTime at={offer.updatedAt} />
                {offer.updatedBy ? ` by ${offer.updatedBy}` : ""}.
              </>
            ) : null}
          </p>
          <OfferEditor offer={offer} base={BASE} call={call} />
        </div>
      );
    }
    if (path.length > 0) return null;
    const data = await overview(admin);
    if (!data) return <p className="text-sm text-muted">For editors only, with a database.</p>;
    const onMap = data.offers.filter((o) => o.lat !== null && o.lng !== null);

    return (
      <div className="space-y-6" data-wide="">
        <h1 className="text-2xl font-semibold">Offered places</h1>
        <p className="max-w-2xl text-sm text-muted">
          Places visitors offered for a meeting. Open one to correct it, set a status and a priority, or keep notes. An offer is removed by itself{" "}
          {data.retentionDays} days after it came in; remove it earlier when you no longer need it.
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
                    markdown: [plain(o.name), `Free: ${plain(period(o))}`, o.costs ? `Costs: ${plain(o.costs)}` : "", `${STATUS_LABEL[o.status] ?? plain(o.status)}${o.priority > 0 ? ` ${stars(o.priority)}` : ""}`].filter(Boolean).join("  \n"),
                    links: [{ label: "Open", href: `${BASE}/${o.id}` }],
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
              <OffersTable offers={data.offers} base={BASE} call={call} />
            </section>
          </>
        )}
      </div>
    );
  };
}

export { period };
