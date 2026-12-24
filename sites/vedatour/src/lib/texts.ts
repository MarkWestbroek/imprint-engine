import { messagesFor, type Catalog } from "@imprint/content-core/messages";

/** The fixed texts of the header and footer. French, German, Bulgarian, Spanish and Polish: to be read by a native speaker. */
type Texts = { home: string; menu: string; language: string; line: string; privacy: string; madeWith: string };

const texts = {
  en: { home: "Veda Tour, to the home page", menu: "Main menu", language: "Language", line: "Opening the heart with Vedaji", privacy: "Privacy", madeWith: "Made with Imprint" },
  nl: { home: "Veda Tour, naar de startpagina", menu: "Hoofdmenu", language: "Taal", line: "Het hart openen met Vedaji", privacy: "Privacy", madeWith: "Gemaakt met Imprint" },
  fr: { home: "Veda Tour, vers la page d'accueil", menu: "Menu principal", language: "Langue", line: "Ouvrir le cœur avec Vedaji", privacy: "Confidentialité", madeWith: "Réalisé avec Imprint" },
  de: { home: "Veda Tour, zur Startseite", menu: "Hauptmenü", language: "Sprache", line: "Das Herz öffnen mit Vedaji", privacy: "Datenschutz", madeWith: "Erstellt mit Imprint" },
  bg: { home: "Veda Tour, към началната страница", menu: "Главно меню", language: "Език", line: "Отваряне на сърцето с Ведаджи", privacy: "Поверителност", madeWith: "Създадено с Imprint" },
  es: { home: "Veda Tour, a la página de inicio", menu: "Menú principal", language: "Idioma", line: "Abrir el corazón con Vedaji", privacy: "Privacidad", madeWith: "Hecho con Imprint" },
  pl: { home: "Veda Tour, do strony głównej", menu: "Menu główne", language: "Język", line: "Otwieranie serca z Vedaji", privacy: "Prywatność", madeWith: "Zrobione w Imprint" },
} satisfies Catalog<Texts>;

export const textsFor = (locale: string): Texts => messagesFor(texts, locale);
