import { DEMO_PATH } from "./href";
import type { OfferSource } from "./offer";

/** Made-up tickets, to show how buying works (`/tickets/demo`). The plugin adds this source only with a test key. */
export function demoTickets(): OfferSource {
  return {
    kind: "demo",
    offer: async (_imprint, item) =>
      item === "demo"
        ? {
            title: "Demo",
            href: DEMO_PATH,
            closed: false,
            types: [
              { code: "regular", name: "Regular", priceCents: 2500 },
              { code: "low-income", name: "Low income", priceCents: 1500 },
            ],
            when: () => "",
            place: "",
          }
        : null,
  };
}
