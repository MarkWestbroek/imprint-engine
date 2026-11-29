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
        `Je hebt op ${o.site} een prikking gemaakt: "${o.title}".`,
        "Open de beheerlink hieronder om hem te bevestigen. Pas daarna kunnen anderen antwoorden.",
        "",
        `Beheerlink (alleen voor jou): ${o.manageUrl}`,
        "",
        "Op de beheerpagina vind je de link om rond te sturen.",
        "Heb je dit niet zelf gedaan? Dan hoef je niets te doen; de prikking verdwijnt na twee dagen vanzelf.",
      ]
    : [
        `Hallo ${o.organizerName},`,
        "",
        `Je prikking "${o.title}" op ${o.site} staat klaar.`,
        "",
        `Stuur deze link rond: ${o.participateUrl}`,
        `Beheerlink (alleen voor jou): ${o.manageUrl}`,
        "",
        "Bewaar deze mail: met de beheerlink zie je de antwoorden en kies je het moment.",
      ];
  return { subject: o.pending ? `Bevestig je prikking: ${o.title}` : `Je prikking: ${o.title}`, text: lines.join("\n") };
}

export function respondedMail(o: { site: string; title: string; name: string; editUrl: string }): MailText {
  return {
    subject: `Je antwoord: ${o.title}`,
    text: [
      `Hallo ${o.name},`,
      "",
      `Je hebt geantwoord op de prikking "${o.title}" op ${o.site}.`,
      `Wil je je antwoord later aanpassen of intrekken? Gebruik dan deze link: ${o.editUrl}`,
      "",
      "Je adres is alleen voor de organisator te gebruiken voor de uitnodiging, en verdwijnt met de prikking.",
    ].join("\n"),
  };
}
