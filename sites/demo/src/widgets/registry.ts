import { WidgetTypeRegistry, type WidgetTypeDef } from "@imprint/content-core";
import { standardWidgets } from "@imprint/widgets-standard/schemas";
import { glossaryWidgets } from "@imprint/plugin-glossary";
import { groupsWidgets } from "@imprint/plugin-groups";
import { blogWidgets } from "@imprint/plugin-blog";
import { eventsWidgets } from "@imprint/plugin-events";

/**
 * The demo offers the whole standard library, so the studio shows what there
 * is (docs/design/editor-demo.md), plus the widgets of its plugins.
 *
 * Except the widgets whose server fetches an address the editor types (an
 * album, an API, a model by URL): on a site where any visitor is an editor,
 * that would let anyone make the server call anything (SSRF).
 */
export const SERVER_FETCHING = new Set(["album", "api", "v3model"]);

/** A catalogue entry: a widget definition with the label the studio shows. */
type CatalogDef = WidgetTypeDef & { label: string };

const pluginWidgets: readonly CatalogDef[] = [
  ...(glossaryWidgets as readonly CatalogDef[]),
  ...(groupsWidgets as readonly CatalogDef[]),
  ...(blogWidgets as readonly CatalogDef[]),
  ...(eventsWidgets as readonly CatalogDef[]),
];

/** Left out of the standard set: the server fetchers, and a name a plugin brings its own of (`posts`: the blog's). */
export const NOT_FROM_STANDARD = new Set([...SERVER_FETCHING, ...pluginWidgets.map((d) => d.name)]);

const standard = Object.entries(standardWidgets)
  .filter(([name]) => !NOT_FROM_STANDARD.has(name))
  .map(([, def]) => def as CatalogDef);

export const widgetCatalog: readonly CatalogDef[] = [...standard, ...pluginWidgets];

export const widgetRegistry = widgetCatalog.reduce((registry, def) => registry.register(def), new WidgetTypeRegistry());
