import { WidgetTypeRegistry, type WidgetTypeDef } from "@imprint/content-core";
import { z } from "zod";
import { standardWidgets } from "@imprint/widgets-standard/schemas";

/** The home page widgets of the site (src/components/home-widgets.tsx), from the AGENDAAS-DESIGN design. */
const daasHero = {
  name: "daas-hero",
  label: "Agendaas: opening",
  version: "1.0.0",
  help: "De opening van de voorpagina: regeltje met schild, kop (de titel van de pagina), inleiding, twee knoppen, en rechts het kluwen dat één lijn en een stip wordt.",
  configSchema: z.object({
    eyebrow: z.string().optional(),
    title: z.string().min(1),
    lead: z.string().optional(),
    primaryLabel: z.string().optional(),
    primaryUrl: z.string().optional(),
    secondaryLabel: z.string().optional(),
    secondaryUrl: z.string().optional(),
  }),
};

const daasStappen = {
  name: "daas-stappen",
  label: "Agendaas: stappen",
  version: "1.0.0",
  help: "Een band over de volle breedte met een kop en genummerde stappen als kaarten. Met een anker kun je ernaar linken (#anker).",
  configSchema: z.object({
    title: z.string().min(1),
    anchor: z.string().regex(/^[a-z][a-z0-9-]*$/).optional(),
    items: z.array(z.object({ title: z.string().min(1), text: z.string().optional() })).default([]),
  }),
};

/** Must match the keys of ICONS in src/components/icons.tsx (no React here). */
const ICON = z.enum(["shield", "hash", "timer", "eye-off", "no-ads", "calendar", "arrow"]);

const daasPrivacy = {
  name: "daas-privacy",
  label: "Agendaas: privacy",
  version: "1.0.0",
  help: "De privacy-uitleg: kop, punten met een icoon, een voorbeeld van een deelnemerslink met het #-deel gemarkeerd, en een blok 'Binnenkort'.",
  configSchema: z.object({
    eyebrow: z.string().optional(),
    title: z.string().min(1),
    items: z.array(z.object({ icon: ICON, title: z.string().min(1), text: z.string().optional() })).default([]),
    linkLabel: z.string().optional(),
    linkBase: z.string().optional(),
    linkCode: z.string().optional(),
    linkHint: z.string().optional(),
    soonTitle: z.string().optional(),
    soonText: z.string().optional(),
  }),
};

/**
 * The widgets of agendaas.nl (architecture.md §3): a small selection from the
 * standard library for the pages around the prikker (home, uitleg, privacy).
 * The prikker itself is a plugin route, not a widget. Schemas only, so the
 * ContentStore can validate with it; the viewers pair up in ./components.tsx.
 */
export const widgetCatalog = [
  standardWidgets.hero,
  standardWidgets.text,
  standardWidgets.callout,
  standardWidgets.cards,
  standardWidgets.buttons,
  standardWidgets.accordion,
  standardWidgets.image,
  standardWidgets.mediatext,
  standardWidgets.divider,
  standardWidgets.quote,
  daasHero,
  daasStappen,
  daasPrivacy,
] as const;

export const widgetRegistry = widgetCatalog.reduce(
  // The catalogue is a heterogeneous tuple; each entry is a valid def on its own.
  (registry, def) => registry.register(def as WidgetTypeDef),
  new WidgetTypeRegistry()
);
