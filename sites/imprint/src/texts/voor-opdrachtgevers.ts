import type { Catalog } from "@imprint/content-core";

/** The texts of /voor-opdrachtgevers, per language. `file` is the document under public/ in that language. */
export type ClientsTexts = {
  file: string;
  metaTitle: string;
  metaDescription: string;
  hero: { kicker: string; title: string; copy: string };
  /** The note for people who work with an AI assistant; `noteLead` is set bold. */
  noteLead: string;
  note: string;
};

export const clientsTexts = {
  nl: {
    file: "/voor-opdrachtgevers.md",
    metaTitle: "Een website laten bouwen",
    metaDescription: "Wat Imprint kan en niet kan, met een sjabloon voor de eisen: voor opdrachtgevers en hun AI-assistent.",
    hero: {
      kicker: "Voor opdrachtgevers",
      title: "Een website laten bouwen met Imprint.",
      copy: "Wat er kan, wat maatwerk is en wat niet kan, met een sjabloon voor je eisen. Geschreven voor jou én voor de AI-assistent die je helpt.",
    },
    noteLead: "Werk je met Claude?",
    note: "Download dit document en zet het in een Project bij de projectkennis. Dan kent elk gesprek in dat project de mogelijkheden van Imprint, en helpt Claude je het sjabloon onderaan in te vullen. Met een andere assistent: plak het document aan het begin van het gesprek. Ook in het Engels en Pools.",
  },
  en: {
    file: "/voor-opdrachtgevers.en.md",
    metaTitle: "Have a website built",
    metaDescription: "What Imprint can and cannot do, with a template for your requirements: for clients and their AI assistant.",
    hero: {
      kicker: "For clients",
      title: "Have a website built with Imprint.",
      copy: "What is possible, what is custom work and what is not possible, with a template for your requirements. Written for you and for the AI assistant that helps you.",
    },
    noteLead: "Do you work with Claude?",
    note: "Download this document and add it to the project knowledge of a Project. Every conversation in that project then knows what Imprint can do, and Claude helps you fill in the template at the bottom. With another assistant: paste the document at the start of the conversation. Also in Dutch and Polish.",
  },
} satisfies Catalog<ClientsTexts>;
