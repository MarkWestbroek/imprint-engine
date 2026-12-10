import type { Catalog } from "@imprint/content-core";

/**
 * The fixed texts of this site's header and footer, per language
 * (design/meertaligheid.md layer 2). Dutch is the site's language; English is
 * the translation under /en (layer 4).
 */
export type SiteMessages = {
  homeLabel: string;
  mainNavigation: string;
  openMenu: string;
  language: string;
  viewCode: string;
  footerLine: string;
  nav: { features: string; made: string; plugins: string; widgets: string; about: string; clients: string; demo: string };
};

export const siteMessages = {
  en: {
    homeLabel: "Imprint, to the home page",
    mainNavigation: "Main navigation",
    openMenu: "Open menu",
    language: "Language",
    viewCode: "View the code",
    footerLine: "Developed from a real product site, not from an empty template.",
    nav: { features: "Features", made: "Made with Imprint", plugins: "Plugins", widgets: "Widgets", clients: "Have a website built", about: "About", demo: "Try it" },
  },
  nl: {
    homeLabel: "Imprint, naar home",
    mainNavigation: "Hoofdnavigatie",
    openMenu: "Menu openen",
    language: "Taal",
    viewCode: "Bekijk de code",
    footerLine: "Ontwikkeld vanuit een echte productsite, niet vanuit een leeg template.",
    nav: { features: "Mogelijkheden", made: "Gemaakt met Imprint", plugins: "Plugins", widgets: "Widgets", clients: "Website laten bouwen", about: "Over", demo: "Probeer" },
  },
} satisfies Catalog<SiteMessages>;
