import { BOOKING_DAYS, PENDING_DAYS, RETENTION_DAYS } from "./retention";
import { W } from "./words";

/** Fixed texts the islands and the privacy page share (Dutch; the site's UI language). */
export const RESULT_RETENTION_TEXT = `Alles verdwijnt ${RETENTION_DAYS} dagen na het laatste moment, of eerder als de organisator ${W.the} verwijdert.`;

export const PRIVACY_POINTS: { title: string; body: string }[] = [
  {
    title: "Wat we bewaren",
    body: `Van de organisator: naam, e-mailadres en ${W.the} zelf (titel, toelichting, plaats, momenten). Van een deelnemer: naam, antwoorden, een eventuele opmerking en, als die het opgeeft, een e-mailadres. Geen IP-adressen bij de antwoorden, geen account nodig.`,
  },
  {
    title: "Wie wat ziet",
    body: "De organisator ziet namen, opmerkingen en antwoorden. Deelnemers zien elkaars naam en antwoorden alleen als de organisator dat aanzet. E-mailadressen van deelnemers ziet niemand op het scherm; ze dienen alleen voor de uitnodiging en de eigen wijziglink. De uitnodiging gaat per deelnemer in een eigen mail, zodat niemand het adres van een ander ziet; antwoord je erop, dan gaat dat antwoord naar de organisator.",
  },
  {
    title: "Hoe lang",
    body: `${W.A} verdwijnt ${RETENTION_DAYS} dagen na het laatste moment of de sluitdatum, met alle antwoorden. Echt weg: er is geen archief en geen historie. ${W.A} die niet binnen ${PENDING_DAYS} dagen bevestigd wordt, verdwijnt eerder. De organisator kan hem ook direct verwijderen, en een deelnemer het eigen antwoord.`,
  },
  {
    title: "De links",
    body: `Wie de deelnemerslink heeft, kan antwoorden; wie de beheerlink heeft, beheert ${W.the}. De code in een link staat achter het #-teken. Dat deel stuurt de browser niet mee naar de server, dus het komt niet in logbestanden of statistieken. In de database staat van elke code alleen een vingerafdruk (hash).`,
  },
  {
    title: "Invullen vanuit je agenda",
    body: "Kies je een agendabestand om je antwoorden in te vullen, dan leest je eigen browser dat bestand. Het wordt niet verstuurd en nergens bewaard. Plak je in plaats daarvan het adres van je agenda, dan haalt onze server die agenda één keer op en geeft alleen terug wanneer je bezet bent rond de voorgestelde momenten, zonder onderwerpen. Het adres en je agenda worden niet bewaard en niet gelogd; alleen als je zelf kiest voor \"onthoud dit adres\", staat het in je eigen browser. Wat je agenda zegt, zie alleen jij. Alleen de antwoorden die je daarna zelf verstuurt, komen bij de organisator.",
  },
  {
    title: "Afspraakpagina's",
    body: `Maak je een afspraakpagina, dan bewaren we je naam, je e-mailadres, je instellingen en het adres van je agenda. Dat adres staat versleuteld in de database, met een sleutel uit de link van je pagina die wij niet bewaren. Bij elk bezoek leest onze server alleen wanneer je bezet bent, zonder onderwerpen, en onthoudt dat hooguit vijf minuten. Een bezoeker ziet alleen de vrije plekken. Van wie een afspraak aanvraagt bewaren we naam, e-mailadres, onderwerp en toelichting tot een dag na de afspraak; ze gaan als uitnodiging per mail naar de eigenaar van de pagina. Een afspraakpagina verdwijnt na ${BOOKING_DAYS} dagen, tenzij de eigenaar hem verlengt, of eerder als die hem verwijdert.`,
  },
  {
    title: "Geen advertenties, geen volgers",
    body: "Geen advertenties, geen trackers, geen lettertypen of scripts van derden. Alles draait op een server in de EU.",
  },
];
