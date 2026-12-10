import { messagesFor, type Catalog } from "@imprint/content-core";

/** The fixed texts of this site's own widgets (showcase, plugin catalogue), per language. */
export type WidgetTexts = {
  fullSize: string;
  inUseOn: string;
  noLiveSite: string;
  tryInDemo: string;
  viewCode: string;
  noPlugins: string;
  theme: string;
  /** How a site's status reads; the stored values are the Dutch ones. */
  status: Record<"live" | "besloten" | "in aanbouw", string>;
};

export const widgetTexts = {
  nl: {
    fullSize: "het beeld op volle grootte",
    inUseOn: "In gebruik op",
    noLiveSite: "nog geen live site",
    tryInDemo: "Probeer het in de demo",
    viewCode: "Bekijk de code",
    noPlugins: "geen: alleen pagina's en widgets",
    theme: "Thema",
    status: { live: "live", besloten: "besloten", "in aanbouw": "in aanbouw" },
  },
  en: {
    fullSize: "the picture at full size",
    inUseOn: "In use on",
    noLiveSite: "no live site yet",
    tryInDemo: "Try it in the demo",
    viewCode: "View the code",
    noPlugins: "none: only pages and widgets",
    theme: "Theme",
    status: { live: "live", besloten: "members only", "in aanbouw": "under construction" },
  },
} satisfies Catalog<WidgetTexts>;

/** The texts in the page's language (WidgetContext.locale); Dutch, the site's own, where the context names none. */
export const widgetTextsFor = (locale: string = "nl"): WidgetTexts => messagesFor(widgetTexts, locale);
