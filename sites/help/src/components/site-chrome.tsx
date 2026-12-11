import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

/** Search box: a plain GET form, so it works without JavaScript. */
export function SearchBox({ q = "", big = false }: { q?: string; big?: boolean }) {
  return (
    <form action="/zoeken" role="search" className={big ? "search-box search-box-big" : "search-box"}>
      <Search size={big ? 20 : 16} aria-hidden="true" />
      <input type="search" name="q" defaultValue={q} placeholder="Zoek in de handleiding" aria-label="Zoek in de handleiding" />
    </form>
  );
}

export function SiteHeader() {
  return (
    <header data-print="hide" className="site-header">
      <Link className="brand" href="/" aria-label="Imprint Help, naar de start">
        <BrandMark className="brand-mark" />
        <span>Imprint <em>Help</em></span>
      </Link>
      <SearchBox />
      <nav aria-label="Elders">
        <a href="https://demo.imprint-engine.nl/probeer">Probeer de demo</a>
        <a href="https://imprint-engine.nl">
          imprint-engine.nl <ArrowUpRight size={14} />
        </a>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer data-print="hide" className="site-footer">
      <Link className="brand" href="/">
        <BrandMark className="brand-mark" />
        <span>Imprint Help</span>
      </Link>
      <p>Deze handleiding staat in git (docs/handleiding.md) en verschijnt hier bij elke uitrol.</p>
      <a href="https://github.com/MarkWestbroek/imprint-engine/blob/main/docs/handleiding.md">
        Bron op GitHub <ArrowUpRight size={14} />
      </a>
    </footer>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="help-main">{children}</main>
      <SiteFooter />
    </>
  );
}
