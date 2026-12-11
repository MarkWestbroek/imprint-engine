import { z } from "zod";
import { assetSrc, WidgetTypeRegistry, type WidgetTypeDef } from "@imprint/content-core";
import { standardWidgets } from "@imprint/widgets-standard/schemas";

/**
 * The site's first domain widget: the gallery of sites made with Imprint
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

/**
 * The plugin catalogue (/plugins): a card per plugin. `name` is the plugin's
 * short name ("wiki") and the card's anchor, so the gallery's plugin tags
 * link to it; `sites` are names as in the gallery.
 */
export const PluginCatalogConfig = z.object({
  title: z.string().optional(),
  /** One line under the title, e.g. what this group of plugins is for. */
  intro: z.string().optional(),
  items: z
    .array(
      z.object({
        /** The plugin's short name, as in `plugins:` and the package: "wiki" for @imprint/plugin-wiki. */
        name: z.string().regex(/^[a-z][a-z0-9-]*$/),
        /** The name a visitor reads, e.g. "Wiki's". */
        title: z.string().min(1),
        /** One line: what it adds to a site. */
        tagline: z.string().default(""),
        /** What it does (markdown). */
        markdown: z.string().default(""),
        /** What comes along: content types, widgets, pages, admin screens. */
        brings: z.array(z.string()).default([]),
        /** The plugin at work: a library asset, a URL or a public/ path. Opens full size on click. */
        image: assetSrc().optional(),
        /** What the picture shows, for who cannot see it. */
        imageAlt: z.string().default(""),
        /**
         * The sites that run it, by their name in the gallery; empty = not on
         * a live site yet. With a url the name links to the place on that site
         * where the plugin is at work, without one to the gallery.
         */
        sites: z.array(z.object({ name: z.string().min(1), url: z.string().optional() })).default([]),
        /** Where the code is, e.g. the package's folder on GitHub. */
        source: z.string().optional(),
        /** Where to try it yourself: a place on the demo site (demo.imprint-engine.nl). */
        tryUrl: z.string().optional(),
      })
    )
    .default([]),
});
export type PluginCatalogConfig = z.infer<typeof PluginCatalogConfig>;

/**
 * The widget catalogue (/widgets): the standard library itself, read from
 * `standardWidgets` when the page is built. Nothing to keep up per widget,
 * so the config only holds the texts around it.
 */
export const WidgetCatalogConfig = z.object({
  title: z.string().optional(),
  intro: z.string().optional(),
  /** Widget names to leave out, e.g. "v3model". */
  exclude: z.array(z.string()).default([]),
  /** The fixed texts, in the language of the page. */
  fieldsLabel: z.string().default("Velden"),
  requiredLabel: z.string().default("verplicht"),
  noExampleLabel: z.string().default("Geen voorbeeld op deze pagina."),
});
export type WidgetCatalogConfig = z.infer<typeof WidgetCatalogConfig>;

export const siteWidgets = {
  showcase: { name: "showcase", label: "Gemaakt met Imprint", version: "1.0.0", help: "A gallery of sites: screenshot, description, plugins, theme and status per site.", configSchema: ShowcaseConfig },
  plugins: { name: "plugins", label: "Plugincatalogus", version: "1.0.0", help: "A card per plugin: what it adds, what comes along, and the sites that run it. The gallery's plugin tags link to these cards.", configSchema: PluginCatalogConfig },
  widgets: { name: "widgets", label: "Widgetcatalogus", version: "1.0.0", help: "The standard widget library, read from the code: per widget its manual, its fields and its example drawn by the real viewer.", configSchema: WidgetCatalogConfig },
} as const;

/**
 * The widgets this site offers (architecture.md §3): a deliberate, small
 * selection from the standard library plus its own gallery and plugin catalogue, and none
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
  siteWidgets.plugins,
  siteWidgets.widgets,
] as const;

export const widgetRegistry = widgetCatalog.reduce(
  // The catalogue is a heterogeneous tuple; each entry is a valid def on its own.
  (registry, def) => registry.register(def as WidgetTypeDef),
  new WidgetTypeRegistry()
);
