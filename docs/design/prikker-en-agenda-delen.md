# Prikker en agenda delen — afspreken over organisaties heen

Status: **fase 1 gebouwd** (kern), 30 november 2026, in `packages/plugin-prikker` op de branch
`feat/plugin-prikker`. De opslag loopt via het nieuwe generieke mechanisme
[plugin-opslag](plugin-opslag.md). Wat af is en wat nog open staat, staat in `docs/backlog.md`.
Werknaam van de plugin: `plugin-prikker`. Gebruik niet "Datumprikker" als naam: dat is het
merk van datumprikker.nl.

## 1. Aanleiding

Afspreken met mensen buiten je eigen organisatie gaat moeizaam. Binnen een organisatie zie je
elkaars agenda (Outlook/Exchange, Google Workspace). Daarbuiten niet: dan mail je heen en weer
of gebruik je een prikker-site. De bekendste, datumprikker.nl, staat vol knipperende
advertenties en is daardoor slecht te lezen. Voor de overheid komt daar nog bij dat je
deelnemers via zo'n site naar een advertentienetwerk stuurt.

Microsoft 365 kan vrij/bezet tussen organisaties delen ("organization relationships"), maar
alleen als de beheerders van beide kanten dat paarsgewijs instellen, en alleen tussen
Exchange-omgevingen. In de praktijk gebeurt dat zelden, en voor een losse groep (een werkgroep,
een vereniging, familie) helemaal niet.

Twee producten, die elkaar versterken:

1. **Prikker** (basis): een organisator zet een paar tijdsloten uit, deelnemers kruisen aan wat
   past, de organisator kiest een moment en iedereen krijgt een agenda-uitnodiging.
2. **Agenda delen** (deluxe): een deelnemer koppelt een periode van zijn eigen agenda, met
   zichtbaarheidsinstellingen, aan een groep. De groep ziet dan van iedereen wanneer hij bezet
   is, en de prikker kan zelf de kansrijke momenten voorstellen.

## 2. Hoe moeilijk is het?

| Onderdeel | Moeilijkheid | Waarom |
|---|---|---|
| Prikker zelf | laag | Een formulier, een tabel met vinkjes en een overzicht. Het lastige zit in de randen: tijdzones, een rooster dat op een telefoon werkt, misbruik. |
| Uitnodiging naar elke agenda | laag | Een iCalendar-bestand (`.ics`, `METHOD:REQUEST`) per mail werkt in Outlook, Google, Apple en Notes. Daarmee is de basis organisatie-onafhankelijk. |
| Mail die aankomt | middel | SPF/DKIM/DMARC voor het afzendadres, anders belandt alles in spam. Bij overheidsorganisaties extra streng. |
| Agenda delen via een ICS-adres | middel | Ophalen, parsen (herhalingen, uitzonderingen, tijdzones), alleen bezet-blokken bewaren. Bibliotheken bestaan. |
| Agenda delen via Google/Microsoft-API | middel tot hoog | Techniek is goed te doen; de drempel is organisatorisch: OAuth-app-verificatie bij Google (weken), en bij overheidstenants blokkeert de beheerder vaak toestemming voor externe apps. |
| Privacy en AVG | middel | Agendagegevens zijn persoonsgegevens en verraden veel. Dataminimalisatie moet in het ontwerp zitten, niet erachteraan (§6). |

Kortom: de prikker is een klein project. Het agenda-delen is goed haalbaar zolang je het via
open standaarden doet (ICS-adressen, vrij/bezet); de koppelingen met de grote API's zijn
vooral papierwerk en vertrouwen.

## 3. Zelfstandige site of Imprint-plugin?

**Advies: bouw het als Imprint-plugin, en maak de "zelfstandige site" een eigen
Imprint-instantie met alleen die plugin aan.** Dat is precies het model uit het
[revisievoorstel](engine-instance-plugin-architectuur.md): een site is configuratie plus
gekozen plugins.

Imprint heeft al wat een prikker nodig heeft:

- **accounts, leden en groepen** (`plugin-groups`), met beleid (`permit`, PEP/PDP);
- **evenementen met aanmelden** (`plugin-events`: komt / misschien / komt niet, deelnemerslijst
  voor de organisator, privacytekst bij de knoppen) — de prikker is daar de stap vóór: het
  moment moet nog gekozen worden;
- **meldingen per mail** (`notifyGroup`);
- de **plugin-haken** (contenttypen, menu, actions, publieke route) en widgets.

Daarmee kan een gekozen prikmoment direct een `event` worden in de agenda van een groep. Een
losse site (`sites/prikker`) met `plugins: [prikkerPlugin()]` levert de advertentieloze
zelfstandige variant zonder extra code.

## 4. De prikker (basis)

### 4.1 Wat de gebruiker ziet

**Organisator**

1. Titel, toelichting, locatie of "online", duur.
2. Kandidaatmomenten kiezen in een kalender: hele dagen óf dag + tijd. Snel kopiëren
   ("zelfde tijden op andere dagen").
3. Instellingen: *ja / nee* of *ja / misschien / nee*; antwoorden van anderen zichtbaar of
   verborgen; uiterste datum; maximaal aantal per moment (voor inschrijven op een slot);
   e-mailadres van deelnemers verplicht of niet.
4. Krijgt twee links: een **deelnemerslink** om rond te sturen en een **beheerlink** voor
   zichzelf (en per mail).
5. Ziet het overzicht: per moment het aantal ja/misschien, het beste moment bovenaan.
6. Kiest een moment → iedereen die een mailadres gaf krijgt een `.ics`-uitnodiging; in een
   Imprint-groep wordt het ook een `event`.

**Deelnemer** — zonder account

1. Opent de link, ziet de momenten in **zijn eigen tijdzone** (vermeld als die afwijkt).
2. Vult naam in, klikt per moment ja/misschien/nee. Op een telefoon een lijst, op een scherm
   een rooster.
3. Krijgt een persoonlijke wijzig-link (cookie + optioneel per mail) om later bij te stellen.

Geen advertenties, geen trackers, geen externe lettertypen of scripts.

### 4.2 Gegevensmodel

| Ding | Velden (kern) |
|---|---|
| **Prikking** | id, titel, toelichting, locatie, duur, tijdzone van de organisator, antwoordsoort, zichtbaarheid, sluitdatum, gekozen moment, organisator (account of naam + mail), beheergeheim (gehasht), groep (optioneel), bewaartermijn |
| **Moment** | id, prikking, start, eind (of hele dag), max. deelnemers |
| **Deelnemer** | id, prikking, naam, mail (optioneel), wijziggeheim (gehasht), account (optioneel), aangemaakt |
| **Antwoord** | deelnemer, moment, ja / misschien / nee, opmerking |

**Niet in de `ContentStore`.** De store is bitemporal-light: elke wijziging is een nieuwe rij,
en dat is precies wat je níet wilt bij persoonsgegevens met een bewaartermijn. Een prikking is
geen redactionele content maar gebruikersdata, net als de aanmeldingen bij `plugin-events` (die
staan in de user store). Dus: eigen tabellen van de plugin, hard verwijderen na de
bewaartermijn (standaard 30 dagen na het gekozen moment of de sluitdatum).

### 4.3 Techniek

- **Links als sleutel** (capability-URL's): 128 bits willekeur, in de database alleen een
  hash. Beheer- en wijziglinks los van de deelnemerslink.
- **Tijdzones**: opslaan in UTC plus de IANA-zone van de organisator; tonen in de zone van de
  kijker. Hele dagen zijn datums, geen tijdstippen (geen "1 juni 00:00 UTC"-verschuivingen).
- **iCalendar** (RFC 5545): `METHOD:REQUEST` met `ORGANIZER` en `ATTENDEE`s, vaste `UID` per
  prikking, zodat een later verzet moment (`SEQUENCE` + 1) de afspraak bijwerkt in plaats van
  verdubbelt. Daarnaast een downloadknop en een "toevoegen aan Google/Outlook"-link.
- **Misbruik**: aanmaken alleen met een (licht) account of met mailbevestiging; rate limiting
  op aanmaken en antwoorden; geen vrije HTML.
- **Toegankelijkheid**: het rooster is een echte tabel met kopcellen, bedienbaar met toetsen;
  ja/misschien/nee niet alleen met kleur (NL Design System-richtlijnen, zie
  [nl-design-system.md](nl-design-system.md)).

## 5. Agenda delen (deluxe)

### 5.1 Het idee

Een **agenda-deler** koppelt zijn agenda aan een **gedeelde agenda** (bij een groep). Hij
bepaalt zelf welke periode, hoeveel detail en voor wie. De groep ziet een overlay: per
tijdvak hoeveel mensen bezet zijn en wie. De prikker gebruikt dat om momenten voor te stellen
waarop (bijna) iedereen kan; de deelnemers bevestigen daarna alleen nog.

### 5.2 Drie manieren om te koppelen

Van laagdrempelig naar gemakkelijk-maar-veeleisend:

| Niveau | Hoe | Werkt met | Drempel |
|---|---|---|---|
| **A. Bestand** | `.ics` uploaden (of een export slepen) | alles, ook Lotus Notes/HCL Notes en dichtgetimmerde werkplekken | geen; wel handmatig verversen |
| **B. Gepubliceerd adres** | het geheime ICS-adres of vrij/bezet-adres van je agenda plakken; de server haalt het elk kwartier op | Outlook/M365 ("agenda publiceren", met de optie *alleen beschikbaarheid*), Google ("geheim adres in iCal-indeling"), Apple, Nextcloud/CalDAV-servers | laag; publiceren kan per organisatie door de beheerder zijn uitgezet |
| **C. Koppeling (OAuth)** | inloggen bij Google of Microsoft, toestemming voor alleen vrij/bezet | Google Calendar API (`freeBusy`), Microsoft Graph (`getSchedule`) | hoog: app-verificatie, en tenantbeheerders van overheden staan externe apps vaak niet toe |

Begin met A en B: die werken over alle organisaties heen zonder dat iemand toestemming hoeft te
geven behalve de deler zelf. C is gemak voor wie het mag. Een Outlook-invoegtoepassing of klein
programmaatje dat vrij/bezet uploadt is een mogelijke niveau D voor omgevingen waar B en C
dicht zitten; pas bouwen als er vraag naar is.

Het mooie van B: met *alleen beschikbaarheid* publiceren levert de bron zelf al geen
onderwerpen of locaties. De deler houdt de privacy aan zijn eigen kant.

### 5.3 Zichtbaarheidsinstellingen per koppeling

- **Periode**: bv. de komende 8 weken; daarbuiten wordt niets opgehaald of bewaard.
- **Detail**: *alleen bezet/vrij* (standaard) · *bezet/onder voorbehoud/afwezig* · *met
  onderwerp* (alleen voor een groep die de deler expliciet kiest). Afspraken die in de bron als
  *privé* staan, worden nooit met onderwerp getoond.
- **Werktijden**: alleen bv. ma–vr 8–18 tonen; daarbuiten "niet beschikbaar" zonder detail.
- **Afronden**: blokken naar boven/beneden afronden op 30 minuten, zodat het patroon minder
  verraadt.
- **Voor wie**: per groep aan of uit; dezelfde koppeling kan in groep X *alleen bezet* zijn en
  in groep Y *met onderwerp*.
- **Pauze en intrekken**: één klik; intrekken verwijdert de opgeslagen blokken direct.

### 5.4 Gegevensmodel

| Ding | Velden (kern) |
|---|---|
| **Agendakoppeling** | id, account, soort (bestand / adres / google / microsoft), bron-URL of token (versleuteld), periode, werktijden, afronding, laatst opgehaald, status |
| **Deling** | koppeling, groep, detailniveau |
| **Bezet-blok** | koppeling, start, eind (UTC), soort (bezet / voorbehoud / afwezig), onderwerp (alleen als een deling dat vraagt) |

Bezet-blokken zijn een **momentopname**: bij elk ophalen vervangen, geen historie. Bewust
geen bitemporele opslag hier — "wanneer was Jan vorige maand bezet volgens wat we toen wisten"
is precies de vraag die je niet beantwoordbaar wilt maken.

### 5.5 Ophalen en verwerken

- Een achtergrondtaak per koppeling (elk kwartier, met `ETag`/`If-Modified-Since`).
- Parsen met een bestaande iCalendar-bibliotheek (bv. `ical.js` of `node-ical`), inclusief
  `RRULE`/`EXDATE`/`RECURRENCE-ID` en `VTIMEZONE`; alleen expanderen binnen de periode.
- Direct terugbrengen tot blokken op het gevraagde detailniveau; de ruwe ICS wordt niet
  bewaard.
- `TRANSP:TRANSPARENT` en geannuleerde afspraken tellen niet als bezet.
- Een kapot of verlopen adres: status op de koppeling, mail naar de deler, oude blokken
  vervallen na een dag (liever "onbekend" dan verouderd "vrij").

### 5.6 Wat de groep ziet

- Een week- of maandweergave met een **warmtekaart**: kleur per tijdvak naar het aantal vrije
  leden, met per vak (bij aanwijzen) wie kan en wie niet — "Jan: bezet", nooit meer dan de
  deling toestaat.
- Leden zonder koppeling staan als "onbekend", niet als "vrij".
- Knop **"Prikker maken uit de beste momenten"**: kiest de N tijdvakken van de gevraagde duur
  met de meeste vrije leden en opent de prikker met die momenten voorgevuld.
- Een eigen **vrij/bezet-uitvoer** van de groep (ICS-adres), zodat de groep zelf weer in andere
  agenda's te abonneren is.

## 6. Privacy, AVG en vertrouwen

Voor gebruik door overheden is dit geen bijzaak; het is het verkoopargument tegenover de
advertentiesites.

- **Dataminimalisatie** in het ontwerp: alleen bezet-blokken, geen ruwe agenda; onderwerpen
  alleen op expliciete keuze; geen historie van agenda's; prikkingen met bewaartermijn en hard
  verwijderen.
- **Toestemming** per deling, met een duidelijke tekst wie wat ziet; intrekken = weg.
- **Inzage**: de deler ziet precies wat de groep van hem ziet ("bekijk als groepslid").
- **Logging**: wie bekeek de gedeelde agenda van welke groep (niet: welke blokken), voor
  verantwoording.
- **Hosting in de EU**, geen trackers, geen derde partijen in de pagina.
- **Versleuteling** van opgeslagen bron-URL's en OAuth-tokens (een geheim ICS-adres is zelf een
  sleutel tot iemands agenda).
- Voor de overheid: een **DPIA-sjabloon** en een verwerkersovereenkomst meeleveren; dat haalt
  de drempel bij een privacy officer omlaag.

## 7. Fasering en schatting

Schattingen in werkdagen, met de bestaande Imprint-plugins als basis.

| Fase | Inhoud | Schatting |
|---|---|---|
| **1. Prikker MVP** | `plugin-prikker`: tabellen, aanmaken, deelnemerslink, antwoorden, overzicht, beheerlink, tijdzones, mobiel rooster | 5–8 |
| **2. Afronden** | `.ics`-uitnodiging per mail, herinnering voor de sluitdatum, prikking → `event` in een groep, bewaartermijn + opruimtaak, misbruikbeperking, browsertests | 3–5 |
| **3. Zelfstandige site** | `sites/prikker` met alleen deze plugin, eigen domein, mailinrichting (SPF/DKIM/DMARC) | 2–3 |
| **4. Agenda delen A + B** | koppelingen (bestand en adres), ophaaltaak, zichtbaarheidsinstellingen, warmtekaart, "prikker uit beste momenten" | 8–12 |
| **5. Koppeling C** | Google en Microsoft (alleen vrij/bezet-scopes), tokenbeheer, app-verificatie aanvragen | 5–8 + doorlooptijd verificatie |
| **6. Optioneel D** | Outlook-invoegtoepassing of uploader voor dichte omgevingen | op aanvraag |

Omdat de overheid eerst gaat (§8): DPIA-sjabloon en privacyteksten bij fase 1–2, en in fase 4
eerst "vul in vanuit mijn agenda" per prikking, daarna de groepsweergave.

Fase 1–3 levert een bruikbaar, advertentieloos alternatief in ongeveer drie weken. Fase 4 is
het onderscheidende deel en kan zonder enige medewerking van IT-afdelingen werken.

## 8. Keuzes

Besluiten van Mark (29-11-2026):

1. **Aanmaken**: met een bevestigd mailadres, of met een account; ook met een account wordt het
   mailadres de eerste keer bevestigd. Deelnemen blijft zonder account.
2. **Waar**: tijdelijk op `afspraak.imprint-engine.nl` (bestaande VPS, zie §10). Eigen domein
   volgt.
3. **Naam**: **Agendaas** (`agendaas.nl`), gekozen 29-11-2026 — "daas" is ook door de bomen
   het bos niet meer zien, en dat lost het op. Niet "Datumprikker". De plugin heet technisch
   `plugin-prikker`.
5. **Doelgroep**: beide, overheid eerst. Dus de privacy-onderdelen (§6, DPIA-sjabloon,
   verwerkersovereenkomst) horen bij fase 1–2, niet erachteraan, en agenda delen (fase 4) komt
   direct na de basis.

Besloten op 29-11 (was open):

4. **Agenda delen: per groep of per prikking?** Twee manieren die elkaar niet uitsluiten:
   - **Per groep** (zoals §5): je koppelt je agenda één keer aan bv. de werkgroep ODRL-NL. Wie
     in die groep zit, ziet vanaf dan doorlopend jouw bezet-blokken in de groepsagenda, en de
     prikker van die groep stelt momenten voor waarop iedereen kan.
   - **Per prikking** ("vul in vanuit mijn agenda"): je krijgt een prikker-link van iemand van
     een andere organisatie. Bij het invullen klik je op *vul in vanuit mijn agenda*; de server
     kijkt alleen naar de voorgestelde momenten en zet je ja/nee alvast klaar. Jij controleert
     en verstuurt. Er gaat niets van je agenda naar de organisator behalve die antwoorden, en
     er wordt niets bewaard. Je hebt geen groep nodig.

   **Besluit Mark (29-11): eerst per prikking.** Dat is eenvoudiger, privacyvriendelijker (alleen
   de antwoorden verlaten je agenda) en past bij de overheid, waar je vaak met wisselende mensen
   van andere organisaties afspreekt. Per groep (warmtekaart, momenten voorstellen) daarna.

## 9. Bewust niet

- Geen volledige agenda-synchronisatie in twee richtingen: alleen lezen van vrij/bezet en
  sturen van uitnodigingen. Schrijven in iemands agenda gaat via de `.ics` die hij zelf
  accepteert.
- Geen eigen CalDAV-server.
- Geen advertenties, geen "premium"-muur voor de basisfuncties.

## 10. Domein en hosting

**Tijdelijk adres:** `afspraak.imprint-engine.nl`. `imprint-engine.nl` wijst al naar de VPS;
de subdomeinnaam bestaat nog niet en vraagt een DNS-record (A naar het VPS-adres) plus een
plek in de reverse proxy en een certificaat, zoals bij de andere imprints.

**Ruimte op de VPS** (gemeten 29-11-2026): 2 kernen, 7,7 GiB geheugen, geen swap.

| | Stand | Gevolg |
|---|---|---|
| Schijf | 40 GB, 32 GB gebruikt, 5,8 GB vrij (85%) | krap. Docker heeft ~7,6 GB bouwcache en ~4,3 GB ongebruikte images die weg kunnen (`docker builder prune`, `docker image prune`); doe dat vóór een nieuwe site |
| Geheugen | 2,6 GiB beschikbaar | een extra Imprint-site kost ~250–470 MiB (zoals de bestaande); past, maar zonder swap is de marge niet groot. Een swapbestand van 2 GB is een goedkope verzekering |
| Processor | 2 kernen | voor een prikker ruim genoeg; het ophalen van agenda's (fase 4) is licht |

Alternatief zonder extra container: de plugin aanzetten in een bestaande imprint en alleen
het subdomein daarheen laten wijzen. Kan voor de proef, maar dan deelt de prikker de
database en accounts met die site; voor een zelfstandig product is een eigen site beter.

**Domeinkandidaten** (.nl, op 29-11-2026 niet geregistreerd volgens SIDN):
`wanneerpast.nl`, `pastdat.nl`, `kanikdan.nl`, `samenprikken.nl`, `tijdprik.nl`,
`momentprik.nl`, `prikdag.nl`, `afspreekmoment.nl`, `overlegmoment.nl`,
`wanneerkunnenwe.nl`, `vrijbezet.nl` (die laatste past bij agenda delen).
Bezet: `pasthet.nl`, `kanjedan.nl`, `prikmoment.nl`, `datumkiezer.nl`.
Gekozen door Mark (29-11): **`agendaas.nl`** ("daas": door de bomen het bos niet meer zien).
Eerdere voorkeur was `vrijbezet.nl`.
