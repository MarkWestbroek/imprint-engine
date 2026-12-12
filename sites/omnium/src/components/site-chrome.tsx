import Link from "next/link";
import { Menu as MenuIcon } from "lucide-react";
import type { Menu } from "@imprint/content-core";
import { OmniumMark } from "@/components/logo";
import { NavLinks } from "@/components/nav-links";

/**
 * The Omnium chrome: mark and name on the left, the "main" menu from the store
 * (edited in the admin), and a quiet footer. A thin band in the brand
 * gradient is the only flourish.
 */

/** A menu item; `children` are the pages under it (not shown, but they mark it as the one you are in). */
export type NavItem = { href: string; label: string; children: string[] };

type MenuItem = Menu["items"][number];
/** A page reference gets the language's prefix ("/en"); a free URL is left as it is. */
const hrefOf = (prefix: string) => (item: MenuItem) =>
  item.page !== undefined ? `${prefix}/${item.page === "home" ? "" : item.page}`.replace(/(.)\/$/, "$1") : (item.url ?? "/");

/** The menu as links; `prefix` is the language's path prefix ("/en"), empty for the base language. */
export function menuToNav(menu: Menu | null, prefix = ""): NavItem[] {
  const href = hrefOf(prefix);
  return (menu?.items ?? []).map((item) => ({
    href: href(item),
    label: item.label,
    children: (item.children ?? []).map(href),
  }));
}

/** The words of the header and footer per language (the site's own fixed texts). */
const TEKSTEN = {
  nl: {
    home: "Omnium, naar home",
    menu: "Hoofdmenu",
    openen: "Menu openen",
    taal: "Taal",
    regel: "Een modelwerkbank voor één canoniek model en een bitemporeel register. Proof of concept, in actieve ontwikkeling.",
    initiatief: "Een initiatief van Paratmos",
    gemaakt: "gemaakt met",
  },
  en: {
    home: "Omnium, to the home page",
    menu: "Main menu",
    openen: "Open the menu",
    taal: "Language",
    regel: "A modelling workbench for one canonical model and a bitemporal register. Proof of concept, under active development.",
    initiatief: "An initiative of Paratmos",
    gemaakt: "made with",
  },
} as const;
const tekstenVoor = (locale: string) => TEKSTEN[locale === "en" ? "en" : "nl"];

/** The label of the language choice, for the layouts. */
export const languageLabel = (locale: string) => tekstenVoor(locale).taal;

/** The start page of a language: "/" for Dutch, "/en" for English. */
const homeOf = (locale: string) => (locale === "nl" ? "/" : `/${locale}`);

/**
 * The header: the mark (to the start page of this language), the menu of this
 * language, and the language choice (handed in, so the studio can leave it out).
 */
export function SiteHeader({ nav, locale = "nl", languages }: { nav: NavItem[]; locale?: string; languages?: React.ReactNode }) {
  const t = tekstenVoor(locale);
  return (
    <header data-print="hide" className="om-header">
      <div className="om-container om-header-row">
        <Link className="om-brand" href={homeOf(locale)} aria-label={t.home}>
          <OmniumMark className="om-mark" />
          <span>Omnium</span>
        </Link>
        <nav aria-label={t.menu} className="om-nav">
          <NavLinks nav={nav} />
        </nav>
        {languages}
        <details className="om-mobile-menu">
          <summary aria-label={t.openen}>
            <MenuIcon size={22} />
          </summary>
          <div>
            <NavLinks nav={nav} />
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ locale = "nl" }: { locale?: string }) {
  const t = tekstenVoor(locale);
  return (
    <footer data-print="hide" className="om-footer">
      <div className="om-container om-footer-row">
        <Link className="om-brand" href={homeOf(locale)}>
          <OmniumMark className="om-mark" />
          <span>Omnium</span>
        </Link>
        <p>{t.regel}</p>
        <p className="om-footer-small">
          {t.initiatief} · <Link href={locale === "nl" ? "/privacy" : `/${locale}/privacy`}>Privacy</Link> · {t.gemaakt}{" "}
          <a href="https://imprint-engine.nl">Imprint</a>
        </p>
      </div>
    </footer>
  );
}
