import { z } from "zod";
import { assetSrc, WidgetTypeRegistry, type WidgetTypeDef } from "@imprint/content-core";
import { standardWidgets } from "@imprint/widgets-standard/schemas";

/**
 * The site's one domain widget: the gallery of sites made with Imprint
 * (/gemaakt-met). A card per site: screenshot, what it shows, the plugins it
 * runs and its theme, so the editor adds a site in the studio, not in code.
 */
export const ShowcaseConfig = z.object({
  title: z.string().optional(),
  items: z
    .array(
      z.object({
        name: z.string().min(1),
        /** One line: what kind of site it is. */
        tagline: z.string().default(""),
        /** What this site shows about Imprint (markdown). */
        markdown: z.string().default(""),
        /** Public address; empty for a site behind a login. */
        url: z.string().optional(),
        /** Screenshot: a library asset, a URL or a public/ path. */
        image: assetSrc().optional(),
        /** Plugin names as on the plugins page, e.g. "wiki". */
        plugins: z.array(z.string()).default([]),
        /** The site's theme in a few words (colours, type). */
        theme: z.string().default(""),
        status: z.enum(["live", "besloten", "in aanbouw"]).default("live"),
      })
    )
    .default([]),
});
export type ShowcaseConfig = z.infer<typeof ShowcaseConfig>;

export const siteWidgets = {
  showcase: { name: "showcase", label: "Gemaakt met Imprint", version: "1.0.0", help: "A gallery of sites: screenshot, description, plugins, theme and status per site.", configSchema: ShowcaseConfig },
} as const;

/**
 * The widgets this site offers (architecture.md §3): a deliberate, small
 * selection from the standard library plus its own gallery widget, and none
 * of MusicBrain's domain widgets. Schemas-only, so the ContentStore can
 * validate with it; the viewers pair up by name in ./components.tsx.
 */
export const widgetCatalog = [
  standardWidgets.hero,
  standardWidgets.text,
  standardWidgets.specs,
  standardWidgets.table,
  standardWidgets.accordion,
  standardWidgets.callout,
  standardWidgets.image,
  standardWidgets.album,
  standardWidgets.divider,
  standardWidgets.quote,
  standardWidgets.code,
  standardWidgets.mermaid,
  standardWidgets.v3model,
  standardWidgets.tabs,
  standardWidgets.cards,
  standardWidgets.buttons,
  standardWidgets.logos,
  standardWidgets.toc,
  standardWidgets.breadcrumb,
  standardWidgets.file,
  standardWidgets.pdf,
  standardWidgets.timeline,
  standardWidgets.mediatext,
  standardWidgets.people,
  standardWidgets.testimonial,
  standardWidgets.pricing,
  siteWidgets.showcase,
] as const;

export const widgetRegistry = widgetCatalog.reduce(
  // The catalogue is a heterogeneous tuple; each entry is a valid def on its own.
  (registry, def) => registry.register(def as WidgetTypeDef),
  new WidgetTypeRegistry()
);
