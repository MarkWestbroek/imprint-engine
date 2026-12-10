import type { Catalog } from "@imprint/content-core";

/** The texts of the start page, per language. `titleAccent` is the part of the title set in the accent style. */
export type HomeTexts = {
  kicker: string;
  title: string;
  titleAccent: string;
  copy: string;
  discover: string;
  tryIt: string;
  proof: [string, string, string];
  cardsLabel: string;
  cards: { title: string; copy: string }[];
};

export const homeTexts = {
  nl: {
    kicker: "Publiceren zonder eenheidsworst",
    title: "Eén motor voor sites met een",
    titleAccent: "eigen gezicht.",
    copy: "Imprint geeft zelfstandige merk- en productsites een gedeelde basis voor content, vormgeving en historie, zonder ze op elkaar te laten lijken.",
    discover: "Ontdek Imprint",
    tryIt: "Probeer het zelf",
    proof: ["Visuele studio", "Volledige historie", "API-first"],
    cardsLabel: "Ontdek Imprint",
    cards: [
      { title: "Wat kan Imprint?", copy: "Van visuele paginaopbouw tot versiehistorie en API." },
      { title: "Wat is ermee gemaakt?", copy: "Acht sites, van productsite tot taaltraining." },
      { title: "Wie zit erachter?", copy: "De maker, wat je zeker hebt, en het merk." },
    ],
  },
  en: {
    kicker: "Publishing without the sameness",
    title: "One engine for sites with a",
    titleAccent: "face of their own.",
    copy: "Imprint gives independent brand and product sites a shared base for content, design and history, without making them look alike.",
    discover: "Discover Imprint",
    tryIt: "Try it yourself",
    proof: ["Visual studio", "Full history", "API-first"],
    cardsLabel: "Discover Imprint",
    cards: [
      { title: "What can Imprint do?", copy: "From building pages visually to version history and an API." },
      { title: "What has been made with it?", copy: "Eight sites, from a product site to a language course." },
      { title: "Who is behind it?", copy: "The maker, what you can count on, and the brand." },
    ],
  },
} satisfies Catalog<HomeTexts>;
