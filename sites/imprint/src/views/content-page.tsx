import { Markdown, PageRenderer } from "@imprint/runtime-admin";
import type { Page } from "@imprint/content-core";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageLanguageLinks } from "@/lib/locale";
import { widgetContext } from "@/lib/widget-context";
import { widgetComponents } from "@/widgets/components";

/** A page from the content store in `locale`, rendered by the engine renderer through this site's widget selection. */
export async function ContentPageView({ page, locale }: { page: Page; locale: string }) {
  return (
    <>
      <SiteHeader locale={locale} languages={await pageLanguageLinks(page.slug)} />
      <main className="page-main">
        <article className="content-page">
          {page.layout ? (
            <PageRenderer page={{ ...page, layout: page.layout }} viewers={widgetComponents} ctx={await widgetContext(locale)} />
          ) : (
            <>
              <h1>{page.title}</h1>
              <Markdown>{page.body}</Markdown>
            </>
          )}
        </article>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
