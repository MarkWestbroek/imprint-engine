import Link from "next/link";
import type { Menu } from "@imprint/content-core";
import { W } from "@imprint/plugin-prikker";
import { ICONS } from "@/components/icons";
import { NavLinks } from "@/components/nav-links";
import { MAKE, PRIVACY } from "@/lib/paths";

/**
 * The chrome of agendaas.nl (design: AGENDAAS-DESIGN, marketing/agendaas):
 * the word mark on the left, the "main" menu from the store and the call to
 * make a poll on the right, a footer with the three promises.
 */

/** A menu item; `children` are the pages under it (not shown, but they mark it as the one you are in). */
export type NavItem = { href: string; label: string; children: string[] };

type MenuItem = Menu["items"][number];
const hrefOf = (item: MenuItem) => (item.page !== undefined ? `/${item.page === "home" ? "" : item.page}` : (item.url ?? "/"));

export function menuToNav(menu: Menu | null): NavItem[] {
  return (menu?.items ?? []).map((item) => ({
    href: hrefOf(item),
    label: item.label,
    children: (item.children ?? []).map(hrefOf),
  }));
}

/** The word mark with the spiral that unrolls into a dot (public/brand, from the AGENDAAS-DESIGN design); the dark variant follows the system. */
function Logo() {
  return (
    <picture>
      <source srcSet="/brand/agendaas-logo-donker.svg" media="(prefers-color-scheme: dark)" />
      <img src="/brand/agendaas-logo-licht.svg" alt="Agendaas" width={160} height={33} />
    </picture>
  );
}

export function SiteHeader({ nav }: { nav: NavItem[] }) {
  return (
    <header data-print="hide" className="ag-header">
      <a href="#inhoud" className="ag-skip">
        Naar de inhoud
      </a>
      <div className="ag-container ag-header-row">
        <Link href="/" aria-label="Agendaas, naar home" className="ag-logo">
          <Logo />
        </Link>
        <div className="ag-header-right">
          <nav aria-label="Hoofdmenu" className="ag-nav">
            <NavLinks nav={nav} />
          </nav>
          <Link href={MAKE} className="ag-btn ag-cta">
            {W.make}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer data-print="hide" className="ag-footer">
      <div className="ag-container ag-footer-row">
        <ul className="ag-promise" aria-label="Onze beloften">
          <li>{ICONS["no-ads"]} Geen advertenties</li>
          <li>{ICONS["eye-off"]} Geen trackers</li>
          <li>{ICONS.timer} Na 30 dagen echt weg</li>
        </ul>
        <p className="ag-footer-links">
          <Link href={PRIVACY}>Privacy</Link> · <a href="https://github.com/MarkWestbroek/imprint-engine">Broncode (EUPL)</a>
        </p>
      </div>
    </footer>
  );
}
