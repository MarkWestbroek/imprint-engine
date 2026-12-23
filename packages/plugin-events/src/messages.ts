import type { Catalog } from "@imprint/content-core/messages"; // the subpath: this file is also used from client parts

/**
 * The fixed texts of the agenda, per language (design/meertaligheid.md layer
 * 2): the overview, an event's page, the map and signing up. The forms with
 * which members plan events are still Dutch. The French, German and Bulgarian
 * texts are a first translation, to be read by a native speaker.
 */
export type EventsMessages = {
  agenda: string;
  event: string;
  over: string;
  when: string;
  timeToCome: string;
  where: string;
  place: string;
  alsoOnline: string;
  online: string;
  andOnline: string;
  organizer: string;
  signUp: string;
  maximum: (n: number) => string;
  links: string;
  moreInfo: string;
  tickets: string;
  tags: string;
  none: string;
  earlier: (n: number) => string;
  wholeAgenda: string;
  map: string;
  zoomIn: string;
  zoomOut: string;
  answers: { attending: string; maybe: string; not: string };
  attending: (n: number) => string;
  maybe: (n: number) => string;
  notComing: (n: number) => string;
  full: string;
  loading: string;
  login: string;
  verifyFirst: string;
  withdraw: string;
  viewAttendees: string;
  consent: (organizer: string) => string;
  failed: string;
  errors: Record<AttendError, string>;
  attendeesOf: (title: string) => string;
  mailAll: (n: number) => string;
  since: string;
  noAttendees: string;
  consentNote: string;
};

/** Why signing up was refused; the client shows it in the visitor's language. */
export type AttendError = "unknown-event" | "login" | "unknown-user" | "verify" | "no-signup" | "past" | "full";

/** What a component that is told no language uses: the agenda was Dutch before it had languages. */
export const EVENTS_LOCALE = "nl";

export const messages = {
  en: {
    agenda: "Events",
    event: "Event",
    over: "past",
    when: "When",
    timeToCome: "time to be announced",
    where: "Where",
    place: "location",
    alsoOnline: "You can also join online",
    online: "online",
    andOnline: "also online",
    organizer: "Organiser",
    signUp: "Sign up",
    maximum: (n) => `At most ${n} participants`,
    links: "Links",
    moreInfo: "More information",
    tickets: "Tickets",
    tags: "Tags",
    none: "No events.",
    earlier: (n) => `Past events (${n})`,
    wholeAgenda: "All events",
    map: "Events on the map",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    answers: { attending: "I'm coming", maybe: "Maybe", not: "I'm not coming" },
    attending: (n) => `${n} coming`,
    maybe: (n) => `${n} maybe`,
    notComing: (n) => `${n} not coming`,
    full: "full",
    loading: "Loading sign-up…",
    login: "Log in to sign up",
    verifyFirst: "Confirm your email address first to sign up.",
    withdraw: "Withdraw",
    viewAttendees: "View sign-ups",
    consent: (o) =>
      `By choosing, you agree that the organiser${o ? ` (${o})` : ""} sees your name and email address to inform you about this event. Sign-ups are cleared after the event; you can withdraw at any time.`,
    failed: "That did not work.",
    errors: {
      "unknown-event": "Unknown event.",
      login: "Log in first.",
      "unknown-user": "Unknown user.",
      verify: "Confirm your email address first.",
      "no-signup": "This event has no sign-up.",
      past: "This event is over.",
      full: "Full: the maximum number of participants has been reached. You can still choose 'maybe'.",
    },
    attendeesOf: (title) => `Sign-ups: ${title}`,
    mailAll: (n) => `Email everyone who is (maybe) coming (${n})`,
    since: "since",
    noAttendees: "No sign-ups yet.",
    consentNote: "When signing up, members agreed that the organiser sees their name and email address for this event. Use them only for that.",
  },
  nl: {
    agenda: "Agenda",
    event: "Evenement",
    over: "geweest",
    when: "Wanneer",
    timeToCome: "tijd volgt",
    where: "Waar",
    place: "locatie",
    alsoOnline: "Ook online bij te wonen",
    online: "online",
    andOnline: "ook online",
    organizer: "Organisatie",
    signUp: "Aanmelden",
    maximum: (n) => `Maximaal ${n} deelnemers`,
    links: "Links",
    moreInfo: "Meer informatie",
    tickets: "Tickets",
    tags: "Tags",
    none: "Geen evenementen.",
    earlier: (n) => `Eerder (${n})`,
    wholeAgenda: "Hele agenda",
    map: "Evenementen op de kaart",
    zoomIn: "Inzoomen",
    zoomOut: "Uitzoomen",
    answers: { attending: "Ik kom", maybe: "Misschien", not: "Ik kom niet" },
    attending: (n) => `${n} ${n === 1 ? "komt" : "komen"}`,
    maybe: (n) => `${n} misschien`,
    notComing: (n) => `${n} ${n === 1 ? "komt" : "komen"} niet`,
    full: "vol",
    loading: "Aanmelden…",
    login: "Inloggen om je aan te melden",
    verifyFirst: "Bevestig eerst je e-mailadres om je aan te melden.",
    withdraw: "Aanmelding intrekken",
    viewAttendees: "Aanmeldingen bekijken",
    consent: (o) =>
      `Met je keuze ga je ermee akkoord dat de organisatie${o ? ` (${o})` : ""} je naam en e-mailadres ziet om je over dit evenement te informeren. Na afloop worden de aanmeldingen opgeruimd; intrekken kan altijd.`,
    failed: "Dat lukte niet.",
    errors: {
      "unknown-event": "Onbekend evenement.",
      login: "Log eerst in.",
      "unknown-user": "Onbekende gebruiker.",
      verify: "Bevestig eerst je e-mailadres.",
      "no-signup": "Voor dit evenement is geen aanmelding.",
      past: "Dit evenement is al geweest.",
      full: "Vol: het maximum aantal deelnemers is bereikt. Je kunt wel 'misschien' kiezen.",
    },
    attendeesOf: (title) => `Aanmeldingen: ${title}`,
    mailAll: (n) => `Mail iedereen die (misschien) komt (${n})`,
    since: "sinds",
    noAttendees: "Nog geen aanmeldingen.",
    consentNote: "De leden gaven bij het aanmelden toestemming dat de organisatie naam en e-mailadres ziet voor dit evenement. Gebruik ze alleen daarvoor.",
  },
  fr: {
    agenda: "Agenda",
    event: "Événement",
    over: "passé",
    when: "Quand",
    timeToCome: "horaire à confirmer",
    where: "Où",
    place: "lieu",
    alsoOnline: "Participation en ligne possible",
    online: "en ligne",
    andOnline: "aussi en ligne",
    organizer: "Organisation",
    signUp: "Inscription",
    maximum: (n) => `${n} participants au maximum`,
    links: "Liens",
    moreInfo: "Plus d'informations",
    tickets: "Billets",
    tags: "Mots-clés",
    none: "Aucun événement.",
    earlier: (n) => `Événements passés (${n})`,
    wholeAgenda: "Tout l'agenda",
    map: "Les événements sur la carte",
    zoomIn: "Zoomer",
    zoomOut: "Dézoomer",
    answers: { attending: "Je viens", maybe: "Peut-être", not: "Je ne viens pas" },
    attending: (n) => `${n} ${n > 1 ? "viennent" : "vient"}`,
    maybe: (n) => `${n} peut-être`,
    notComing: (n) => `${n} ne ${n > 1 ? "viennent" : "vient"} pas`,
    full: "complet",
    loading: "Chargement de l'inscription…",
    login: "Se connecter pour s'inscrire",
    verifyFirst: "Confirmez d'abord votre adresse e-mail pour vous inscrire.",
    withdraw: "Annuler mon inscription",
    viewAttendees: "Voir les inscriptions",
    consent: (o) =>
      `En faisant votre choix, vous acceptez que l'organisation${o ? ` (${o})` : ""} voie votre nom et votre adresse e-mail pour vous informer sur cet événement. Les inscriptions sont supprimées après l'événement ; vous pouvez annuler à tout moment.`,
    failed: "Cela n'a pas fonctionné.",
    errors: {
      "unknown-event": "Événement inconnu.",
      login: "Connectez-vous d'abord.",
      "unknown-user": "Utilisateur inconnu.",
      verify: "Confirmez d'abord votre adresse e-mail.",
      "no-signup": "Cet événement est sans inscription.",
      past: "Cet événement est passé.",
      full: "Complet : le nombre maximum de participants est atteint. Vous pouvez encore choisir « peut-être ».",
    },
    attendeesOf: (title) => `Inscriptions : ${title}`,
    mailAll: (n) => `Écrire à toutes les personnes qui viennent (peut-être) (${n})`,
    since: "depuis le",
    noAttendees: "Pas encore d'inscriptions.",
    consentNote: "En s'inscrivant, les membres ont accepté que l'organisation voie leur nom et leur adresse e-mail pour cet événement. Ne les utilisez que pour cela.",
  },
  de: {
    agenda: "Termine",
    event: "Veranstaltung",
    over: "vorbei",
    when: "Wann",
    timeToCome: "Uhrzeit folgt",
    where: "Wo",
    place: "Ort",
    alsoOnline: "Teilnahme auch online möglich",
    online: "online",
    andOnline: "auch online",
    organizer: "Veranstalter",
    signUp: "Anmeldung",
    maximum: (n) => `Höchstens ${n} Teilnehmende`,
    links: "Links",
    moreInfo: "Weitere Informationen",
    tickets: "Tickets",
    tags: "Schlagwörter",
    none: "Keine Veranstaltungen.",
    earlier: (n) => `Vergangene Termine (${n})`,
    wholeAgenda: "Alle Termine",
    map: "Veranstaltungen auf der Karte",
    zoomIn: "Vergrößern",
    zoomOut: "Verkleinern",
    answers: { attending: "Ich komme", maybe: "Vielleicht", not: "Ich komme nicht" },
    attending: (n) => `${n} ${n === 1 ? "kommt" : "kommen"}`,
    maybe: (n) => `${n} vielleicht`,
    notComing: (n) => `${n} ${n === 1 ? "kommt" : "kommen"} nicht`,
    full: "ausgebucht",
    loading: "Anmeldung wird geladen…",
    login: "Einloggen, um dich anzumelden",
    verifyFirst: "Bestätige zuerst deine E-Mail-Adresse, um dich anzumelden.",
    withdraw: "Anmeldung zurückziehen",
    viewAttendees: "Anmeldungen ansehen",
    consent: (o) =>
      `Mit deiner Wahl stimmst du zu, dass der Veranstalter${o ? ` (${o})` : ""} deinen Namen und deine E-Mail-Adresse sieht, um dich über diese Veranstaltung zu informieren. Nach der Veranstaltung werden die Anmeldungen gelöscht; du kannst sie jederzeit zurückziehen.`,
    failed: "Das hat nicht geklappt.",
    errors: {
      "unknown-event": "Unbekannte Veranstaltung.",
      login: "Logge dich zuerst ein.",
      "unknown-user": "Unbekannter Benutzer.",
      verify: "Bestätige zuerst deine E-Mail-Adresse.",
      "no-signup": "Für diese Veranstaltung gibt es keine Anmeldung.",
      past: "Diese Veranstaltung ist vorbei.",
      full: "Ausgebucht: Die Höchstzahl der Teilnehmenden ist erreicht. Du kannst noch „vielleicht“ wählen.",
    },
    attendeesOf: (title) => `Anmeldungen: ${title}`,
    mailAll: (n) => `E-Mail an alle, die (vielleicht) kommen (${n})`,
    since: "seit",
    noAttendees: "Noch keine Anmeldungen.",
    consentNote: "Die Mitglieder haben bei der Anmeldung zugestimmt, dass der Veranstalter Namen und E-Mail-Adresse für diese Veranstaltung sieht. Verwende sie nur dafür.",
  },
  bg: {
    agenda: "Събития",
    event: "Събитие",
    over: "отминало",
    when: "Кога",
    timeToCome: "часът ще бъде обявен",
    where: "Къде",
    place: "място",
    alsoOnline: "Възможно е и онлайн участие",
    online: "онлайн",
    andOnline: "и онлайн",
    organizer: "Организатор",
    signUp: "Записване",
    maximum: (n) => `Най-много участници: ${n}`,
    links: "Връзки",
    moreInfo: "Повече информация",
    tickets: "Билети",
    tags: "Етикети",
    none: "Няма събития.",
    earlier: (n) => `Минали събития (${n})`,
    wholeAgenda: "Всички събития",
    map: "Събитията на картата",
    zoomIn: "Увеличаване",
    zoomOut: "Намаляване",
    answers: { attending: "Ще дойда", maybe: "Може би", not: "Няма да дойда" },
    attending: (n) => `Ще дойдат: ${n}`,
    maybe: (n) => `може би: ${n}`,
    notComing: (n) => `няма да дойдат: ${n}`,
    full: "няма свободни места",
    loading: "Зареждане на записването…",
    login: "Влезте, за да се запишете",
    verifyFirst: "Първо потвърдете имейл адреса си, за да се запишете.",
    withdraw: "Отказ от записването",
    viewAttendees: "Преглед на записаните",
    consent: (o) =>
      `С избора си се съгласявате организаторът${o ? ` (${o})` : ""} да вижда името и имейл адреса ви, за да ви информира за това събитие. След събитието записванията се изтриват; можете да се откажете по всяко време.`,
    failed: "Не се получи.",
    errors: {
      "unknown-event": "Непознато събитие.",
      login: "Първо влезте в профила си.",
      "unknown-user": "Непознат потребител.",
      verify: "Първо потвърдете имейл адреса си.",
      "no-signup": "За това събитие няма записване.",
      past: "Това събитие вече е минало.",
      full: "Няма места: достигнат е максималният брой участници. Все още можете да изберете „може би“.",
    },
    attendeesOf: (title) => `Записани: ${title}`,
    mailAll: (n) => `Имейл до всички, които (може би) ще дойдат (${n})`,
    since: "от",
    noAttendees: "Все още няма записани.",
    consentNote: "При записването членовете са се съгласили организаторът да вижда името и имейл адреса им за това събитие. Използвайте ги само за това.",
  },
  es: {
    agenda: "Agenda",
    event: "Evento",
    over: "pasado",
    when: "Cuándo",
    timeToCome: "hora por anunciar",
    where: "Dónde",
    place: "lugar",
    alsoOnline: "También puedes participar en línea",
    online: "en línea",
    andOnline: "también en línea",
    organizer: "Organiza",
    signUp: "Inscripción",
    maximum: (n) => `Máximo ${n} participantes`,
    links: "Enlaces",
    moreInfo: "Más información",
    tickets: "Entradas",
    tags: "Etiquetas",
    none: "No hay eventos.",
    earlier: (n) => `Eventos pasados (${n})`,
    wholeAgenda: "Toda la agenda",
    map: "Eventos en el mapa",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    answers: { attending: "Voy", maybe: "Quizá", not: "No voy" },
    attending: (n) => `${n} van`,
    maybe: (n) => `${n} quizá`,
    notComing: (n) => `${n} no van`,
    full: "completo",
    loading: "Cargando la inscripción…",
    login: "Inicia sesión para inscribirte",
    verifyFirst: "Confirma primero tu dirección de correo para inscribirte.",
    withdraw: "Darme de baja",
    viewAttendees: "Ver inscripciones",
    consent: (o) =>
      `Al elegir, aceptas que quien organiza${o ? ` (${o})` : ""} vea tu nombre y tu dirección de correo para informarte sobre este evento. Las inscripciones se borran después del evento; puedes darte de baja en cualquier momento.`,
    failed: "No ha funcionado.",
    errors: {
      "unknown-event": "Evento desconocido.",
      login: "Inicia sesión primero.",
      "unknown-user": "Usuario desconocido.",
      verify: "Confirma primero tu dirección de correo.",
      "no-signup": "Este evento no tiene inscripción.",
      past: "Este evento ya ha pasado.",
      full: "Completo: se ha alcanzado el número máximo de participantes. Aún puedes elegir «quizá».",
    },
    attendeesOf: (title) => `Inscripciones: ${title}`,
    mailAll: (n) => `Escribir a todas las personas que (quizá) van (${n})`,
    since: "desde",
    noAttendees: "Todavía no hay inscripciones.",
    consentNote: "Al inscribirse, los miembros aceptaron que quien organiza vea su nombre y su dirección de correo para este evento. Úsalos solo para eso.",
  },
} satisfies Catalog<EventsMessages>;
