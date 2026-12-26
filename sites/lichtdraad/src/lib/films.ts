import type { Page } from "@imprint/content-core";
import type { WidgetContext } from "@imprint/runtime-admin";
import { layoutRows } from "@imprint/runtime-admin/layout";
import { FilmConfig } from "../widgets/registry";
import { opKalender } from "./jaarfeesten";

export type FilmPagina = FilmConfig & { titel: string; url: string };

/** What a page says about its film in the widget `film`; null for a page without one. */
function filmVan(page: Page): FilmPagina | null {
  if (!page.layout) return null;
  for (const row of layoutRows(page.layout))
    for (const cell of row.cells)
      for (const widget of cell.widgets) {
        const film = widget.type === "film" ? FilmConfig.safeParse(widget.config) : null;
        if (film?.success) return { ...film.data, titel: film.data.titel || page.title, url: `/${page.slug}` };
      }
  return null;
}

/** Every film with a page of its own, in the order of the year from today (or from the previewed moment). */
export async function filmsOpKalender(ctx: WidgetContext): Promise<FilmPagina[]> {
  const pages = await ctx.store.listPages({ ...ctx.readOptions, prefix: "films/" });
  const films = pages.map(filmVan).filter((f) => f !== null);
  films.sort((a, b) => a.url.localeCompare(b.url));
  return opKalender(films, ctx.readOptions.asOf ?? new Date());
}
