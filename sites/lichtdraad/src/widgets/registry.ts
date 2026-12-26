import { assetSrc, WidgetTypeRegistry, type WidgetTypeDef } from "@imprint/content-core";
import { z } from "zod";
import { standardWidgets } from "@imprint/widgets-standard/schemas";

const link = z
  .string()
  .refine((v) => v.startsWith("/") || v.startsWith("#") || /^https?:\/\//.test(v), "Use an http(s) URL or a path starting with /")
  .optional();

const OpeningConfig = z.object({
  titel: z.string().min(1),
  tekst: z.string().optional(),
  beeld: assetSrc(["image"]),
  /** What the picture shows, for who cannot see it. */
  alt: z.string().optional(),
  knop: z.string().default("Kijk en luister"),
  url: link,
  /** At the top of the page: slide the picture under the site's header. */
  onderKop: z.boolean().default(true),
});
export type OpeningConfig = z.infer<typeof OpeningConfig>;

const FilmSchema = z.object({
  titel: z.string().min(1),
  /** The small line under the title, such as "Film, 1 minuut 58". */
  soort: z.string().optional(),
  tekst: z.string().optional(),
  beeld: assetSrc(["image"]),
  alt: z.string().optional(),
  knop: z.string().default("Kijk de film"),
  url: link,
});
export type Film = z.infer<typeof FilmSchema>;

const LiedjesConfig = z.object({
  titel: z.string().default("Zelf zingen"),
  tekst: z.string().optional(),
  liedjes: z.array(z.object({ titel: z.string().min(1), url: link, noot: z.string().optional() })).default([]),
});
export type LiedjesConfig = z.infer<typeof LiedjesConfig>;

/** This site's own widgets (src/components/draad.tsx). */
const opening = {
  name: "opening",
  label: "Opening",
  version: "1.0.0",
  help: "Een filmbeeld over de volle breedte, met de titel en een knop. Bedoeld als eerste widget van een pagina.",
  configSchema: OpeningConfig,
};
const draad = {
  name: "draad",
  label: "De draad",
  version: "1.0.0",
  help: "Films onder elkaar, het beeld om en om links en rechts, met de lichtdraad ertussendoor. De draad tekent zichzelf.",
  configSchema: z.object({ films: z.array(FilmSchema).default([]) }),
};
const liedjes = {
  name: "liedjes",
  label: "Liedjes",
  version: "1.0.0",
  help: "Een donkere strook met de liedjes. Zonder URL is een liedje geen link; de noot staat er dan achter, bijvoorbeeld dat de film nog komt.",
  configSchema: LiedjesConfig,
};

/**
 * The widgets this site offers (architecture.md §3): the opening, the thread and the songs, and a
 * selection from the standard library for the pages behind it. Schemas-only,
 * so the ContentStore can validate with it; the viewers pair up by name in
 * ./components.tsx.
 */
export const widgetCatalog = [
  standardWidgets.hero,
  standardWidgets.text,
  standardWidgets.table,
  standardWidgets.accordion,
  standardWidgets.callout,
  standardWidgets.image,
  standardWidgets.gallery,
  standardWidgets.carousel,
  standardWidgets.album,
  standardWidgets.video,
  standardWidgets.audio,
  standardWidgets.score,
  standardWidgets.divider,
  standardWidgets.quote,
  standardWidgets.tabs,
  standardWidgets.cards,
  standardWidgets.buttons,
  standardWidgets.toc,
  standardWidgets.breadcrumb,
  standardWidgets.file,
  standardWidgets.pdf,
  standardWidgets.timeline,
  standardWidgets.mediatext,
  standardWidgets.people,
  standardWidgets.embed,
  opening,
  draad,
  liedjes,
] as const;

export const widgetRegistry = widgetCatalog.reduce(
  // The catalogue is a heterogeneous tuple; each entry is a valid def on its own.
  (registry, def) => registry.register(def as WidgetTypeDef),
  new WidgetTypeRegistry()
);
