# Agendaas: invulhulp voor een DPIA en een verwerkersovereenkomst

Voor wie Agendaas binnen een organisatie wil gebruiken en daarvoor een
gegevensbeschermingseffectbeoordeling (DPIA) of een verwerkersovereenkomst
nodig heeft: de functionaris gegevensbescherming, de privacy officer of de
jurist. Dit document levert de feiten over wat de software doet. De
beoordeling zelf (noodzaak, proportionaliteit, risico's in jullie situatie)
maakt de organisatie.

Dit is geen juridisch advies. Laat een verwerkersovereenkomst op basis van
deel 2 nakijken door een jurist voordat iemand tekent.

Stand: 24 december 2026. De feiten hieronder horen bij de code van die
datum; de bron is `packages/plugin-prikker` en `docs/architecture.md`.

## Deel 1: feiten voor de DPIA

### 1.1 Wat de verwerking is

Agendaas helpt een groep een moment te kiezen. Een organisator stelt
momenten voor en deelt een link; deelnemers geven per moment ja, misschien of
nee. Daarnaast kan iemand een afspraakpagina maken waarop anderen een vrije
plek in zijn of haar agenda aanvragen.

### 1.2 Wie welke rol heeft

| Rol | Wie | Opmerking |
|---|---|---|
| Verwerkingsverantwoordelijke | _in te vullen: de organisatie die Agendaas inzet_ | Bij gebruik van agendaas.nl door een losse persoon: _in te vullen door de aanbieder_ |
| Verwerker | _in te vullen: wie de site beheert_ | Voor agendaas.nl: de aanbieder van de site |
| Subverwerkers | Hostingpartij van de server; mailrelay | Voor agendaas.nl: zie 1.6 |

### 1.3 Welke gegevens, van wie

| Betrokkene | Gegevens | Verplicht |
|---|---|---|
| Organisator | naam, e-mailadres, titel, toelichting, plaats, momenten | ja |
| Deelnemer | naam, antwoord per moment | ja |
| Deelnemer | e-mailadres, opmerking | nee, tenzij de organisator een adres verplicht stelt |
| Eigenaar van een afspraakpagina | naam, e-mailadres, werktijden, het gepubliceerde adres van de agenda | ja |
| Aanvrager van een afspraak | naam, e-mailadres, onderwerp, toelichting | naam en adres ja |

Niet verwerkt: wachtwoorden of accounts van deelnemers, IP-adressen bij
antwoorden, de inhoud van agenda's (alleen bezette tijden worden gelezen,
onderwerpen niet), bijzondere persoonsgegevens. Let op: een organisator of
deelnemer kan in een vrij tekstveld zelf iets gevoeligs typen. Dat is een
risico om te wegen (zie 1.8).

### 1.4 Doel en grondslag

- Doel: een moment vinden waarop mensen kunnen, en de afspraak daarvan
  toesturen.
- Grondslag: _in te vullen door de organisatie._ Vaak gerechtvaardigd belang
  of de uitvoering van een taak; toestemming ligt minder voor de hand omdat
  deelnemers door de organisator worden uitgenodigd.

### 1.5 Bewaartermijnen (afgedwongen door de software)

| Wat | Verdwijnt |
|---|---|
| Een agendaas met alle antwoorden | 30 dagen na het laatste moment of de sluitdatum |
| Een agendaas die niet per mail is bevestigd | na 2 dagen |
| Een afspraakpagina | na 90 dagen, tenzij de eigenaar verlengt |
| Een aangevraagde afspraak | 1 dag na de afspraak |
| Het antwoord van één deelnemer | direct, als die het intrekt |

Verwijderen is definitief: er is geen archief en geen versiehistorie van
deze gegevens. Een geplande taak ruimt elk uur op. Backups van de database
bevatten de gegevens nog tot de backup zelf verloopt: _in te vullen: de
bewaartermijn van de backups._

### 1.6 Waar de gegevens staan en wie erbij kan

- Opslag: een Postgres-database op de server van de site. Voor agendaas.nl:
  een server in de EU. _In te vullen: hostingpartij en land._
- Mail: via een mailrelay. Voor agendaas.nl: Scaleway Transactional Email
  (EU). In een mail staan naam, titel, moment en bij een afspraakverzoek ook
  onderwerp en toelichting.
- Toegang: de beheerder van de server en de database. Redacteuren van de
  site hebben geen scherm voor agendazen of afspraakpagina's.
- Geen doorgifte buiten de EU door de software zelf. De mail gaat naar de
  mailprovider van de ontvanger; waar die staat, bepaalt de ontvanger.

### 1.7 Maatregelen in de software

- Toegang met links in plaats van accounts. De code in een link staat achter
  het `#`-teken en komt daardoor niet in logbestanden of statistieken. In de
  database staat alleen een hash van elke code.
- Het agenda-adres van een afspraakpagina staat versleuteld opgeslagen
  (AES-256-GCM). De sleutel komt uit de link van de pagina, die de database
  niet bevat.
- Agenda's worden alleen via https opgehaald; interne netwerkadressen worden
  geweigerd. Alleen bezette tijden worden gelezen en hooguit vijf minuten
  onthouden.
- E-mailadressen van deelnemers zijn voor niemand zichtbaar op het scherm.
  Een uitnodiging gaat per deelnemer in een eigen mail; niemand ziet het
  adres van een ander.
- Limieten per IP-adres op aanmaken, antwoorden, aanvragen en mailen.
- Geen advertenties, geen trackers, geen scripts of lettertypen van derden.
- De broncode is openbaar (EUPL-1.2).

### 1.8 Risico's om zelf te wegen

| Risico | Wat de software doet | Wat overblijft |
|---|---|---|
| Iemand krijgt een link in handen die niet voor hem bedoeld is | Links zijn lang en willekeurig; de beheerlink gaat alleen per mail | Wie een deelnemerslink doorstuurt, geeft toegang tot namen en antwoorden (als de organisator die zichtbaar laat) |
| Gevoelige informatie in vrije tekst | Niets: tekstvelden zijn vrij | Instructie aan organisatoren |
| Een deelnemer vult het adres van een ander in | Limieten per IP; de mail zegt wat te doen als je het niet zelf was | Het adres wordt niet vooraf gecontroleerd |
| Een afspraakverzoek van een onbekende | Hooguit 12 verzoeken per pagina per dag; de mail meldt dat het adres niet gecontroleerd is | De eigenaar beoordeelt het verzoek zelf |
| Het agenda-adres lekt | Versleuteld opgeslagen, nooit getoond | Wie het adres op een andere manier krijgt, kan de bezette tijden lezen (bij Google ook onderwerpen) |
| De server of database wordt gecompromitteerd | Geen wachtwoorden of leesbare linkcodes in de database | Namen, e-mailadressen en antwoorden zijn dan leesbaar |

### 1.9 Rechten van betrokkenen

- Inzage en correctie: een deelnemer wijzigt het eigen antwoord met de eigen
  wijziglink; een organisator wijzigt de agendaas op de beheerpagina.
- Verwijdering: een deelnemer trekt het eigen antwoord in; een organisator
  verwijdert de agendaas met alles erin.
- Zonder link kan iemand zich niet zelf melden. _In te vullen: het
  contactadres voor verzoeken._ De beheerder kan dan in de database zoeken
  op e-mailadres.

## Deel 2: bouwstenen voor een verwerkersovereenkomst

Geen kant-en-klare overeenkomst: dit zijn de onderdelen die specifiek zijn
voor Agendaas. De algemene bepalingen (aansprakelijkheid, duur, toepasselijk
recht) komen uit het model dat de organisatie al gebruikt, bijvoorbeeld het
model van de VNG voor gemeenten.

| Onderdeel | Invulling voor Agendaas |
|---|---|
| Onderwerp en duur | Het aanbieden van Agendaas; voor de duur van de dienstverlening |
| Aard en doel | Zie 1.1 en 1.4 |
| Soorten persoonsgegevens | Zie 1.3 |
| Categorieën betrokkenen | Organisatoren, deelnemers, eigenaren van afspraakpagina's, aanvragers |
| Bewaartermijnen | Zie 1.5; _aan te vullen met de termijn van backups_ |
| Subverwerkers | _In te vullen: hostingpartij, mailrelay, met land en doel_ |
| Beveiligingsmaatregelen | Zie 1.7; _aan te vullen met maatregelen op de server: toegang, updates, backups_ |
| Datalekken | _In te vullen: meldtermijn en contact_ |
| Einde van de overeenkomst | Gegevens verdwijnen vanzelf volgens 1.5; _in te vullen: wat er met backups gebeurt_ |
| Audit | De broncode is openbaar; _in te vullen: wat er over de inrichting van de server wordt aangetoond_ |
