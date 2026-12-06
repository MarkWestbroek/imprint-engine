import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, History, Scale, Server } from "lucide-react";
import { BrandMark, ColophonMark, MultiplicityMark } from "@/components/brand-mark";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Over — Imprint",
  description: "Imprint is een product van Paratmos. Wie erachter zit, wat je zeker hebt als je een site op Imprint laat bouwen, en waar het merk vandaan komt.",
};

const links = [
  { href: "https://paratmos.nl", label: "paratmos.nl", copy: "Het bedrijf achter Imprint: begrippen, informatiemodellen en architectuur." },
  { href: "https://omnium.imprint-engine.nl", label: "Omnium", copy: "De modelwerkbank, het andere product van Paratmos." },
  { href: "https://github.com/MarkWestbroek/imprint-engine", label: "GitHub", copy: "De code van Imprint, openbaar en met de hele geschiedenis." },
];

/** Mark's portrait under public/, e.g. "/over/mark.jpg"; null shows his initials in its place. */
const PORTRAIT: string | null = "/over/mark.jpg";

const guarantees = [
  { icon: Scale, title: "Open source", copy: "De code staat openbaar onder de EUPL-1.2, de Europese opensourcelicentie. Iedereen mag hem gebruiken, aanpassen en verder ontwikkelen." },
  { icon: Server, title: "Zelf te hosten", copy: "Een site is één container met een Postgres-database. Hij draait bij elke partij die containers host, of op een eigen server." },
  { icon: History, title: "Je inhoud gaat mee", copy: "Een backup bevat alle inhoud met alle eerdere versies, als JSON: voor elke computer en AI gemakkelijk te lezen en om te zetten naar een ander formaat. Wat je ooit hebt gepubliceerd, neem je mee." },
];

/**
 * /over: who makes Imprint (a product of Paratmos, Mark Westbroek's company), what
 * a client can count on, and the brand (was /merk, which now redirects to
 * #merk). Code, like the other fixed routes.
 */
export default function OverPage() {
  return <><SiteHeader /><main className="page-main">
    <section className="page-hero"><div className="hero-grid" aria-hidden="true" /><p className="kicker">Over Imprint</p><h1>Wie erachter zit.</h1><p>Imprint is een product van Paratmos, het bedrijf van Mark Westbroek. Hieronder wie dat is, wat je zeker hebt als je een site op Imprint laat bouwen, en waar het merk vandaan komt.</p></section>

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
        <p className="kicker">De maker</p>
        <h2>Een product van Paratmos.</h2>
        <p>Imprint is een product van Paratmos, het bedrijf van Mark Westbroek. Mark verheldert de kernbegrippen van organisaties, met het oog op de software die ervoor gebouwd wordt. Hij werkt sinds 1998 aan software, eerst als ontwerper en programmeur, en geeft ook les.</p>
        <p>Naast het werk voor opdrachtgevers bouwt Paratmos eigen software: Omnium, de modelwerkbank, en Imprint. Imprint begon als de site van MusicBrain, Marks eigen muziekelektronica, en groeide uit tot de motor onder acht sites, van een zakelijke kennisbank tot een datumprikker en een taaltraining.</p>
      </div>
      <ul className="about-links">
        {links.map((link) => (
          <li key={link.href}><a href={link.href}><b>{link.label} <ArrowUpRight size={16} aria-hidden="true" /></b><span>{link.copy}</span></a></li>
        ))}
      </ul>
    </section>

    <section className="principles">
      <div className="section-intro"><p className="kicker">Wat je zeker hebt</p><h2>Een kleine maker, een klein risico.</h2><p>Een site op Imprint hangt niet af van één persoon. Dit staat vast:</p></div>
      <div className="principle-grid">{guarantees.map(({ icon: Icon, title, copy }) => <article key={title}><Icon /><h3>{title}</h3><p>{copy}</p></article>)}</div>
    </section>

    <section className="brand-proposals" id="merk">
      <div className="section-intro"><p className="kicker">Het merk</p><h2>Een afdruk die ruimte laat.</h2><p>Imprint is de drager, niet de huisstijl van iedere site. Het beeldmerk is Registerdruk: twee verschoven afdrukken vormen samen een I. Twee andere richtingen zijn onderzocht en staan hier als voetnoot.</p></div>
      <div className="proposal-grid">
        <article className="proposal selected"><div className="proposal-mark"><BrandMark /></div><div className="proposal-meta"><span>Gekozen</span><b>Registerdruk</b></div><p>Twee verschoven afdrukken vormen samen een scherpe I. Herhaalbaar, gelaagd en herkenbaar op klein formaat.</p></article>
        <article className="proposal"><div className="proposal-mark"><ColophonMark /></div><div className="proposal-meta"><span>Onderzocht</span><b>Colofon</b></div><p>Een compact uitgeverszegel. Gezaghebbend en redactioneel, met een iets klassiekere uitstraling.</p></article>
        <article className="proposal"><div className="proposal-mark"><MultiplicityMark /></div><div className="proposal-meta"><span>Onderzocht</span><b>Veelvoud</b></div><p>Dezelfde drager in meerdere posities. Vertelt het multi-siteverhaal direct, maar is drukker als favicon.</p></article>
      </div>
      <p className="about-brand-link"><a className="text-link" href="https://github.com/MarkWestbroek/imprint-engine/tree/main/sites/imprint/public/brand">De logo&apos;s als SVG <ArrowUpRight size={16} /></a></p>
    </section>

    <section className="closing"><BrandMark className="closing-mark" /><p className="kicker">Contact</p><h2>Een site op Imprint, of een vraag?</h2>
      <div className="about-actions">
        <a className="button button-primary" href="mailto:mark@imprint-engine.nl">mark@imprint-engine.nl</a>
        <Link className="button button-dark" href="/voor-opdrachtgevers">Website laten bouwen</Link>
      </div>
    </section>
  </main><SiteFooter /></>;
}
