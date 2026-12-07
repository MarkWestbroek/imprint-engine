import { readFileSync } from "node:fs";
import path from "node:path";
import { PLAYGROUND } from "../src/lib/demo";

/**
 * The made-up community garden "De Wilg" (docs/design/editor-demo.md §1):
 * everything the seed writes when the demo is emptied (now and then, by hand), as
 * plain data. Dates count from `today` and reach about three months ahead, so the
 * agenda keeps something coming between resets. Vegetable beds, bees, compost:
 * nothing with meat or fish.
 */

const CONTENT = path.join(import.meta.dirname, "../content");
const json = (file: string) => JSON.parse(readFileSync(path.join(CONTENT, file), "utf8")) as Record<string, unknown>;

type Widget = { type: string; config: Record<string, unknown> };
const row = (...cells: (Widget | Widget[] | { span: number; widgets: Widget[] })[]) => ({
  cells: cells.map((c) => ("span" in c ? c : { span: 1, widgets: Array.isArray(c) ? c : [c] })),
});
const w = (type: string, config: Record<string, unknown>): Widget => ({ type, config });

/** The UTC offset of Amsterdam on that day, as "+01:00" or "+02:00". */
function amsterdamOffset(day: Date): string {
  const part = new Intl.DateTimeFormat("en", { timeZone: "Europe/Amsterdam", timeZoneName: "shortOffset" })
    .formatToParts(day)
    .find((p) => p.type === "timeZoneName")?.value;
  const m = /GMT([+-])(\d+)/.exec(part ?? "");
  return m ? `${m[1]}${m[2]!.padStart(2, "0")}:00` : "+01:00";
}

export function demoContent(today: Date) {
  const dayOf = (offset: number) => {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() + offset);
    return d;
  };
  const date = (offset: number) => dayOf(offset).toISOString().slice(0, 10);
  const at = (offset: number, time: string) => `${date(offset)}T${time}${amsterdamOffset(dayOf(offset))}`;
  /** The next Saturday at least `min` days ahead. */
  const saturday = (min: number) => {
    const from = dayOf(min);
    return min + ((6 - from.getUTCDay() + 7) % 7);
  };

  const site = { ...json("site.json"), baseUrl: process.env.SITE_BASE_URL || (json("site.json").baseUrl as string) };
  const themes = ["buurttuin", "zomer", "herfst", "donker", "contrast"].map((name) => json(`themes/${name}.json`)) as ({ name: string } & Record<string, unknown>)[];

  const menu = {
    name: "main",
    items: [
      { label: "Groepen", url: "/groups" },
      { label: "Agenda", url: "/events" },
      { label: "Nieuws", url: "/blog" },
      { label: "Begrippen", url: "/termen" },
      { label: "Speeltuin", page: PLAYGROUND },
    ],
  };

  const pages = [
    {
      slug: "home",
      title: "Buurttuin De Wilg",
      description: "Een verzonnen buurttuin om Imprint mee uit te proberen.",
      publishedAt: date(-30),
      layout: {
        rows: [
          row(
            w("hero", {
              title: "Samen tuinieren *achter de wilg*.",
              subtitle: "Groente, bloemen, bijen en een compostbak voor de hele straat. Elke zaterdag open.",
              buttonLabel: "Probeer het zelf",
              buttonUrl: "/probeer",
            })
          ),
          row(
            w("callout", {
              title: "Dit is een demo",
              markdown:
                "De Wilg bestaat niet. Deze site laat zien wat [Imprint](https://imprint-engine.nl) kan: bouw een pagina in de studio, word lid van een groep, meld je aan voor een evenement of zet een kanttekening bij een zin. Af en toe begint alles opnieuw.",
              tone: "info",
            })
          ),
          row(
            w("cards", {
              title: "Wat je hier kunt proberen",
              columns: 3,
              items: [
                { icon: "🧱", title: "Een pagina bouwen", markdown: "Rijen, vakken en widgets in de studio, met de echte site eromheen.", href: "/probeer" },
                { icon: "👥", title: "Meedoen in een groep", markdown: "Word lid, plaats een bericht, keur een aanvraag goed.", href: "/groups" },
                { icon: "💬", title: "Reageren in de kantlijn", markdown: "Selecteer een zin in een bericht en zet er een kanttekening bij.", href: "/blog" },
              ],
            })
          ),
          row(w("events", { title: "Binnenkort", limit: 3 }), w("posts", { title: "Uit de tuin", limit: 3 })),
          row(
            w("specs", {
              title: "De tuin in cijfers",
              items: [
                { value: "34", label: "bedden" },
                { value: "2", label: "bijenkasten" },
                { value: "1", label: "oude wilg" },
              ],
            })
          ),
        ],
      },
    },
    {
      slug: PLAYGROUND,
      title: "Speeltuin",
      description: "Een pagina om in de studio mee te spelen.",
      publishedAt: date(-30),
      layout: {
        rows: [
          row(
            w("text", {
              title: "Deze pagina is van jou",
              markdown:
                "Klik rechtsboven op **Probeer** en daarna op *Naar de studio*: je komt in de studio, op deze pagina. Voeg een rij toe, zet er een widget in, sleep hem naar een ander vak en kijk hoe het eruitziet. Met **Save new version** publiceer je; andere bezoekers zien het tot de demo weer wordt leeggemaakt.",
            })
          ),
          row(
            w("text", { title: "Links", markdown: "Een vak met tekst. Zet hier iets naast." }),
            w("quote", { text: "Wie een tuin plant, plant geluk.", source: "Een tuinier" })
          ),
        ],
      },
    },
    {
      slug: "over",
      title: "Over De Wilg",
      description: "Hoe de buurttuin begon, in dit verzonnen verhaal.",
      publishedAt: date(-30),
      layout: {
        rows: [
          row(
            w("text", {
              title: "Een braakliggend veld en een oude wilg",
              markdown:
                "In het verhaal van deze demo begon de tuin met zes buren en een veld waar niemand iets mee deed. Inmiddels zijn er 34 bedden, twee bijenkasten en een compostbak waar de hele straat zijn groenafval kwijt kan.\n\nDe tuin is van iedereen. Wie een bed wil, meldt zich bij de Moestuinploeg; wie iets met bijen wil, bij de Bijenwerkgroep.",
            })
          ),
          row(
            w("timeline", {
              title: "Hoe het ging",
              items: [
                { date: "2021", title: "Zes buren en een veld", markdown: "De eerste bedden, met geleend gereedschap." },
                { date: "2023", title: "De bijen komen", markdown: "Twee kasten aan de rand, bij de wilg." },
                { date: "2026", title: "34 bedden", markdown: "En een wachtlijst." },
              ],
            })
          ),
        ],
      },
    },
    {
      slug: "termen",
      title: "Begrippen",
      description: "Woorden uit de tuin, uitgelegd.",
      publishedAt: date(-30),
      layout: { rows: [row(w("glossary", { title: "Begrippen uit de tuin" }))] },
    },
    {
      slug: "_footer",
      title: "Footer",
      layout: {
        rows: [
          row(
            w("text", { title: "Buurttuin De Wilg", markdown: "Een verzonnen tuin, om [Imprint](https://imprint-engine.nl) mee te proberen." }),
            w("text", { title: "Af en toe schoon", markdown: "Alles wat bezoekers maken, verdwijnt om de zoveel tijd. Dan begint de tuin opnieuw." }),
            w("text", { title: "Zelf proberen", markdown: "[Probeer het](/probeer): bouw een pagina of doe mee als lid." })
          ),
        ],
      },
    },
  ];

  const groups = [
    {
      slug: "moestuinploeg",
      title: "Moestuinploeg",
      summary: "De bedden, het zaaischema en wie wanneer water geeft.",
      introduction: "Wil je een bed? Vraag lidmaatschap aan; Sanne keurt het goed.",
      body: "We verdelen de bedden, maken een zaaischema en houden bij wie er in de zomer water geeft. Elke zaterdagochtend werken we samen.",
      tags: ["moestuin"],
      membershipOnRequest: true,
      order: 1,
    },
    {
      slug: "bijenwerkgroep",
      title: "Bijenwerkgroep",
      summary: "Twee kasten, een bloemenrand en honing voor de buurt.",
      introduction: "Iedereen mag meedoen; een imkerpak is er voor wie wil kijken.",
      body: "We zorgen voor de twee kasten bij de wilg en zaaien bloemen waar de bijen van houden. In het voorjaar is er een open dag.",
      tags: ["bijen"],
      membershipOnRequest: false,
      order: 2,
    },
  ];

  const workday = saturday(2);
  const events = [
    {
      slug: "zaterdag-tuindag",
      title: "Tuindag",
      summary: "Samen wieden, zaaien en koffie bij de wilg.",
      body: "Elke zaterdag werken we samen in de tuin. Neem handschoenen mee; gereedschap is er.",
      start: at(workday, "10:00"),
      end: at(workday, "13:00"),
      location: "Buurttuin De Wilg",
      organizer: "Moestuinploeg",
      rsvp: true,
      repeat: "elke zaterdag",
      group: "moestuinploeg",
      tags: ["moestuin"],
    },
    {
      slug: "zaaiplan-maken",
      title: "Zaaiplan maken voor het voorjaar",
      summary: "Wat zaaien we waar, en wie neemt welk bed?",
      body: "We maken samen het zaaiplan voor het voorjaar: welke groente in welk bed, en wat we wisselen ten opzichte van vorig jaar.",
      start: at(saturday(23) - 2, "19:30"),
      end: at(saturday(23) - 2, "21:00"),
      location: "Buurthuis, zaal 2",
      online: true,
      organizer: "Moestuinploeg",
      rsvp: true,
      maxAttendees: 12,
      group: "moestuinploeg",
      tags: ["moestuin"],
    },
    {
      slug: "bijen-open-dag",
      title: "Open dag bij de bijen",
      summary: "Kijk in een kast, met een imkerpak aan.",
      body: "De Bijenwerkgroep opent de kasten. Er zijn pakken in alle maten. Kinderen vanaf acht jaar zijn welkom, samen met een volwassene.",
      start: at(saturday(51), "11:00"),
      end: at(saturday(51), "15:00"),
      location: "Buurttuin De Wilg, bij de kasten",
      organizer: "Bijenwerkgroep",
      rsvp: true,
      maxAttendees: 20,
      group: "bijenwerkgroep",
      tags: ["bijen"],
    },
    {
      slug: "compostcursus",
      title: "Cursus composteren",
      summary: "Van groenafval naar goede grond, in één avond.",
      body: "Wat mag erin, hoe vaak omzetten, en wanneer is het klaar? Met de compostbak van de tuin als voorbeeld.",
      start: at(saturday(86) - 4, "19:30"),
      end: at(saturday(86) - 4, "21:30"),
      location: "Buurthuis, zaal 1",
      organizer: "Buurttuin De Wilg",
      rsvp: true,
      tags: ["compost"],
    },
  ];

  const posts = [
    {
      slug: "de-eerste-boerenkool",
      title: "De eerste boerenkool is binnen",
      summary: "Na de eerste nachtvorst smaakt hij het best, en die is er geweest.",
      body:
        "Na de eerste nachtvorst hebben we de boerenkool geoogst. Bed 12 leverde genoeg op voor zes huishoudens, en er staat nog meer.\n\n" +
        "Wie wil helpen oogsten, is zaterdag welkom. Neem een tas mee; de opbrengst delen we eerlijk met iedereen die meewerkt.\n\n" +
        "Volgend jaar willen we ook palmkool proberen. Die is wat minder bekend, maar net zo winterhard.",
      author: "sanne",
      publishedAt: date(-3),
      tags: ["moestuin", "oogst"],
      group: "moestuinploeg",
    },
    {
      slug: "bijen-in-de-winter",
      title: "Wat doen de bijen in de winter?",
      summary: "Ze slapen niet: ze houden elkaar warm.",
      body:
        "In de winter vormen de bijen een tros rond de koningin. Door hun vliegspieren te laten trillen houden ze het midden van de tros warm, ook als het buiten vriest.\n\n" +
        "Wij laten de kasten nu met rust. Alleen de vliegopening houden we vrij van sneeuw en dode bijen.",
      author: "joris",
      publishedAt: date(-8),
      tags: ["bijen"],
      group: "bijenwerkgroep",
    },
    {
      slug: "compostbak-vol",
      title: "De compostbak is vol",
      summary: "Even geen groenafval meer brengen, of help ons omzetten.",
      body: "De grote compostbak zit vol. Tot we hem hebben omgezet, kun je je groenafval kwijt in de kleine bak bij het hek. Wie zaterdag helpt omzetten, krijgt in het voorjaar een kruiwagen compost mee.",
      author: "sanne",
      publishedAt: date(-14),
      tags: ["compost"],
      kind: "news",
    },
  ];

  const terms = [
    { slug: "bokashi", title: "Bokashi", summary: "Groenafval laten fermenteren in een afgesloten emmer.", body: "Een manier van composteren zonder lucht: het groenafval fermenteert in een afgesloten emmer met een strooisel van micro-organismen. Na twee weken kan het de grond in.", tags: ["compost"] },
    { slug: "wisselteelt", title: "Wisselteelt", summary: "Elk jaar een andere groente op hetzelfde bed.", body: "Door elk jaar iets anders op een bed te zetten, raakt de grond niet uitgeput en krijgen ziekten minder kans.", tags: ["moestuin"] },
    { slug: "tros", title: "Tros", summary: "Hoe bijen in de winter warm blijven.", body: "In de winter kruipen de bijen samen rond de koningin. Met trillende vliegspieren houden ze het midden van de tros warm.", tags: ["bijen"] },
  ];

  const memberships = [
    { group: "moestuinploeg", user: "sanne", role: "owner" as const, status: "active" as const },
    { group: "bijenwerkgroep", user: "joris", role: "owner" as const, status: "active" as const },
    { group: "bijenwerkgroep", user: "sanne", role: "member" as const, status: "active" as const },
    // Waiting for Sanne: a request to approve, as soon as she signs in.
    { group: "moestuinploeg", user: "joris", role: "member" as const, status: "requested" as const },
  ];

  const attendances = [
    { event: "zaterdag-tuindag", user: "sanne", status: "attending" as const },
    { event: "bijen-open-dag", user: "joris", status: "attending" as const },
    { event: "bijen-open-dag", user: "sanne", status: "maybe" as const },
  ];

  const stamp = (offset: number, time: string) => new Date(`${date(offset)}T${time}:00Z`).toISOString();
  const annotations = [
    {
      slug: "anno-demo-palmkool",
      on: { type: "post", slug: "de-eerste-boerenkool", href: "/blog/de-eerste-boerenkool" },
      author: "joris",
      created: stamp(-2, "09:12"),
      motivation: "commenting" as const,
      quote: "Volgend jaar willen we ook palmkool proberen.",
      text: "Goed plan! Ik heb nog zaad van vorig jaar, dat breng ik zaterdag mee.",
    },
    {
      slug: "anno-demo-tas",
      on: { type: "post", slug: "de-eerste-boerenkool", href: "/blog/de-eerste-boerenkool" },
      author: "sanne",
      created: stamp(-2, "17:40"),
      motivation: "questioning" as const,
      quote: "Neem een tas mee",
      text: "Of een krat: de kool is nat van de dauw.",
    },
    {
      slug: "anno-demo-tros",
      on: { type: "post", slug: "bijen-in-de-winter", href: "/blog/bijen-in-de-winter" },
      author: "sanne",
      created: stamp(-6, "20:05"),
      motivation: "commenting" as const,
      quote: "houden ze het midden van de tros warm",
      text: "Mooi uitgelegd. Kunnen we op de open dag laten zien hoe zo'n tros eruitziet?",
    },
  ];

  return { site, themes, menu, pages, groups, events, posts, terms, memberships, attendances, annotations };
}
