import type { ReactNode } from "react";
import { menuToNav, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { store } from "@/lib/content";
import { pageReadOptions, SITE } from "@/lib/locale";

/** The site's chrome around the studio canvas, not clickable while editing, in the language of the page being edited. */
export async function StudioChrome({ children, locale = SITE.defaultLocale }: { children: ReactNode; locale?: string }) {
  const menu = await store.getMenu("main", await pageReadOptions(locale));
  return (
    <div lang={locale} className="relative isolate">
      <div className="pointer-events-none select-none">
        <SiteHeader nav={menuToNav(menu, locale)} locale={locale} />
      </div>
      <main className="vt-main">
        <article className="vt-container vt-page">{children}</article>
      </main>
      <div className="pointer-events-none select-none">
        <SiteFooter locale={locale} />
      </div>
    </div>
  );
}
