import Link from "next/link";
import type { Menu } from "@imprint/content-core";
import { NavLinks } from "@/components/nav-links";

/**
 * The chrome of lichtdraad.nl: the name in the light of the thread, the
 * "main" menu from the store (edited in the admin), and a one-line footer.
 * The header has no background: the opening's picture runs on underneath it.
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

export function SiteHeader({ nav }: { nav: NavItem[] }) {
  return (
    <header data-print="hide" className="ld-header">
      <div className="ld-container ld-header-row">
        <Link href="/" aria-label="lichtdraad, naar het begin" className="ld-naam">
          lichtdraad
        </Link>
        <nav aria-label="Hoofdmenu" className="ld-nav">
          <NavLinks nav={nav} />
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer data-print="hide" className="ld-footer">
      <div className="ld-container ld-footer-row">
        <span>
          Een site van <a href="https://markwestbroek.nl">Mark Westbroek</a>
        </span>
        <span>
          Gemaakt met <a href="https://imprint-engine.nl">Imprint</a>
        </span>
      </div>
    </footer>
  );
}
