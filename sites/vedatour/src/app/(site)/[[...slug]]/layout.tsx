import { LanguageChoice } from "@/components/language-choice";
import { Root, rootMetadata } from "@/components/root";
import { menuToNav, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { store } from "@/lib/content";
import { addressOf, languagesOf, pageHref, pageReadOptions } from "@/lib/locale";

export const generateMetadata = rootMetadata;

/**
 * Root layout of the public site in every language: header with that
 * language's "main" menu, the page, the footer. `<html lang>` is the language
 * of the address (components/root.tsx).
 */
export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug?: string[] }> }) {
  const { locale, page } = addressOf((await params).slug);
  const menu = await store.getMenu("main", await pageReadOptions(locale));
  return (
    <Root lang={locale}>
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
    </Root>
  );
}
