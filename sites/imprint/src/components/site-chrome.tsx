import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";
import { messagesFor } from "@imprint/content-core";
import { languageName } from "@imprint/runtime-admin";
import { BrandMark } from "@/components/brand-mark";
import { imprint } from "@/lib/content";
import { href, type LanguageLink } from "@/lib/locale";
import { siteMessages } from "@/messages";

/** The fixed texts in the site's language; a page in another language passes its own. */
const texts = (locale: string) => messagesFor(siteMessages, locale);

/**
 * The language choice: one link per language, the current one marked. Plain
 * links, no cookie (design/meertaligheid.md layer 4). A language in which the
 * page has no translation links to that language's start page.
 */
function LanguageChoice({ links, current, label }: { links: readonly LanguageLink[]; current: string; label: string }) {
  if (links.length < 2) return null;
  return (
    <nav aria-label={label} className="lang-choice">
      {links.map((l) =>
        l.locale === current ? (
          <span key={l.locale} aria-current="true" lang={l.locale} title={languageName(l.locale)}>
            {l.locale.toUpperCase()}
          </span>
        ) : (
          <Link
            key={l.locale}
            href={l.href}
            hrefLang={l.locale}
            lang={l.locale}
            title={languageName(l.locale)}
            aria-label={languageName(l.locale)}
            data-untranslated={l.translated ? undefined : ""}
          >
            {l.locale.toUpperCase()}
          </Link>
        )
      )}
    </nav>
  );
}

/**
 * `locale` is the language of the page (default: the site's); `languages` the
 * language choice for that page, from lib/locale.ts. Without `languages` the
 * choice points at the start page of each language.
 */
export function SiteHeader({ locale = imprint.uiLocale, languages }: { locale?: string; languages?: readonly LanguageLink[] } = {}) {
  const t = texts(locale);
  const links =
    languages ?? imprint.locales.map((l) => ({ locale: l, href: href(l, ""), translated: l === locale }));
  const navigation = [
    { href: href(locale, "mogelijkheden"), label: t.nav.features },
    { href: href(locale, "gemaakt-met"), label: t.nav.made },
    { href: href(locale, "plugins"), label: t.nav.plugins },
    { href: href(locale, "widgets"), label: t.nav.widgets },
    // The demo site (docs/design/editor-demo.md): the studio and the plugins for members, to try.
    { href: "https://demo.imprint-engine.nl/probeer", label: t.nav.demo },
    { href: href(locale, "voor-opdrachtgevers"), label: t.nav.clients },
    { href: href(locale, "over"), label: t.nav.about },
  ];
  return (
    <header data-print="hide" className="site-header">
      <Link className="brand" href={href(locale, "")} aria-label={t.homeLabel}>
        <BrandMark className="brand-mark" />
        <span>Imprint</span>
      </Link>
      <nav aria-label={t.mainNavigation}>
        {navigation.map((item) => (
          <Link href={item.href} key={item.href}>{item.label}</Link>
        ))}
      </nav>
      <div className="header-end">
        <LanguageChoice links={links} current={locale} label={t.language} />
        <a className="header-cta" href="https://github.com/MarkWestbroek/imprint-engine">
          {t.viewCode} <ArrowUpRight size={16} />
        </a>
      </div>
      <details className="mobile-menu">
        <summary aria-label={t.openMenu}><Menu size={22} /></summary>
        <div>
          {navigation.map((item) => (
            <Link href={item.href} key={item.href}>{item.label}</Link>
          ))}
          <LanguageChoice links={links} current={locale} label={t.language} />
        </div>
      </details>
    </header>
  );
}

export function SiteFooter({ locale = imprint.uiLocale }: { locale?: string } = {}) {
  const t = texts(locale);
  return (
    <footer data-print="hide" className="site-footer">
      <Link className="brand" href={href(locale, "")}>
        <BrandMark className="brand-mark" />
        <span>Imprint</span>
      </Link>
      <p>{t.footerLine}</p>
      <a href="https://github.com/MarkWestbroek/imprint-engine">
        GitHub <ArrowUpRight size={14} />
      </a>
    </footer>
  );
}
