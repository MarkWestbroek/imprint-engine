import type { Catalog } from "@imprint/content-core";

type Block = { title: string; copy: string };

/** The texts of /mogelijkheden, per language. `scene` is the drawn studio (an illustration, not a screenshot). */
export type FeaturesTexts = {
  metaTitle: string;
  hero: { kicker: string; title: string; copy: string };
  studio: { kicker: string; title: string; copy: string; tryIt: string };
  scene: {
    label: string;
    panel: string;
    selected: string;
    widget: string;
    view: string;
    grid: string;
    list: string;
    count: string;
    save: string;
    address: string;
    kicker: string;
    title: string;
    selection: string;
  };
  system: { kicker: string; title: string };
  capabilities: [Block, Block, Block, Block];
  principlesKicker: string;
  principles: [Block, Block, Block];
};

export const featuresTexts = {
  nl: {
    metaTitle: "Mogelijkheden",
    hero: { kicker: "Mogelijkheden", title: "De pagina is de werkplek.", copy: "Imprint brengt visuele redactie, gestructureerde content en betrouwbare historie samen." },
    studio: {
      kicker: "Dit is geen klassiek CMS",
      title: "Werk direct in het resultaat.",
      copy: "Een team bouwt betekenisvolle pagina's uit echte content, precies in de vormgeving waarin bezoekers die straks zien.",
      tryIt: "Probeer de studio zelf",
    },
    scene: {
      label: "Conceptuele weergave van de Imprint-studio",
      panel: "Paginaopbouw",
      selected: "Geselecteerde widget",
      widget: "Producten",
      view: "Weergave",
      grid: "Raster",
      list: "Lijst",
      count: "Aantal",
      save: "Wijzigingen opslaan",
      address: "ateliernoord.nl / collectie",
      kicker: "Nieuwe collectie",
      title: "Objecten met een verhaal.",
      selection: "Products · raster",
    },
    system: { kicker: "Eén samenhangend systeem", title: "Meer dan pagina's vullen." },
    capabilities: [
      { title: "Bouwen in de echte pagina", copy: "Redacteuren combineren rijen, vakken en widgets in een visuele studio. Geen abstract formulier, maar direct het resultaat." },
      { title: "Inhoud die samenhangt", copy: "Producten, componenten, releases, wiki's en pagina's delen één gevalideerd contentmodel en weten naar elkaar te verwijzen." },
      { title: "Elke versie blijft bestaan", copy: "Iedere save schrijft geschiedenis. Bekijk de site op een ander moment, plan vooruit of herstel een eerdere versie." },
      { title: "Open voor andere systemen", copy: "Projecten kunnen hun eigen releases en documentatie publiceren via de API, zonder de redactie buitenspel te zetten." },
    ],
    principlesKicker: "Ontwerpprincipes",
    principles: [
      { title: "Betrouwbaar", copy: "Validatie, relaties en historie zijn onderdeel van de motor, niet van goede bedoelingen." },
      { title: "Eigenzinnig", copy: "Iedere imprint heeft een eigen catalogus, thema en presentatie. De motor dicteert geen huisstijl." },
      { title: "Uitwisselbaar", copy: "Sites en externe projecten praten via een helder contentcontract met dezelfde bron." },
    ],
  },
  en: {
    metaTitle: "Features",
    hero: { kicker: "Features", title: "The page is the workplace.", copy: "Imprint brings visual editing, structured content and a reliable history together." },
    studio: {
      kicker: "This is not a classic CMS",
      title: "Work directly in the result.",
      copy: "A team builds meaningful pages from real content, in exactly the design visitors will see.",
      tryIt: "Try the studio yourself",
    },
    scene: {
      label: "Conceptual drawing of the Imprint studio",
      panel: "Page layout",
      selected: "Selected widget",
      widget: "Products",
      view: "View",
      grid: "Grid",
      list: "List",
      count: "Number",
      save: "Save changes",
      address: "ateliernoord.nl / collection",
      kicker: "New collection",
      title: "Objects with a story.",
      selection: "Products · grid",
    },
    system: { kicker: "One coherent system", title: "More than filling pages." },
    capabilities: [
      { title: "Building in the real page", copy: "Editors combine rows, cells and widgets in a visual studio. Not an abstract form, but the result itself." },
      { title: "Content that hangs together", copy: "Products, components, releases, wikis and pages share one validated content model and can refer to each other." },
      { title: "Every version stays", copy: "Each save writes history. View the site as it was at another moment, plan ahead or restore an earlier version." },
      { title: "Open to other systems", copy: "Projects can publish their own releases and documentation through the API, without sidelining the editors." },
    ],
    principlesKicker: "Design principles",
    principles: [
      { title: "Reliable", copy: "Validation, relations and history are part of the engine, not of good intentions." },
      { title: "Distinctive", copy: "Each imprint has its own catalogue, theme and presentation. The engine dictates no house style." },
      { title: "Interchangeable", copy: "Sites and external projects talk to the same source through a clear content contract." },
    ],
  },
} satisfies Catalog<FeaturesTexts>;
