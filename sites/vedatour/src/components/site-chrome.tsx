import Link from "next/link";
import type { Menu } from "@imprint/content-core";
import { pageHref, SITE } from "@/lib/locale";
import { textsFor } from "@/lib/texts";

/** The chrome of vedatour.org: the mark and the name, the "main" menu of the store, and a quiet footer. */

export type NavItem = { href: string; label: string };

/** Pages and addresses on this site get the prefix of the language; other addresses stay as they are. */
export function menuToNav(menu: Menu | null, locale: string = SITE.defaultLocale): NavItem[] {
  return (menu?.items ?? []).map((item) => ({
    label: item.label,
    href: item.page !== undefined ? pageHref(locale, item.page) : item.url?.startsWith("/") ? pageHref(locale, item.url) : (item.url ?? "/"),
  }));
}

/** The mark: a sun coming up over a road. Drawn for this site, in its own colours. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <g fill="none" stroke="var(--vt-saffron)" strokeWidth="4" strokeLinecap="round">
        <path d="M18 38 A 14 14 0 0 1 46 38" fill="var(--vt-saffron)" />
        <path d="M32 9v7M12 18l5 5M52 18l-5 5" />
      </g>
      <path d="M6 48c10-7 16-7 26 0s16 7 26 0" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function SiteHeader({ nav, current, locale = SITE.defaultLocale, languages }: { nav: NavItem[]; current?: string; locale?: string; languages?: React.ReactNode }) {
  const t = textsFor(locale);
  const home = pageHref(locale, "home");
  return (
    <header className="vt-header">
      <div className="vt-container vt-header-row">
        <Link href={home} aria-label={t.home} className="vt-logo">
          <Mark />
          <span>Veda Tour</span>
        </Link>
        <nav aria-label={t.menu} className="vt-nav">
          {nav.map(({ href, label }) => {
            // A start page counts only on itself; the agenda also on its events.
            const active = current === href || (href !== home && !!current?.startsWith(`${href}/`));
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                {label}
              </Link>
            );
          })}
        </nav>
        {languages}
      </div>
    </header>
  );
}

export function SiteFooter({ locale = SITE.defaultLocale }: { locale?: string }) {
  const t = textsFor(locale);
  return (
    <footer className="vt-footer">
      <div className="vt-container vt-footer-row">
        <span>{t.line}</span>
        <span className="vt-footer-links">
          <Link href={pageHref(locale, "privacy")}>{t.privacy}</Link>
          <a href="https://imprint-engine.nl">{t.madeWith}</a>
        </span>
      </div>
    </footer>
  );
}
