import { assetSrc, WidgetTypeRegistry, type WidgetTypeDef } from "@imprint/content-core";
import { eventsWidgets } from "@imprint/plugin-events";
import { standardWidgets } from "@imprint/widgets-standard/schemas";
import { z } from "zod";

/** The opening of the home page (src/components/opening.tsx). */
const opening = {
  name: "opening",
  label: "Opening (home page)",
  version: "1.0.0",
  help: "The top of the home page: the heading (the page's title), a line above it, one sentence and one button, on a dark band, with an optional portrait.",
  configSchema: z.object({
    eyebrow: z.string().optional(),
    heading: z.string().min(1),
    text: z.string().optional(),
    buttonLabel: z.string().optional(),
    buttonUrl: z.string().optional(),
    /** A portrait beside the text, from the media library (or a URL). */
    image: assetSrc().optional(),
    imageAlt: z.string().optional(),
  }),
};

/** The form with which a visitor offers a place for a meeting (plugin-locaties). */
const venueOffer = {
  name: "venue-offer",
  label: "Offer a place (form)",
  version: "1.0.0",
  help: "A form for visitors who know or have a place for a meeting: who, where (with a map), when it is free and what it costs. The offers are under Agenda → Offered places in the admin.",
  configSchema: z.object({
    title: z.string().optional(),
  }),
};

/** The widgets this site offers: the opening, the agenda with its map, and a selection from the standard library. */
export const widgetCatalog = [
  standardWidgets.hero,
  standardWidgets.text,
  standardWidgets.accordion,
  standardWidgets.callout,
  standardWidgets.image,
  standardWidgets.gallery,
  standardWidgets.video,
  standardWidgets.divider,
  standardWidgets.quote,
  standardWidgets.cards,
  standardWidgets.buttons,
  standardWidgets.mediatext,
  standardWidgets.testimonial,
  standardWidgets.embed,
  ...eventsWidgets,
  opening,
  venueOffer,
] as const;

export const widgetRegistry = widgetCatalog.reduce(
  // The catalogue is a heterogeneous tuple; each entry is a valid def on its own.
  (registry, def) => registry.register(def as WidgetTypeDef),
  new WidgetTypeRegistry()
);
