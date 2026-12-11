"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/components/site-chrome";

/** The menu items, with the one you are in marked: its own page or one of the pages under it in the menu. */
export function NavLinks({ nav }: { nav: NavItem[] }) {
  const path = usePathname();
  // A start page ("/", "/en") counts only on itself, not on every page below it.
  const inside = (href: string) => (href === "/" || /^\/[a-z]{2}$/.test(href) ? path === href : path === href || path.startsWith(`${href}/`));
  return (
    <>
      {nav.map((item) => {
        const active = inside(item.href) || item.children.some(inside);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={active ? "is-active" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
