import Link from "next/link";
import type { Menu } from "@imprint/content-core";
import { NavLinks } from "@/components/nav-links";

/**
 * The chrome of pi-utrecht.nl: the mark and the name on the left, the "main"
 * menu from the store (edited in the admin) on the right, and a quiet footer.
 */

/** A menu item; `children` are the pages under it (not shown, but they mark it as the one you are in). */
export type NavItem = { href: string; label: string; children: string[] };

type MenuItem = Menu["items"][number];

/** The address of a menu item in a language: pages get the /en prefix on the English side. */
function hrefOf(item: MenuItem, locale: string): string {
  if (item.page === undefined) return item.url ?? "/";
  const slug = item.page === "home" ? "" : item.page;
  return locale === "nl" ? `/${slug}` : `/${locale}${slug ? `/${slug}` : ""}`;
}

export function menuToNav(menu: Menu | null, locale = "nl"): NavItem[] {
  return (menu?.items ?? []).map((item) => ({
    href: hrefOf(item, locale),
    label: item.label,
    children: (item.children ?? []).map((c) => hrefOf(c, locale)),
  }));
}

/**
 * The mark: three soft forms turning round one centre, body, mind and soul
 * that make one whole ("bodymind"). Drawn for this site; the colours are the
 * site's tokens (clay, sage, sand).
 */
export function Beeldmerk({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <g fill="none" strokeWidth="5" strokeLinecap="round">
        <path d="M32 10 A 22 22 0 0 1 51 43" stroke="var(--pi-klei)" />
        <path d="M51 43 A 22 22 0 0 1 13 43" stroke="var(--pi-salie)" />
        <path d="M13 43 A 22 22 0 0 1 32 10" stroke="var(--pi-oker)" />
      </g>
      <circle cx="32" cy="32" r="6" fill="var(--pi-inkt)" />
    </svg>
  );
}

/** The words of the header and footer per language (the site's own fixed texts). */
const TEKSTEN = {
  nl: { home: "Postural Integration Utrecht, naar home", menu: "Hoofdmenu", taal: "Taal", plaats: "Utrecht · Mark Westbroek", regel: "Postural Integration® · lichaamsgerichte therapie in Utrecht", zoeken: "Zoeken", gemaakt: "Gemaakt met Imprint" },
  en: { home: "Postural Integration Utrecht, to the home page", menu: "Main menu", taal: "Language", plaats: "Utrecht · Mark Westbroek", regel: "Postural Integration® · body-oriented therapy in Utrecht", zoeken: "Search", gemaakt: "Made with Imprint" },
} as const;
const tekstenVoor = (locale: string) => TEKSTEN[locale === "en" ? "en" : "nl"];

/** The label of the language choice, for the layouts. */
export const languageLabel = (locale: string) => tekstenVoor(locale).taal;

/**
 * The header: the logo (to the start page of this language), the menu of this
 * language, and the language choice (handed in, so the studio can leave it out).
 */
export function SiteHeader({ nav, locale = "nl", languages }: { nav: NavItem[]; locale?: string; languages?: React.ReactNode }) {
  const t = tekstenVoor(locale);
  return (
    <header className="pi-header">
      <div className="pi-container pi-header-row">
        <Link href={locale === "nl" ? "/" : `/${locale}`} aria-label={t.home} className="pi-logo">
          <Beeldmerk />
          <span className="pi-logo-tekst">
            <span className="pi-logo-naam">Postural Integration</span>
            <span className="pi-logo-plaats">{t.plaats}</span>
          </span>
        </Link>
        <div className="pi-header-right">
          <nav aria-label={t.menu} className="pi-nav">
            <NavLinks nav={nav} />
          </nav>
          {languages}
        </div>
      </div>
    </header>
  );
}

/** The footer. */
export function SiteFooter({ locale = "nl" }: { locale?: string }) {
  const t = tekstenVoor(locale);
  const pre = locale === "nl" ? "" : `/${locale}`;
  return (
    <footer className="pi-footer">
      <div className="pi-container pi-footer-row">
        <span className="pi-footer-merk">
          <Beeldmerk className="pi-footer-mark" />
          {t.regel}
        </span>
        <span className="pi-footer-links">
          <Link href="/search">{t.zoeken}</Link>
          <Link href={`${pre}/links`}>Links</Link>
          <Link href={`${pre}/contact`}>Contact</Link>
          <a href="https://imprint-engine.nl">{t.gemaakt}</a>
        </span>
      </div>
    </footer>
  );
}
