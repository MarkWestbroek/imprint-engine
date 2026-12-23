import { messagesFor, type Catalog } from "@imprint/content-core/messages";
import type { OrderError } from "./service";

/**
 * The texts for the buyer, on the page and in the mail. The button says that
 * ordering means paying, as European consumer law asks ("zahlungspflichtig
 * bestellen"). French, German and Bulgarian: to be read by a native speaker.
 */
export type Texts = {
  tickets: string;
  free: string;
  soldOut: string;
  name: string;
  email: string;
  emailHint: string;
  total: string;
  pay: string;
  reserve: string;
  busy: string;
  test: string;
  terms: string;
  termsLink: string;
  privacy: string;
  errors: Record<OrderError | "terms" | "busy" | "failed", string>;
  order: string;
  ticket: string;
  loading: string;
  unknown: string;
  paidTitle: string;
  mailed: (email: string) => string;
  keepPage: string;
  pendingTitle: string;
  pending: string;
  notYet: string;
  resume: string;
  stopped: Record<"canceled" | "expired" | "failed", string>;
  notPaid: string;
  again: string;
  number: string;
  when: string;
  where: string;
  showCode: string;
  qrAlt: string;
  valid: string;
  onName: string;
  mailSubject: (title: string) => string;
  mailHello: (name: string) => string;
  mailThanks: (title: string) => string;
  mailTickets: (n: number) => string;
  mailPage: string;
  demoTitle: string;
  demoIntro: string;
  demoClosed: string;
};

const texts = {
  en: {
    tickets: "Tickets",
    free: "free",
    soldOut: "sold out",
    name: "Name",
    email: "Email address",
    emailHint: "We send your tickets here.",
    total: "Total",
    pay: "Order and pay",
    reserve: "Get tickets",
    busy: "One moment…",
    test: "Test mode: no real money is charged, and these tickets are not valid.",
    terms: "I agree to the",
    termsLink: "terms of sale",
    privacy: "We use your name and email address only for this order.",
    errors: {
      closed: "Tickets are no longer for sale.",
      name: "Fill in your name.",
      email: "That email address does not look right.",
      nothing: "Choose at least one ticket.",
      "sold-out": "There are not enough tickets left. Choose fewer.",
      payment: "The payment page is not available right now. Nothing was charged; please try again later.",
      terms: "Agree to the terms of sale first.",
      busy: "Too many orders in a row. Try again in ten minutes.",
      failed: "That did not work. Please try again.",
    },
    order: "Your order",
    ticket: "Ticket",
    loading: "Loading…",
    unknown: "We do not know this order. Is the link complete?",
    paidTitle: "Your tickets are ready",
    mailed: (e) => `We sent them to ${e}.`,
    keepPage: "Keep the link to this page: this is where your tickets are.",
    pendingTitle: "Waiting for your payment",
    pending: "This page updates itself as soon as the payment has arrived.",
    notYet: "Did you not pay yet?",
    resume: "Go on to the payment",
    stopped: { canceled: "You cancelled the payment.", expired: "The payment took too long.", failed: "The payment did not go through." },
    notPaid: "Nothing was ordered and your tickets are free again.",
    again: "Try again",
    number: "Order number",
    when: "When",
    where: "Where",
    showCode: "Show this code at the door, on your phone or on paper.",
    qrAlt: "QR code of this ticket",
    valid: "This ticket is valid.",
    onName: "In the name of",
    mailSubject: (t) => `Your tickets: ${t}`,
    mailHello: (n) => `Hello ${n},`,
    mailThanks: (t) => `Thank you for your order for "${t}".`,
    mailTickets: (n) => (n === 1 ? "Your ticket is attached. Show the QR code at the door." : `Your ${n} tickets are attached. Show the QR codes at the door.`),
    mailPage: "You can also see your order here:",
    demoTitle: "Trial purchase",
    demoIntro: "See how buying a ticket works. Nothing is charged. Choose any payment method and bank, and then “Paid” on the test screen. A made-up name and email address will do.",
    demoClosed: "The trial purchase is closed at the moment.",
  },
  nl: {
    tickets: "Tickets",
    free: "gratis",
    soldOut: "uitverkocht",
    name: "Naam",
    email: "E-mailadres",
    emailHint: "Hier sturen we je tickets heen.",
    total: "Totaal",
    pay: "Bestellen en betalen",
    reserve: "Tickets bestellen",
    busy: "Een moment…",
    test: "Testmodus: er wordt geen echt geld afgeschreven en deze tickets zijn niet geldig.",
    terms: "Ik ga akkoord met de",
    termsLink: "verkoopvoorwaarden",
    privacy: "We gebruiken je naam en e-mailadres alleen voor deze bestelling.",
    errors: {
      closed: "De ticketverkoop is gesloten.",
      name: "Vul je naam in.",
      email: "Dat e-mailadres lijkt niet te kloppen.",
      nothing: "Kies minstens één ticket.",
      "sold-out": "Er zijn niet genoeg tickets meer. Kies er minder.",
      payment: "De betaalpagina is nu niet bereikbaar. Er is niets afgeschreven; probeer het later nog eens.",
      terms: "Ga eerst akkoord met de verkoopvoorwaarden.",
      busy: "Te veel bestellingen achter elkaar. Probeer het over tien minuten nog eens.",
      failed: "Dat lukte niet. Probeer het nog eens.",
    },
    order: "Je bestelling",
    ticket: "Ticket",
    loading: "Laden…",
    unknown: "We kennen deze bestelling niet. Is de link compleet?",
    paidTitle: "Je tickets staan klaar",
    mailed: (e) => `We hebben ze gestuurd naar ${e}.`,
    keepPage: "Bewaar de link naar deze pagina: hier staan je tickets.",
    pendingTitle: "We wachten op je betaling",
    pending: "Deze pagina werkt zichzelf bij zodra de betaling binnen is.",
    notYet: "Heb je nog niet betaald?",
    resume: "Ga verder met betalen",
    stopped: { canceled: "Je hebt de betaling geannuleerd.", expired: "De betaling duurde te lang.", failed: "De betaling is niet gelukt." },
    notPaid: "Er is niets besteld en je tickets zijn weer vrij.",
    again: "Opnieuw proberen",
    number: "Bestelnummer",
    when: "Wanneer",
    where: "Waar",
    showCode: "Laat deze code zien bij de ingang, op je telefoon of op papier.",
    qrAlt: "QR-code van dit ticket",
    valid: "Dit ticket is geldig.",
    onName: "Op naam van",
    mailSubject: (t) => `Je tickets: ${t}`,
    mailHello: (n) => `Hallo ${n},`,
    mailThanks: (t) => `Bedankt voor je bestelling voor "${t}".`,
    mailTickets: (n) => (n === 1 ? "Je ticket zit bij deze mail. Laat de QR-code zien bij de ingang." : `Je ${n} tickets zitten bij deze mail. Laat de QR-codes zien bij de ingang.`),
    mailPage: "Je bestelling staat ook hier:",
    demoTitle: "Proefaankoop",
    demoIntro: "Bekijk hoe je een ticket koopt. Er wordt niets afgeschreven. Kies een betaalmethode en een bank, en daarna “Betaald” op het testscherm. Een verzonnen naam en e-mailadres mag.",
    demoClosed: "De proefaankoop is nu gesloten.",
  },
  fr: {
    tickets: "Billets",
    free: "gratuit",
    soldOut: "complet",
    name: "Nom",
    email: "Adresse e-mail",
    emailHint: "Nous y envoyons vos billets.",
    total: "Total",
    pay: "Commander et payer",
    reserve: "Obtenir des billets",
    busy: "Un instant…",
    test: "Mode test : aucun montant réel n'est débité et ces billets ne sont pas valables.",
    terms: "J'accepte les",
    termsLink: "conditions de vente",
    privacy: "Nous utilisons votre nom et votre adresse e-mail uniquement pour cette commande.",
    errors: {
      closed: "La vente de billets est terminée.",
      name: "Indiquez votre nom.",
      email: "Cette adresse e-mail ne semble pas correcte.",
      nothing: "Choisissez au moins un billet.",
      "sold-out": "Il ne reste pas assez de billets. Choisissez-en moins.",
      payment: "La page de paiement n'est pas disponible pour le moment. Rien n'a été débité ; réessayez plus tard.",
      terms: "Acceptez d'abord les conditions de vente.",
      busy: "Trop de commandes à la suite. Réessayez dans dix minutes.",
      failed: "Cela n'a pas fonctionné. Réessayez.",
    },
    order: "Votre commande",
    ticket: "Billet",
    loading: "Chargement…",
    unknown: "Nous ne connaissons pas cette commande. Le lien est-il complet ?",
    paidTitle: "Vos billets sont prêts",
    mailed: (e) => `Nous les avons envoyés à ${e}.`,
    keepPage: "Conservez le lien de cette page : vos billets s'y trouvent.",
    pendingTitle: "Nous attendons votre paiement",
    pending: "Cette page se met à jour dès que le paiement est arrivé.",
    notYet: "Vous n'avez pas encore payé ?",
    resume: "Continuer vers le paiement",
    stopped: { canceled: "Vous avez annulé le paiement.", expired: "Le paiement a pris trop de temps.", failed: "Le paiement n'a pas abouti." },
    notPaid: "Rien n'a été commandé et vos billets sont de nouveau disponibles.",
    again: "Réessayer",
    number: "Numéro de commande",
    when: "Quand",
    where: "Où",
    showCode: "Montrez ce code à l'entrée, sur votre téléphone ou sur papier.",
    qrAlt: "Code QR de ce billet",
    valid: "Ce billet est valable.",
    onName: "Au nom de",
    mailSubject: (t) => `Vos billets : ${t}`,
    mailHello: (n) => `Bonjour ${n},`,
    mailThanks: (t) => `Merci pour votre commande pour « ${t} ».`,
    mailTickets: (n) => (n === 1 ? "Votre billet est joint à cet e-mail. Montrez le code QR à l'entrée." : `Vos ${n} billets sont joints à cet e-mail. Montrez les codes QR à l'entrée.`),
    mailPage: "Vous pouvez aussi voir votre commande ici :",
    demoTitle: "Achat d'essai",
    demoIntro: "Découvrez comment acheter un billet. Rien n'est débité. Choisissez un moyen de paiement et une banque, puis « Payé » sur l'écran de test. Un nom et une adresse e-mail inventés suffisent.",
    demoClosed: "L'achat d'essai est fermé pour le moment.",
  },
  de: {
    tickets: "Tickets",
    free: "kostenlos",
    soldOut: "ausverkauft",
    name: "Name",
    email: "E-Mail-Adresse",
    emailHint: "Hierhin schicken wir deine Tickets.",
    total: "Gesamt",
    pay: "Zahlungspflichtig bestellen",
    reserve: "Tickets bestellen",
    busy: "Einen Moment…",
    test: "Testmodus: Es wird kein echtes Geld abgebucht, und diese Tickets sind nicht gültig.",
    terms: "Ich akzeptiere die",
    termsLink: "Verkaufsbedingungen",
    privacy: "Wir verwenden deinen Namen und deine E-Mail-Adresse nur für diese Bestellung.",
    errors: {
      closed: "Der Ticketverkauf ist beendet.",
      name: "Gib deinen Namen ein.",
      email: "Diese E-Mail-Adresse scheint nicht zu stimmen.",
      nothing: "Wähle mindestens ein Ticket.",
      "sold-out": "Es sind nicht mehr genug Tickets da. Wähle weniger.",
      payment: "Die Zahlungsseite ist gerade nicht erreichbar. Es wurde nichts abgebucht; versuche es später noch einmal.",
      terms: "Akzeptiere zuerst die Verkaufsbedingungen.",
      busy: "Zu viele Bestellungen hintereinander. Versuche es in zehn Minuten noch einmal.",
      failed: "Das hat nicht geklappt. Versuche es noch einmal.",
    },
    order: "Deine Bestellung",
    ticket: "Ticket",
    loading: "Wird geladen…",
    unknown: "Wir kennen diese Bestellung nicht. Ist der Link vollständig?",
    paidTitle: "Deine Tickets sind da",
    mailed: (e) => `Wir haben sie an ${e} geschickt.`,
    keepPage: "Bewahre den Link zu dieser Seite auf: Hier sind deine Tickets.",
    pendingTitle: "Wir warten auf deine Zahlung",
    pending: "Diese Seite aktualisiert sich, sobald die Zahlung eingegangen ist.",
    notYet: "Hast du noch nicht bezahlt?",
    resume: "Weiter zur Zahlung",
    stopped: { canceled: "Du hast die Zahlung abgebrochen.", expired: "Die Zahlung hat zu lange gedauert.", failed: "Die Zahlung hat nicht geklappt." },
    notPaid: "Es wurde nichts bestellt, und deine Tickets sind wieder frei.",
    again: "Noch einmal versuchen",
    number: "Bestellnummer",
    when: "Wann",
    where: "Wo",
    showCode: "Zeige diesen Code am Eingang, auf dem Handy oder auf Papier.",
    qrAlt: "QR-Code dieses Tickets",
    valid: "Dieses Ticket ist gültig.",
    onName: "Auf den Namen",
    mailSubject: (t) => `Deine Tickets: ${t}`,
    mailHello: (n) => `Hallo ${n},`,
    mailThanks: (t) => `Danke für deine Bestellung für „${t}“.`,
    mailTickets: (n) => (n === 1 ? "Dein Ticket hängt an dieser E-Mail. Zeige den QR-Code am Eingang." : `Deine ${n} Tickets hängen an dieser E-Mail. Zeige die QR-Codes am Eingang.`),
    mailPage: "Deine Bestellung findest du auch hier:",
    demoTitle: "Probekauf",
    demoIntro: "So funktioniert der Ticketkauf. Es wird nichts abgebucht. Wähle eine Zahlungsart und eine Bank und danach „Bezahlt“ auf dem Testbildschirm. Ein erfundener Name und eine erfundene E-Mail-Adresse genügen.",
    demoClosed: "Der Probekauf ist zurzeit geschlossen.",
  },
  bg: {
    tickets: "Билети",
    free: "безплатно",
    soldOut: "изчерпани",
    name: "Име",
    email: "Имейл адрес",
    emailHint: "Тук ще изпратим билетите ви.",
    total: "Общо",
    pay: "Поръчка със задължение за плащане",
    reserve: "Вземете билети",
    busy: "Един момент…",
    test: "Тестов режим: не се удържат истински пари и тези билети не са валидни.",
    terms: "Съгласявам се с",
    termsLink: "условията за продажба",
    privacy: "Използваме името и имейл адреса ви само за тази поръчка.",
    errors: {
      closed: "Продажбата на билети е приключила.",
      name: "Въведете името си.",
      email: "Този имейл адрес не изглежда правилен.",
      nothing: "Изберете поне един билет.",
      "sold-out": "Няма достатъчно билети. Изберете по-малко.",
      payment: "Страницата за плащане в момента не е достъпна. Нищо не е удържано; опитайте по-късно.",
      terms: "Първо се съгласете с условията за продажба.",
      busy: "Твърде много поръчки една след друга. Опитайте отново след десет минути.",
      failed: "Не се получи. Опитайте отново.",
    },
    order: "Вашата поръчка",
    ticket: "Билет",
    loading: "Зареждане…",
    unknown: "Не познаваме тази поръчка. Пълен ли е линкът?",
    paidTitle: "Билетите ви са готови",
    mailed: (e) => `Изпратихме ги на ${e}.`,
    keepPage: "Запазете линка към тази страница: билетите ви са тук.",
    pendingTitle: "Очакваме плащането ви",
    pending: "Тази страница се обновява сама, щом плащането пристигне.",
    notYet: "Още не сте платили?",
    resume: "Продължете към плащането",
    stopped: { canceled: "Отказахте плащането.", expired: "Плащането отне твърде много време.", failed: "Плащането не беше успешно." },
    notPaid: "Нищо не е поръчано и билетите ви отново са свободни.",
    again: "Опитайте отново",
    number: "Номер на поръчката",
    when: "Кога",
    where: "Къде",
    showCode: "Покажете този код на входа, на телефона си или на хартия.",
    qrAlt: "QR код на този билет",
    valid: "Този билет е валиден.",
    onName: "На името на",
    mailSubject: (t) => `Вашите билети: ${t}`,
    mailHello: (n) => `Здравейте, ${n},`,
    mailThanks: (t) => `Благодарим за поръчката ви за „${t}“.`,
    mailTickets: (n) => (n === 1 ? "Билетът ви е прикачен към този имейл. Покажете QR кода на входа." : `Вашите билети (${n}) са прикачени към този имейл. Покажете QR кодовете на входа.`),
    mailPage: "Можете да видите поръчката си и тук:",
    demoTitle: "Пробна покупка",
    demoIntro: "Вижте как се купува билет. Нищо не се удържа. Изберете начин на плащане и банка, а след това „Платено“ на тестовия екран. Може с измислени име и имейл адрес.",
    demoClosed: "Пробната покупка в момента е затворена.",
  },
} satisfies Catalog<Texts>;

export const paymentTexts = texts;
export const textsIn = (locale: string): Texts => messagesFor(texts, locale);
