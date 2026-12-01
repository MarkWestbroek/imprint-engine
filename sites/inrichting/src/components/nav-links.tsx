"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/components/site-chrome";

/**
 * The menu items, with the one you are in marked: its own page or one of the
 * pages under it in the menu (a version page sits under its e-dienst). When
 * several match (/inrichting and /inrichting/omgevingswizard), only the most
 * specific one is marked.
 */
export function NavLinks({ nav }: { nav: NavItem[] }) {
  const path = usePathname();
  const inside = (href: string) => href !== "/" && (path === href || path.startsWith(`${href}/`));
  const treffer = (item: NavItem) => Math.max(0, ...[item.href, ...item.children].filter(inside).map((h) => h.length));
  const beste = Math.max(0, ...nav.map(treffer));
  return (
    <>
      {nav.map((item) => {
        const active = beste > 0 && treffer(item) === beste;
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={active ? "is-active" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
