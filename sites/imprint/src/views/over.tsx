import Link from "next/link";
import { ArrowUpRight, History, Scale, Server } from "lucide-react";
import { messagesFor } from "@imprint/content-core";
import { BrandMark, ColophonMark, MultiplicityMark } from "@/components/brand-mark";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { fixedLanguageLinks, href } from "@/lib/locale";
import { aboutTexts } from "@/texts/over";

const links = [
  { href: "https://paratmos.nl", label: "paratmos.nl" },
  { href: "https://omnium.imprint-engine.nl", label: "Omnium" },
  { href: "https://github.com/MarkWestbroek/imprint-engine", label: "GitHub" },
];

/** Mark's portrait under public/, e.g. "/over/mark.jpg"; null shows his initials in its place. */
const PORTRAIT: string | null = "/over/mark.jpg";

const guaranteeIcons = [Scale, Server, History];
const marks = [BrandMark, ColophonMark, MultiplicityMark];

/**
 * /over, in `locale`: who makes Imprint (a product of Paratmos, Mark Westbroek's
 * company), what a client can count on, and the brand (was /merk, which now
 * redirects to #merk). Code, like the other fixed routes.
 */
export function AboutView({ locale }: { locale: string }) {
  const t = messagesFor(aboutTexts, locale);
  return <><SiteHeader locale={locale} languages={fixedLanguageLinks("over")} /><main className="page-main">
    <section className="page-hero"><div className="hero-grid" aria-hidden="true" /><p className="kicker">{t.hero.kicker}</p><h1>{t.hero.title}</h1><p>{t.hero.copy}</p></section>

    <section className="about-who">
      <figure className="about-portrait">
        {PORTRAIT ? (
          // eslint-disable-next-line @next/next/no-img-element -- one fixed file under public/
          <img src={PORTRAIT} alt="Mark Westbroek" />
        ) : (
          <span aria-hidden="true">MW</span>
        )}
        <figcaption>Mark Westbroek</figcaption>
      </figure>
      <div className="about-copy">
        <p className="kicker">{t.maker.kicker}</p>
        <h2>{t.maker.title}</h2>
        {t.maker.paragraphs.map((p) => <p key={p}>{p}</p>)}
      </div>
      <ul className="about-links">
        {links.map((link, i) => (
          <li key={link.href}><a href={link.href}><b>{link.label} <ArrowUpRight size={16} aria-hidden="true" /></b><span>{t.links[i]}</span></a></li>
        ))}
      </ul>
    </section>

    <section className="principles">
      <div className="section-intro"><p className="kicker">{t.guarantees.kicker}</p><h2>{t.guarantees.title}</h2><p>{t.guarantees.copy}</p></div>
      <div className="principle-grid">{t.guarantees.items.map(({ title, copy }, i) => { const Icon = guaranteeIcons[i]!; return <article key={title}><Icon /><h3>{title}</h3><p>{copy}</p></article>; })}</div>
    </section>

    <section className="brand-proposals" id="merk">
      <div className="section-intro"><p className="kicker">{t.brand.kicker}</p><h2>{t.brand.title}</h2><p>{t.brand.copy}</p></div>
      <div className="proposal-grid">
        {t.brand.marks.map(({ title, copy }, i) => { const Mark = marks[i]!; return (
          <article className={i === 0 ? "proposal selected" : "proposal"} key={title}><div className="proposal-mark"><Mark /></div><div className="proposal-meta"><span>{i === 0 ? t.brand.chosen : t.brand.explored}</span><b>{title}</b></div><p>{copy}</p></article>
        ); })}
      </div>
      <p className="about-brand-link"><a className="text-link" href="https://github.com/MarkWestbroek/imprint-engine/tree/main/sites/imprint/public/brand">{t.brand.svg} <ArrowUpRight size={16} /></a></p>
    </section>

    <section className="closing"><BrandMark className="closing-mark" /><p className="kicker">{t.contact.kicker}</p><h2>{t.contact.title}</h2>
      <div className="about-actions">
        <a className="button button-primary" href="mailto:mark@imprint-engine.nl">mark@imprint-engine.nl</a>
        <Link className="button button-dark" href={href(locale, "voor-opdrachtgevers")}>{t.contact.clients}</Link>
      </div>
    </section>
  </main><SiteFooter locale={locale} /></>;
}
