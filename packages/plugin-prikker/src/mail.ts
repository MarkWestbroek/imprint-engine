import { W } from "./words";
/**
 * The prikker's mails, plain text (design/mail.md: from the site's domain,
 * never as the visitor). The links carry their secret after the `#`.
 */
export type MailText = { subject: string; text: string };

export function createdMail(o: { site: string; title: string; organizerName: string; manageUrl: string; participateUrl: string; pending: boolean }): MailText {
  const lines = o.pending
    ? [
        `Hallo ${o.organizerName},`,
        "",
        `Je hebt op ${o.site} ${W.a} gemaakt: "${o.title}".`,
        "Open de beheerlink hieronder om hem te bevestigen. Pas daarna kunnen anderen antwoorden.",
        "",
        `Beheerlink (alleen voor jou): ${o.manageUrl}`,
        "",
        "Op de beheerpagina vind je de link om rond te sturen.",
        `Heb je dit niet zelf gedaan? Dan hoef je niets te doen; ${W.the} verdwijnt na twee dagen vanzelf.`,
      ]
    : [
        `Hallo ${o.organizerName},`,
        "",
        `${W.Your} "${o.title}" op ${o.site} staat klaar.`,
        "",
        `Stuur deze link rond: ${o.participateUrl}`,
        `Beheerlink (alleen voor jou): ${o.manageUrl}`,
        "",
        "Bewaar deze mail: met de beheerlink zie je de antwoorden en kies je het moment.",
      ];
  return { subject: o.pending ? `Bevestig ${W.your}: ${o.title}` : `${W.Your}: ${o.title}`, text: lines.join("\n") };
}

export function respondedMail(o: { site: string; title: string; name: string; editUrl: string }): MailText {
  return {
    subject: `Je antwoord: ${o.title}`,
    text: [
      `Hallo ${o.name},`,
      "",
      `Je hebt geantwoord op ${W.the} "${o.title}" op ${o.site}.`,
      `Wil je je antwoord later aanpassen of intrekken? Gebruik dan deze link: ${o.editUrl}`,
      "",
      `Je adres is alleen voor de organisator te gebruiken voor de uitnodiging, en verdwijnt met ${W.the}.`,
    ].join("\n"),
  };
}

export function bookingCreatedMail(o: { site: string; title: string; ownerName: string; manageUrl: string; bookUrl: string; pending: boolean }): MailText {
  const lines = o.pending
    ? [
        `Hallo ${o.ownerName},`,
        "",
        `Je hebt op ${o.site} een afspraakpagina gemaakt: "${o.title}".`,
        "Open de beheerlink hieronder om hem te bevestigen. Pas daarna kunnen anderen een afspraak aanvragen.",
        "",
        `Beheerlink (alleen voor jou): ${o.manageUrl}`,
        "",
        "Op de beheerpagina vind je de link om te delen.",
        "Heb je dit niet zelf gedaan? Dan hoef je niets te doen; de pagina verdwijnt na twee dagen vanzelf.",
      ]
    : [
        `Hallo ${o.ownerName},`,
        "",
        `Je afspraakpagina "${o.title}" op ${o.site} staat klaar.`,
        "",
        `Deel deze link: ${o.bookUrl}`,
        `Beheerlink (alleen voor jou): ${o.manageUrl}`,
        "",
        "Bewaar deze mail: met de beheerlink zie je de verzoeken en geef je een plek weer vrij.",
      ];
  return { subject: o.pending ? `Bevestig je afspraakpagina: ${o.title}` : `Je afspraakpagina: ${o.title}`, text: lines.join("\n") };
}

/** To the owner, next to the invitation itself: readable without a calendar program too. */
export function bookingRequestMail(o: { site: string; title: string; ownerName: string; name: string; email: string; when: string; subject: string; note: string }): MailText {
  return {
    subject: `Afspraakverzoek van ${o.name}: ${o.subject || o.title}`,
    text: [
      `Hallo ${o.ownerName},`,
      "",
      `${o.name} (${o.email}) vraagt een afspraak via je afspraakpagina "${o.title}" op ${o.site}.`,
      "",
      `Wanneer: ${o.when}`,
      ...(o.subject ? [`Onderwerp: ${o.subject}`] : []),
      ...(o.note ? ["", o.note] : []),
      "",
      "Accepteer of weiger het verzoek in je agenda; je antwoord gaat dan vanzelf naar de aanvrager.",
      "Het moment staat niet in je agenda tot je het accepteert. De afspraakpagina houdt het wel vast;",
      "weiger je, geef de plek dan weer vrij op je beheerpagina.",
      "",
      "Het adres van de aanvrager is niet gecontroleerd.",
    ].join("\n"),
  };
}

export function bookingAskedMail(o: { site: string; title: string; ownerName: string; name: string; when: string }): MailText {
  return {
    subject: `Je afspraakverzoek aan ${o.ownerName}`,
    text: [
      `Hallo ${o.name},`,
      "",
      `Je hebt via ${o.site} een afspraak gevraagd met ${o.ownerName} ("${o.title}").`,
      "",
      `Wanneer: ${o.when}`,
      "",
      `Het is een verzoek: de afspraak staat pas als ${o.ownerName} hem accepteert. Dat bericht komt dan van ${o.ownerName} zelf.`,
      "Heb je dit niet zelf gedaan? Dan hoef je niets te doen.",
    ].join("\n"),
  };
}

/** To a participant, next to the invitation itself. */
export function inviteMail(o: { site: string; title: string; organizerName: string; name: string; when: string; location: string; update: boolean }): MailText {
  return {
    subject: `${o.update ? "Gewijzigd: " : "Uitnodiging: "}${o.title}`,
    text: [
      `Hallo ${o.name},`,
      "",
      o.update ? `${o.organizerName} heeft het moment voor "${o.title}" gewijzigd.` : `${o.organizerName} heeft een moment gekozen voor "${o.title}".`,
      "",
      `Wanneer: ${o.when}`,
      ...(o.location ? [`Waar: ${o.location}`] : []),
      "",
      "De uitnodiging zit bij deze mail; accepteer hem in je agenda. Je antwoord gaat naar de organisator.",
      `Je krijgt deze mail omdat je op ${o.site} je e-mailadres opgaf bij je antwoord.`,
    ].join("\n"),
  };
}

export function inviteCancelMail(o: { site: string; title: string; organizerName: string; name: string; when: string }): MailText {
  return {
    subject: `Vervallen: ${o.title}`,
    text: [
      `Hallo ${o.name},`,
      "",
      `${o.organizerName} heeft de afspraak "${o.title}" op ${o.when} laten vervallen.`,
      "De afzegging zit bij deze mail; je agenda haalt de afspraak daarmee weg.",
      "",
      `Je krijgt deze mail omdat je op ${o.site} je e-mailadres opgaf bij je antwoord.`,
    ].join("\n"),
  };
}

/** To the organiser: a copy for the own calendar, and how many were mailed. */
export function inviteSentMail(o: { site: string; title: string; organizerName: string; when: string; count: number; cancelled: boolean }): MailText {
  const people = o.count === 1 ? "1 deelnemer" : `${o.count} deelnemers`;
  return {
    subject: o.cancelled ? `Afzegging verstuurd: ${o.title}` : `Uitnodiging verstuurd: ${o.title}`,
    text: [
      `Hallo ${o.organizerName},`,
      "",
      o.cancelled ? `De afzegging voor "${o.title}" (${o.when}) is verstuurd naar ${people}.` : `De uitnodiging voor "${o.title}" is verstuurd naar ${people} met een e-mailadres.`,
      ...(o.cancelled ? [] : ["", `Wanneer: ${o.when}`, "", "Bij deze mail zit de afspraak voor je eigen agenda. Antwoorden van deelnemers komen naar dit adres.", "Wie geen adres opgaf, kreeg niets: stuur die deelnemers zelf een bericht."]),
    ].join("\n"),
  };
}

export function closingReminderMail(o: { site: string; title: string; organizerName: string; closes: string; count: number }): MailText {
  return {
    subject: `${W.Your} sluit binnenkort: ${o.title}`,
    text: [
      `Hallo ${o.organizerName},`,
      "",
      `${W.Your} "${o.title}" op ${o.site} sluit op ${o.closes}.`,
      o.count === 0 ? "Er heeft nog niemand geantwoord." : o.count === 1 ? "Er heeft 1 deelnemer geantwoord." : `Er hebben ${o.count} deelnemers geantwoord.`,
      "",
      "Mis je nog iemand? Stuur de deelnemerslink dan nog eens rond; die staat op je beheerpagina (de link uit je eerste mail).",
      "Daar kun je ook de sluitdatum verschuiven of een moment kiezen.",
    ].join("\n"),
  };
}
