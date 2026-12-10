import type { Catalog } from "@imprint/content-core";

type Block = { title: string; copy: string };

/** The texts of /over, per language. */
export type AboutTexts = {
  metaTitle: string;
  metaDescription: string;
  hero: { kicker: string; title: string; copy: string };
  maker: { kicker: string; title: string; paragraphs: [string, string] };
  /** Under the links to paratmos.nl, Omnium and GitHub, in that order. */
  links: [string, string, string];
  guarantees: { kicker: string; title: string; copy: string; items: [Block, Block, Block] };
  brand: {
    kicker: string;
    title: string;
    copy: string;
    chosen: string;
    explored: string;
    marks: [Block, Block, Block];
    svg: string;
  };
  contact: { kicker: string; title: string; clients: string };
};

export const aboutTexts = {
  nl: {
    metaTitle: "Over",
    metaDescription: "Imprint is een product van Paratmos. Wie erachter zit, wat je zeker hebt als je een site op Imprint laat bouwen, en waar het merk vandaan komt.",
    hero: {
      kicker: "Over Imprint",
      title: "Wie erachter zit.",
      copy: "Imprint is een product van Paratmos, het bedrijf van Mark Westbroek. Hieronder wie dat is, wat je zeker hebt als je een site op Imprint laat bouwen, en waar het merk vandaan komt.",
    },
    maker: {
      kicker: "De maker",
      title: "Een product van Paratmos.",
      paragraphs: [
        "Imprint is een product van Paratmos, het bedrijf van Mark Westbroek. Mark verheldert de kernbegrippen van organisaties, met het oog op de software die ervoor gebouwd wordt. Hij werkt sinds 1998 aan software, eerst als ontwerper en programmeur, en geeft ook les.",
        "Naast het werk voor opdrachtgevers bouwt Paratmos eigen software: Omnium, de modelwerkbank, en Imprint. Imprint begon als de site van MusicBrain, Marks eigen muziekelektronica, en groeide uit tot de motor onder acht sites, van een zakelijke kennisbank tot een datumprikker en een taaltraining.",
      ],
    },
    links: [
      "Het bedrijf achter Imprint: begrippen, informatiemodellen en architectuur.",
      "De modelwerkbank, het andere product van Paratmos.",
      "De code van Imprint, openbaar en met de hele geschiedenis.",
    ],
    guarantees: {
      kicker: "Wat je zeker hebt",
      title: "Een kleine maker, een klein risico.",
      copy: "Een site op Imprint hangt niet af van één persoon. Dit staat vast:",
      items: [
        { title: "Open source", copy: "De code staat openbaar onder de EUPL-1.2, de Europese opensourcelicentie. Iedereen mag hem gebruiken, aanpassen en verder ontwikkelen." },
        { title: "Zelf te hosten", copy: "Een site is één container met een Postgres-database. Hij draait bij elke partij die containers host, of op een eigen server." },
        { title: "Je inhoud gaat mee", copy: "Een backup bevat alle inhoud met alle eerdere versies, als JSON: voor elke computer en AI gemakkelijk te lezen en om te zetten naar een ander formaat. Wat je ooit hebt gepubliceerd, neem je mee." },
      ],
    },
    brand: {
      kicker: "Het merk",
      title: "Een afdruk die ruimte laat.",
      copy: "Imprint is de drager, niet de huisstijl van iedere site. Het beeldmerk is Registerdruk: twee verschoven afdrukken vormen samen een I. Twee andere richtingen zijn onderzocht en staan hier als voetnoot.",
      chosen: "Gekozen",
      explored: "Onderzocht",
      marks: [
        { title: "Registerdruk", copy: "Twee verschoven afdrukken vormen samen een scherpe I. Herhaalbaar, gelaagd en herkenbaar op klein formaat." },
        { title: "Colofon", copy: "Een compact uitgeverszegel. Gezaghebbend en redactioneel, met een iets klassiekere uitstraling." },
        { title: "Veelvoud", copy: "Dezelfde drager in meerdere posities. Vertelt het multi-siteverhaal direct, maar is drukker als favicon." },
      ],
      svg: "De logo's als SVG",
    },
    contact: { kicker: "Contact", title: "Een site op Imprint, of een vraag?", clients: "Website laten bouwen" },
  },
  en: {
    metaTitle: "About",
    metaDescription: "Imprint is a product of Paratmos. Who is behind it, what you can count on when you have a site built on Imprint, and where the brand comes from.",
    hero: {
      kicker: "About Imprint",
      title: "Who is behind it.",
      copy: "Imprint is a product of Paratmos, Mark Westbroek's company. Below: who that is, what you can count on when you have a site built on Imprint, and where the brand comes from.",
    },
    maker: {
      kicker: "The maker",
      title: "A product of Paratmos.",
      paragraphs: [
        "Imprint is a product of Paratmos, Mark Westbroek's company. Mark clarifies the core concepts of organisations, with an eye to the software that is built for them. He has worked on software since 1998, first as a designer and programmer, and he also teaches.",
        "Besides the work for clients, Paratmos builds its own software: Omnium, the model workbench, and Imprint. Imprint started as the site of MusicBrain, Mark's own music electronics, and grew into the engine under eight sites, from a business knowledge base to a date poll and a language course.",
      ],
    },
    links: [
      "The company behind Imprint: concepts, information models and architecture.",
      "The model workbench, the other product of Paratmos.",
      "The code of Imprint, public and with its whole history.",
    ],
    guarantees: {
      kicker: "What you can count on",
      title: "A small maker, a small risk.",
      copy: "A site on Imprint does not depend on one person. This is fixed:",
      items: [
        { title: "Open source", copy: "The code is public under the EUPL-1.2, the European open source licence. Anyone may use it, change it and develop it further." },
        { title: "Yours to host", copy: "A site is one container with a Postgres database. It runs with any party that hosts containers, or on a server of your own." },
        { title: "Your content comes along", copy: "A backup holds all content with all earlier versions, as JSON: easy for any computer and AI to read and to convert to another format. Whatever you have published, you take with you." },
      ],
    },
    brand: {
      kicker: "The brand",
      title: "An imprint that leaves room.",
      copy: "Imprint is the carrier, not the house style of every site. The mark is Registerdruk (register print): two shifted impressions together form an I. Two other directions were explored and stand here as a footnote.",
      chosen: "Chosen",
      explored: "Explored",
      marks: [
        { title: "Registerdruk", copy: "Two shifted impressions together form a sharp I. Repeatable, layered and recognisable at a small size." },
        { title: "Colofon", copy: "A compact publisher's seal. Authoritative and editorial, with a slightly more classic look." },
        { title: "Veelvoud", copy: "The same carrier in several positions. Tells the multi-site story at once, but is busier as a favicon." },
      ],
      svg: "The logos as SVG",
    },
    contact: { kicker: "Contact", title: "A site on Imprint, or a question?", clients: "Have a website built" },
  },
} satisfies Catalog<AboutTexts>;
