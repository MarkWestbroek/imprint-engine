import { Markdown, PageRenderer } from "@imprint/runtime-admin";
import type { Page } from "@imprint/content-core";
import { pageReadOptions, pathPrefix } from "@/lib/locale";
import { pluginAction } from "@/app/admin/actions";
import { widgetContext } from "@/lib/widget-context";
import { widgetComponents } from "@/widgets/components";

/**
 * One page from the store, in a language: its widget layout through the
 * engine renderer, or its title and Markdown body. The widgets get the
 * language for their fixed texts and the prefix for the links they make.
 */
export async function PageView({ page, locale }: { page: Page; locale: string }) {
  if (page.layout) {
    const opens = page.layout.rows?.[0]?.cells[0]?.widgets[0]?.type === "opening"; // it carries the page's h1
    const ctx = { ...(await widgetContext()), locale, pathPrefix: pathPrefix(locale), readOptions: await pageReadOptions(locale), call: pluginAction };
    return <PageRenderer page={{ ...page, title: opens ? "" : page.title, layout: page.layout }} viewers={widgetComponents} ctx={ctx} />;
  }
  return (
    <>
      <h1>{page.title}</h1>
      <div className="markdown">
        <Markdown>{page.body}</Markdown>
      </div>
    </>
  );
}

/** Slugs that are building blocks, not pages of their own: `_view/*`. */
export const isInternal = (slug: string) => slug.startsWith("_");
