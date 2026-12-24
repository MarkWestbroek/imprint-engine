import { definePlugin, type ImprintPlugin, type PluginAction } from "@imprint/runtime-admin";
import { venueActions } from "./actions";
import { venuesScreen } from "./admin-screen";
import { VENUES, venuesStorage } from "./storage";

/**
 * @imprint/plugin-locaties — visitors offer a place for a meeting
 * (design/locatie-aanmeldingen.md): where it is (an address and a point on
 * the map), when it is free and what it costs. The organisers see the offers
 * on a map and in a list under /admin/locaties.
 *
 * A site switches it on with `plugins: [locatiesPlugin()]` (Postgres) and
 * puts `VenueOfferForm` on a page, handing it its plugin dispatcher. Offers
 * are personal data: an own table, removable, gone by themselves after a year.
 */
export function locatiesPlugin(): ImprintPlugin {
  const actions = venueActions();
  return definePlugin({
    name: VENUES,
    version: "0.1.0",
    storage: venuesStorage,
    menu: [{ group: "content", section: "Agenda", items: [{ href: `/admin/${VENUES}`, label: "Offered places" }] }],
    screen: venuesScreen({ overview: actions.overview, get: actions.get }),
    actions: actions as unknown as Record<string, PluginAction>,
  });
}

export { VenueOfferForm } from "./offer-form";
export { venueTexts } from "./messages";
export { pluginStorage, venuesStorage } from "./storage";
