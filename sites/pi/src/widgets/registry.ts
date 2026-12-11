import { assetSrc, WidgetTypeRegistry, type WidgetTypeDef } from "@imprint/content-core";
import { z } from "zod";
import { standardWidgets } from "@imprint/widgets-standard/schemas";

/**
 * The opening of the home page (src/components/opening.tsx): a wide photo,
 * and below it the heading, one line and one button.
 */
const opening = {
  name: "opening",
  label: "Opening (voorpagina)",
  version: "1.0.0",
  help: "De opening van de voorpagina: een brede foto over de hele breedte, daaronder op een zandkleurige band de kop (de titel van de pagina), één regel en één knop.",
  configSchema: z.object({
    kop: z.string().min(1),
    tekst: z.string().optional(),
    knopLabel: z.string().optional(),
    knopUrl: z.string().optional(),
    beeld: assetSrc().optional(),
    beeldAlt: z.string().optional(),
  }),
};

/**
 * A contact form (src/components/contact-form.tsx): the message is mailed to
 * the owner (CONTACT_TO on the server), so no address has to be on the site.
 */
const contact = {
  name: "contact",
  label: "Contactformulier",
  version: "1.0.0",
  help: "Naam, e-mailadres en bericht; komt per mail bij de eigenaar van de site aan. Het adres staat nergens op de pagina. Labels en meldingen in het Nederlands of het Engels.",
  configSchema: z.object({
    title: z.string().default("Contact"),
    /** Markdown above the form. */
    intro: z.string().optional(),
    /** The id to link to, as in a button to "#contact". */
    anker: z
      .string()
      .regex(/^[a-z][a-z0-9-]*$/)
      .default("contact"),
    /** The language of the labels and messages; the section is marked with it (`lang`). */
    taal: z.enum(["nl", "en"]).default("nl"),
  }),
};

/**
 * The widgets this site offers (architecture.md §3): the opening, the contact
 * form and a selection from the standard library. Schemas-only, so the
 * ContentStore can validate with it; the viewers pair up by name in
 * ./components.tsx.
 */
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
  standardWidgets.tabs,
  standardWidgets.cards,
  standardWidgets.buttons,
  standardWidgets.toc,
  standardWidgets.timeline,
  standardWidgets.mediatext,
  standardWidgets.testimonial,
  standardWidgets.embed,
  opening,
  contact,
] as const;

export const widgetRegistry = widgetCatalog.reduce(
  // The catalogue is a heterogeneous tuple; each entry is a valid def on its own.
  (registry, def) => registry.register(def as WidgetTypeDef),
  new WidgetTypeRegistry()
);
