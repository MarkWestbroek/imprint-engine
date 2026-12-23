import { LanguageChoice } from "@/components/language-choice";
import { menuToNav, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { store } from "@/lib/content";
import { addressOf, languagesOf, pageHref, pageReadOptions } from "@/lib/locale";

/**
 * The public site in every language: header with that language's "main" menu,
 * the page, the footer. One root layout serves all languages, so <html lang>
 * stays the base language; everything visible sits in an element with the
 * language of the page, which screen readers and search engines follow.
 */
export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug?: string[] }> }) {
  const { locale, page } = addressOf((await params).slug);
  const menu = await store.getMenu("main", await pageReadOptions(locale));
  return (
    <div lang={locale}>
      <SiteHeader
        nav={menuToNav(menu, locale)}
        current={pageHref(locale, page)}
        locale={locale}
        languages={<LanguageChoice links={await languagesOf(page)} current={locale} />}
      />
      <main className="vt-main">
        <article className="vt-container vt-page">{children}</article>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
