# Ontwerp — herhalende evenementen (plugin-events)

Status: **ontwerp**, 10 december 2026. Nog niets gebouwd. De keuzes in §10
wachten op Mark; wat hij al besloot staat in §2.

Aanleiding: het backlogpunt "Agenda: dagelijkse herbouw (of ISR met tijd) …
herhalingen uitrollen". De demo-site heeft "Tuindag, elke zaterdag"
(`sites/demo/scripts/demo-content.ts`, slug `zaterdag-tuindag`); na de eerste
zaterdag staat die bij "Eerder".

## 1. Wat er nu is

| Onderdeel | Waar | Stand |
|---|---|---|
| Regel | `EventSchema.repeat` (`packages/plugin-events/src/schemas.ts`) | vrije tekst, alleen getoond onder "Wanneer" in `EventView` (`public.tsx`) |
| Komend of geweest | `isPast()` (`href.ts`), `listEvents({ when })` (`events.ts`) | kijkt alleen naar `start`/`end`: een reeks is na de eerste keer "geweest" |
| Agenda en blok | `eventsPublicRoute` (`/events`), `EventsWidget` (`widget.tsx`), `EventList` | één regel per evenement; "komend" wordt beoordeeld bij het renderen, dus bij de laatste build of revalidatie |
| Aanmelden | `status`/`attend`/`withdraw`/`attendees` (`actions.ts`), `AttendButton`, `EventAttendeesScreen` | per evenement |
| Opslag aanmelding | tabel `attendances` in de kern (`content-core/src/db-schema.ts` en `db-schema.pg.ts`), via `UserStore` (`user-store-base.ts`: `attendeesOf`, `attendancesOf`, `attend`, `withdraw`) | uniek op `(event_slug, user_name)` |
| Opruimen | de privacytekst in `AttendButton` belooft het | bestaat niet (backlog, Agenda (c)); `removeEvent` laat de aanmeldingen ook staan |
| Tijd | `withZone()` (`href.ts`): lokale invoer krijgt de offset van die dag; `TZ = "Europe/Amsterdam"` vast | goed voor één datum |
| Leden plannen | `EventForm` (`event-tools.tsx`), `EventInput`/`writeEvent`/`editEvent` (`member-actions.ts`) | zonder herhaling |

De generieke admin toont geneste objecten en lijsten als JSON-vak
(`runtime-admin/src/admin/schema-form.tsx`). Een regel met weekdagen en
uitzonderingen vraagt dus een eigen editor.

## 2. Besloten (Mark)

- De standaard is iCalendar, RFC 5545: `RRULE`, `EXDATE`, afwijkende keren
  via `RECURRENCE-ID`. Een deelverzameling: dagelijks, wekelijks, maandelijks,
  interval, weekdagen, tot een datum of een aantal keer, losse uitzonderingen.
- De bezoeker kiest bij aanmelden "alleen deze keer" of "alle keren". Wie voor
  de reeks staat, kan zich voor één keer afmelden. Teller en maximum gelden
  per keer.
- Invoer via een formulier, geen vrije tekst.
- Testgeval: de Tuindag.

## 3. Begrippen

```mermaid
flowchart LR
    E["event (content, één item)<br/>start, end, recurrence, exceptions"] -->|"occurrences(event, venster)<br/>puur, recurrence.ts"| O["keer (Occurrence)<br/>sleutel = lokale datum<br/>2026-12-12"]
    X["exceptions[]<br/>vervalt / andere tijd of plek"] --> O
    O --> A["agenda, blok, evenementpagina"]
    O --> R["aanmelding<br/>attendances.occurrence"]
    E -->|"toRRule()"| I[".ics, schema.org"]
```

- **Reeks**: een `event` met een `recurrence`. Het blijft één contentitem met
  één slug, één historie en één pagina.
- **Keer**: één datum uit de reeks. Keren worden uitgerekend, niet opgeslagen.
- **Sleutel van een keer**: de lokale datum waarop de regel hem plaatst
  (`YYYY-MM-DD`, Europe/Amsterdam). De deelverzameling kent hooguit één keer
  per dag, dus de datum is uniek. De sleutel verandert niet als die keer naar
  een andere tijd of dag wordt verzet; het is het `RECURRENCE-ID` zonder tijd.

## 4. Opslagmodel

### 4.1 Gestructureerde velden, de RRULE wordt afgeleid

Voorstel: de regel staat als object in `EventSchema`; de RRULE-tekst wordt
ervan afgeleid (`toRRule()`), niet opgeslagen. Eén bron, zod valideert hem,
het formulier bindt er direct aan, en wat buiten de deelverzameling valt kan
niet worden ingevoerd. Een opgeslagen RRULE-string zou een parser vragen en
regels toelaten die de editor niet kan tonen. Beide opslaan geeft twee
waarheden. (Keuze A.)

```ts
// packages/plugin-events/src/recurrence.ts (React-vrij, geen store-imports)
const DAY = z.enum(["MO", "TU", "WE", "TH", "FR", "SA", "SU"]);
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);          // lokale datum

export const Recurrence = z.object({
  freq: z.enum(["daily", "weekly", "monthly"]),
  interval: z.number().int().min(1).max(99).default(1),
  byDay: z.array(DAY).default([]),          // wekelijks; leeg = de weekdag van start
  monthBy: z.enum(["day", "weekday"]).default("day"),  // "de 15e" of "de 2e dinsdag"
  nth: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(-1)]).optional(),
  until: DATE.or(z.literal("")).default(""), // laatste dag, inclusief
  count: z.number().int().min(1).max(730).optional(),
});

export const EventException = z.object({
  date: DATE,                                // de sleutel van de keer
  cancelled: z.boolean().default(false),
  start: z.string().default(""),             // ISO met offset, zoals event.start; leeg = ongewijzigd
  end: z.string().default(""),
  location: z.string().default(""),
  address: z.string().default(""),
  note: z.string().default(""),              // "in de kas wegens vorst"
});
```

In `EventSchema` komen `recurrence: Recurrence.optional()` en
`exceptions: z.array(EventException).default([])`. Regels, met een
`superRefine`:

- `until` en `count` gaan niet samen (RFC 5545). Geen van beide = zonder eind.
- `start` is de eerste keer (`DTSTART`) en moet zelf aan de regel voldoen: bij
  wekelijks zit de weekdag van `start` in `byDay`. De editor vult dat vanzelf.
- Maandelijks op dag 29, 30 of 31 slaat maanden zonder die dag over, zoals de
  RFC. De editor zegt dat erbij.
- Een `exception.date` die de regel niet oplevert, wordt genegeerd (en door de
  editor niet aangeboden).

De Tuindag wordt:

```json
{ "start": "2026-12-12T10:00+01:00", "end": "2026-12-12T13:00+01:00",
  "recurrence": { "freq": "weekly", "interval": 1, "byDay": ["SA"] }, "repeat": "" }
```

met als afgeleide `RRULE:FREQ=WEEKLY;BYDAY=SA`.

Buiten de deelverzameling: jaarlijks, `BYSETPOS`, `RDATE` (losse extra
keren: maak een eigen evenement), meer dan één keer per dag, en "deze en alle
volgende wijzigen" (dat is: de reeks beëindigen met `until` en een nieuwe
maken).

### 4.2 De bestaande `repeat`-tekst

`repeat` blijft bestaan en wordt **toelichting**: vrije tekst onder de regel
("niet in de schoolvakanties"). Er wordt niets automatisch uit vertaald: de
teksten zijn vrij en een verkeerd geraden regel is erger dan geen regel.
(Keuze B.)

- Zonder `recurrence` verandert er niets: de tekst staat onder "Wanneer", het
  evenement staat één keer in de agenda.
- Met `recurrence` toont de pagina de zin uit de regel
  (`describeRecurrence()`, §6.3) en daaronder `repeat` als die gevuld is.
- Omzetten is handwerk met een lijst: een script (via de `ContentStore`, niet
  met SQL) toont per site de evenementen met een gevulde `repeat`. De redactie
  vult de regel in en haalt de tekst weg waar die alleen de regel herhaalt. De
  demo-seed wordt in dezelfde stap aangepast. Hoeveel het er op commonground
  zijn, is niet geteld.

### 4.3 Tijdzones en zomertijd

Een reeks houdt de **kloktijd** vast: de Tuindag is om 10:00, in december
(`+01:00`) en in april (`+02:00`). Daarom rekent de uitrol in lokale
kalenderdatums en plakt hij per keer de kloktijd van `start` eraan:

1. Lees van `start` de lokale datum en kloktijd in Europe/Amsterdam, en van
   `end` het aantal dagen na `start` plus de kloktijd.
2. Stap met datumrekenkunde (alleen jaar, maand, dag; geen milliseconden)
   door de regel.
3. Maak per keer `datum + kloktijd` en geef die de offset van die dag.

Zo is er geen moment waarop "plus 7 × 24 uur" een uur verschuift. Twee
randgevallen, beide in de tests:

- Een kloktijd die niet bestaat (02:30 op 28 maart 2027) schuift naar 03:30;
  een kloktijd die twee keer bestaat (02:30 op 31 oktober 2027) krijgt de
  eerste, zomertijd. Zo doet de RFC het ook.
- `withZone()` bepaalt de offset nu met een benadering die alleen in die twee
  nachten tussen 02:00 en 03:00 kan missen. De uitrol krijgt de zuivere
  variant (twee stappen, zoals `wallToMs()` in
  `packages/plugin-prikker/src/zone.ts`; overnemen, niet importeren: plugins
  kennen elkaar niet).

De zone blijft de constante `TZ` in `href.ts`, maar de pure functies krijgen
hem als parameter. Een zone per site is dan later één instelling. In de .ics
staat `DTSTART;TZID=Europe/Amsterdam`, niet UTC, anders verschuift de reeks
in de agenda van de bezoeker bij de zomertijd.

## 5. De keren uitrekenen

### 5.1 Eigen code of een bibliotheek

| | Onderhoud | Omvang | Tijdzones | Oordeel |
|---|---|---|---|---|
| `rrule` 2.8.1 | laatste uitgave november 2023, sindsdien stil | 687 kB uitgepakt, hangt aan `tslib` | rekent in "UTC die doet alsof het lokaal is"; met `tzid` moet de aanroeper de uitkomst zelf terugzetten, een bekende bron van fouten rond de zomertijd | niet doen |
| `rrule-temporal` 2.3.1 | actief (december 2026) | 478 kB uitgepakt, plus een Temporal-polyfill zolang Node die niet zelf heeft | goed, via Temporal | te zwaar voor deze deelverzameling |
| `ical.js` ^2.2.1 | actief; zit al in de monorepo (`plugin-prikker/src/busy.ts` leest er agenda's mee) | groot; hoort niet in de browser van elke bezoeker | goed, mits er een `VTIMEZONE` bij zit | wel als **controle in de tests**, niet in de code |
| eigen code | van ons | naar schatting 150 regels | lokale datums, zie §4.3 | **voorstel** |

Voorstel: eigen code. De deelverzameling is klein (drie frequenties, geen
`BYSETPOS`), de moeilijke kant (tijdzones) valt weg door in lokale datums te
rekenen, en dezelfde functies draaien dan ook in de browser (voorbeeld in de
editor, de aanmeldknop) zonder een bibliotheek mee te sturen. De standaard
bewaken we met een test die elke regel ook als RRULE door `ical.js` haalt en
de uitkomsten vergelijkt (`ical.js` als devDependency van plugin-events).
(Keuze C.)

### 5.2 Waar en wat

`packages/plugin-events/src/recurrence.ts`: puur, geen React, geen store,
geen `Date.now()` (het moment komt als argument). Geëxporteerd naast
`./href` en `./schemas`, zodat scripts en de seed het kunnen gebruiken.

```ts
export type Occurrence = {
  date: string;        // sleutel, lokale datum
  start: string;       // ISO met offset, na een eventuele uitzondering
  end: string;
  location: string;
  address: string;
  note: string;
  cancelled: boolean;
  changed: boolean;    // wijkt af van de reeks
};

occurrences(event, { from, to, limit?, timeZone? }): Occurrence[]
nextOccurrence(event, now, timeZone?): Occurrence | null   // eerste die niet voorbij en niet vervallen is
lastEnd(event, timeZone?): string | null                   // null = zonder eind
describeRecurrence(recurrence, start, locale): string      // "Elke zaterdag", §6.3
toRRule(recurrence, timeZone?): string                     // "FREQ=WEEKLY;BYDAY=SA"
```

Een evenement zonder `recurrence` geeft één keer met `date` = de datum van
`start`. De rest van de plugin kent daardoor maar één vorm.

### 5.3 Begrenzing

- Uitrollen gebeurt altijd binnen een **venster** (`from`–`to`) en met een
  `limit` (standaard 100). Een reeks zonder eind is dus geen probleem.
- De lus loopt van `start` af (nodig om `count` te tellen) en stopt na 5000
  stappen. Dagelijks sinds vijf jaar is 1800 stappen, dat is niets.
- Het schema begrenst `interval` (99) en `count` (730).
- De vensters: de agenda 3 maanden vooruit, de evenementpagina de volgende 6
  keren, "Eerder" de laatste 60 keren (zoals nu). (Keuze E.)

## 6. Weergave

### 6.1 Lezen

`events.ts` krijgt `listOccurrences(store, { group, tag, when, from, to })`:
`listEvents` plus de uitrol, gesorteerd op de werkelijke `start` van de keer.
Het resultaat is `{ event, occurrence }[]`. `isPast()` wordt voor een reeks
"de laatste keer is voorbij" (`lastEnd`), zodat `listEvents({ when })` en
"geweest" op de pagina kloppen. De zoekindex (`content-types.ts`,
`search.docs`) noemt de eerstvolgende datum in plaats van `start`.

### 6.2 Agenda en blok

- **Agenda (`/events`)**: elke keer binnen het venster is een eigen regel, per
  maand gegroepeerd (`EventList` krijgt keren in plaats van evenementen). Een
  vervallen keer staat er doorgestreept met "vervalt", een afwijkende met zijn
  eigen tijd en plek. Voorbij het venster staat per reeks één regel: "Tuindag,
  elke zaterdag".
- **Blok (`EventsWidget`)**: met `limit: 5` zou één wekelijkse reeks het hele
  blok vullen. `EventsConfig` krijgt `series: "next" | "all"`, standaard
  `"next"`: per reeks alleen de eerstvolgende keer, met "elke zaterdag"
  erachter. (Keuze E.)
- **Groepspagina** (`agenda` in `member-actions.ts`, `GroupAgendaTools`):
  zelfde regel als het blok.

### 6.3 De evenementpagina

`/events/<slug>` blijft de pagina van de reeks. Onder "Wanneer":

```
Elke zaterdag, 10:00–13:00
Eerstvolgende: zaterdag 12 december 2026
Daarna: 19 dec · 26 dec (vervalt) · 2 jan · 9 jan · 16 jan
```

`describeRecurrence()` maakt de zin uit de regel: "Elke dag", "Elke 2 weken
op maandag en woensdag", "Elke maand op de 2e dinsdag", "Elke maand op de
15e", met "t/m 1 december 2026" of "10 keer" erachter. Nederlands eerst; de
zinnen komen in een tabel per taal zodra plugin-events zijn catalogus krijgt
(meertaligheid.md, stap B).

### 6.4 Een adres per keer

Voorstel: ja, `/events/<slug>/<datum>` (`/events/zaterdag-tuindag/2026-12-12`),
maar klein gehouden. (Keuze D.)

- Het is dezelfde `EventView` met die keer bovenaan (tijd, plek, toelichting
  van die keer) en de aanmeldknop op die keer. Nodig als doel voor een
  gedeelde link, een melding ("12 december vervalt") en de lijst van de
  organisator.
- `eventsPublicRoute` neemt nu hooguit twee segmenten. Een derde segment dat
  een datum is (`\d{4}-\d{2}-\d{2}`) en door de regel wordt opgeleverd, is een
  keer; elke andere datum is een 404. `attendees` blijft de eigen route van
  de site.
- De pagina wordt niet vooraf gebouwd maar bij het eerste bezoek, en krijgt
  `rel=canonical` naar de reeks. Zoekmachines zien één pagina per reeks.

### 6.5 Prerendering: "eerstvolgende" mag niet verouderen

Nu wordt "komend" beoordeeld bij het renderen en ververst een pagina alleen
na een opslag (`revalidatePath` in `touched()`, `member-actions.ts`). Met
reeksen wordt dat zichtbaarder: elke week schuift er iets op. Drie
mogelijkheden:

| | Hoe | Voor | Tegen |
|---|---|---|---|
| 1. Tijd op de route | `revalidate` van een uur op de catch-all | geen cron | het blok kan op elke pagina staan, dus de hele site ververst elk uur, ook zonder agenda |
| 2. In de browser | de pagina vraagt de stand op, zoals `AttendButton` nu `status` vraagt | altijd actueel | de agenda is dan geen HTML meer: slecht voor zoekmachines en zonder JavaScript |
| 3. Een sein van buiten | cron roept de site aan; die ververst alleen als er iets is opgeschoven | precies, goedkoop, en hetzelfde sein kan opruimen (§7.5) | een cronregel per site |

Voorstel: 3, met 2 alleen voor het aanmelddeel (dat is nu al zo en blijft
zo: tellers en "vol" komen uit de `status`-action op het moment van kijken).

```mermaid
sequenceDiagram
    participant C as cron (elk uur)
    participant S as site: POST /api/tick
    participant P as plugin-events: tick
    participant N as Next-cache
    C->>S: deploy.sh tick <site> (token, loopback)
    S->>P: tick(admin, { now, sinds })
    P->>P: is er een keer geëindigd of begonnen tussen sinds en now?
    alt ja
        P->>N: revalidatePath("/", "layout")
    end
    P->>P: aanmeldingen opruimen (§7.5)
```

- Het patroon bestaat al: `deploy.sh digest commonground` doet
  `POST /api/digest` op de loopback-poort met `INGEST_TOKEN`
  (docs/deploy-vps.md).
- `tick` wordt een **vierde haak** in `definePlugin`
  (`tick?: (admin, { now, since }) => Promise<void>`), met één dunne route per
  site. `plugin-prikker` heeft er meteen iets aan: `PrikkerService.purge()`
  "staat klaar voor een cron" (plugin-opslag.md §3). (Keuze F.)
- Of er iets is opgeschoven, beslist een pure functie
  (`rolledOver(events, since, now)`): alleen dan wordt de cache ongeldig. Op
  een site zonder evenementen vandaag gebeurt er niets.
- Zonder cron (lokaal, of een site die hem niet instelt) werkt alles, alleen
  veroudert "komend" zoals nu.

Deze stap staat los van herhalingen en lost het backlogpunt ook voor gewone
evenementen op. Hij kan als eerste.

## 7. Aanmelden

### 7.1 Datamodel

Eén kolom erbij in `attendances`:

| Kolom | Type | Betekenis |
|---|---|---|
| `occurrence` | `varchar(10) not null default ''` | `''` = het hele evenement (een los evenement, of de reeks: "alle keren"); `'2026-12-12'` = alleen die keer |

De unieke index wordt `(event_slug, user_name, occurrence)`. Bewust `''` en
geen `NULL`: een unieke index ziet `NULL`'s als verschillend, in MariaDB en
in Postgres. Bestaande rijen krijgen `''` en betekenen wat ze al betekenden.
De wijziging gaat in beide schema's (`db-schema.ts`, `db-schema.pg.ts`) met
een gegenereerde migratie per dialect.

De tabel blijft in de kern. Verhuizen naar plugin-opslag
(plugin-opslag.md) is netter, maar een aparte klus die hier niets oplevert.
(Keuze G.)

Wat iemand voor een keer geldt, volgt uit hooguit twee rijen:

```mermaid
flowchart TD
    Q["lid L, keer D"] --> A{"rij (L, D)?"}
    A -- ja --> S1["die status<br/>(komt / misschien / komt niet)"]
    A -- nee --> B{"rij (L, '')<br/>en D op of na de aanmelddag?"}
    B -- ja --> S2["komt (via de reeks)"]
    B -- nee --> S3["geen aanmelding"]
```

| Handeling | Rijen |
|---|---|
| "Ik kom", alleen deze keer | `(D, attending)` |
| "Ik kom", alle keren | `('', attending)` |
| Reekslid meldt zich voor één keer af | `(D, not)` erbij; de reeksrij blijft |
| Reekslid kiest voor één keer "misschien" | `(D, maybe)` erbij |
| Die ene afmelding terugdraaien | rij `(D, …)` weg |
| Afmelden voor de reeks | alle rijen van dit lid voor dit evenement weg |

De reeksrij kent alleen `attending`: "misschien, alle keren" zegt de
organisator niets. Een pure functie `effective(rows, date)` in
`recurrence.ts` (of een eigen `attendance.ts`) maakt hieruit de lijst en de
tellers voor één keer; `actions.ts` en het organisatorscherm gebruiken
dezelfde.

`UserStore` (`user-store-base.ts` plus de twee dialecten): `attend`,
`withdraw` en `attendance` krijgen een `occurrence`-argument met standaard
`''`; `attendeesOf(slug)` geeft alle rijen van het evenement (de plugin
rekent); nieuw is `purgeAttendances(slug, { before?, occurrences? })` voor
§7.5. Het contract staat in `content-core/test/user-store-contract.ts`.

### 7.2 Actions

- `status(admin, slug, date?)` geeft, naast wat het nu geeft, voor een reeks:
  `series: boolean` (sta ik voor alle keren) en `occurrences: { date, start,
  counts, full, mine, viaSeries, cancelled }[]` voor de volgende 6 keren (of
  alleen `date`).
- `attend(admin, slug, answer, scope)` en `withdraw(admin, slug, scope)` met
  `scope: "series" | { date }`. Voor een los evenement is er geen keuze en
  blijft de aanroep zoals nu.
- De server controleert de datum: hij moet door de regel worden opgeleverd,
  niet vervallen en niet voorbij zijn. Een datum uit de browser wordt nooit
  zomaar een rij.

### 7.3 Wat de bezoeker ziet

`AttendButton` toont op de reekspagina de volgende keren, elk met teller en
knoppen:

```
za 12 dec · 7 komen        [Ik kom] [Misschien] [Ik kom niet]
za 19 dec · 5 komen · vol  …
```

De eerste keer "Ik kom" op een reeks vraagt: **alleen deze keer** of **alle
keren**. Wie voor de reeks staat ziet "Je komt alle keren" met per keer
"deze keer niet", en onderaan "Afmelden voor alle keren". Op de pagina van
één keer (§6.4) staan alleen die keer en dezelfde keuze. De privacytekst
wordt: "Na afloop van een keer (of van de reeks) worden de aanmeldingen
opgeruimd."

Het accountoverzicht (`sites/demo` en `sites/commonground`,
`(site)/account/page.tsx`, via `attendancesOf`) toont de datum of "alle
keren" erbij.

### 7.4 Teller en maximum per keer

- De teller van keer D is `effective(rows, D)`: de losse aanmeldingen voor D
  plus de reeksleden zonder eigen rij voor D.
- `maxAttendees` geldt per keer. Een losse aanmelding wordt geweigerd als D
  vol is, zoals nu ("Vol … je kunt wel 'misschien' kiezen").
- Een aanmelding voor de reeks bezet een plek in elke komende keer. Ze wordt
  aangenomen als de eerstvolgende keer plek heeft. Voor latere keren binnen
  het venster die al vol zijn, krijgt het lid een rij `(D, maybe)` en de
  melding "19 december is vol; daar sta je op misschien". (Keuze H.)
- Een reeks met maximum 10 en 10 reeksleden is blijvend vol. Dat klopt: zo
  werkt een cursus.
- De controle en het schrijven zijn nu twee losse stappen (`attend` in
  `actions.ts`); twee gelijktijdige aanmeldingen kunnen samen over het
  maximum gaan. Dat bestaat al en wordt hier niet groter. Oplossen hoort in
  de `UserStore` (tellen en schrijven in één transactie), als eigen punt.

Het organisatorscherm (`EventAttendeesScreen`, `/events/<slug>/attendees`)
krijgt een keuze van de keer (standaard de eerstvolgende; het scherm is al
dynamisch, dus `?keer=2026-12-12` kan), toont per naam "via de reeks" of
"deze keer", en de mailknop mailt wie die keer (misschien) komt.

### 7.5 Als de regel wijzigt, een keer vervalt, en opruimen na afloop

Er wordt niets bijgewerkt op het moment van de wijziging. Het model is zo
gekozen dat rijen die niet meer passen **onschadelijk** zijn (`effective()`
kijkt alleen naar keren die de regel nu oplevert), en `tick` ruimt ze op.
Dat werkt ook als de wijziging via een weg komt die de plugin niet ziet.

| Gebeurtenis | Reeksleden | Losse aanmeldingen |
|---|---|---|
| Andere tijd of plek voor de hele reeks | blijven | blijven (de datum is de sleutel) |
| Andere dag (zaterdag wordt zondag) | blijven, volgen de regel | de datum bestaat niet meer: melding, rij weg bij de volgende `tick` |
| Reeks eindigt eerder (`until`) | blijven tot na de laatste keer | latere datums: als hierboven |
| Eén keer vervalt | niets te doen; de keer toont "vervalt", aanmelden is dicht | blijven tot na de datum, zodat de organisator ze nog kan mailen |
| Eén keer verzet | blijven | blijven |
| Evenement verwijderd | alle rijen weg bij de volgende `tick` | idem |

Opruimen (de belofte uit de privacytekst; nu backlog, Agenda (c)) doet
`tick`, elke nacht:

- rijen met een datum: weg **14 dagen** na het einde van die keer;
- rijen `''` van een los evenement: weg 14 dagen na het einde;
- rijen `''` van een reeks met een eind: weg 14 dagen na de laatste keer;
- rijen `''` van een reeks zonder eind: blijven zolang de reeks loopt. Dat
  is geen "na afloop"; het lid kan zich altijd afmelden;
- rijen waarvan het evenement of de datum niet meer bestaat: meteen weg.

De 14 dagen geven de organisator tijd voor een bericht achteraf. (Keuze I.)

Meldingen aan aangemelden ("12 december vervalt", "voortaan op zondag") zijn
een eigen stap. De plugin hoort een wijziging via `onItemChanged`
(`runtime-admin/src/plugin.ts`) en kan het bestaande meldingenkanaal
gebruiken (`notifyGroup`). Tot die stap er is, mailt de organisator zelf via
de lijst.

## 8. Afwijkende en vervallen keren

Opslag: `exceptions[]` op het evenement (§4.1), met de datum van de keer als
sleutel. Het is content: de wijziging staat in de historie en het maken van
een uitzondering is een gewone `putItem`.

- **Vervalt**: `{ date, cancelled: true, note }`. De keer blijft zichtbaar
  als "vervalt" tot de datum voorbij is. Stil weglaten (een kale `EXDATE`)
  laat wie zich had aangemeld in het ongewisse. (Keuze J.)
- **Andere tijd of plek**: `{ date, start, end, location, address, note }`;
  lege velden nemen de reeks over. `start` is een volledige tijd en mag op
  een andere dag liggen: de keer sorteert op zijn nieuwe tijd, de sleutel
  blijft de oorspronkelijke datum.
- **Bewerken**: in de editor (§9, stap 5) staat onder de regel een lijst van
  de komende keren met per keer "wijzig" en "vervalt". Op de pagina van een
  keer krijgen de maker en de beheerders dezelfde twee knoppen in
  `EventTools` (rechten zoals nu, via de PDP: `update` op het evenement).
- In de .ics: een afwijkende keer is een eigen `VEVENT` met dezelfde `UID` en
  `RECURRENCE-ID;TZID=Europe/Amsterdam:20261226T100000`; een vervallen keer
  is dat ook, met `STATUS:CANCELLED`.

## 9. Uitvoer (latere stappen)

**.ics.** `eventIcs(event)` in een pure `ics.ts` (tekst opbouwen zoals
`plugin-prikker/src/invite.ts`): een `VTIMEZONE` voor Europe/Amsterdam, de
reeks als `VEVENT` met `DTSTART;TZID=…`, `RRULE`, en de uitzonderingen uit
§8. Let op: met een `DTSTART` in lokale tijd moet `UNTIL` in UTC
(RFC 5545 §3.3.10). `UID` is `<slug>@<host>`, zodat een tweede download
bijwerkt in plaats van verdubbelt. `PublicRouteResult` kent alleen `render`
en `redirect`; het bestand komt dus uit een dunne route van de site
(`/events/<slug>/ics`). Een feed van de hele agenda (abonneren) kan daarna
met dezelfde functie.

**schema.org.** JSON-LD op de reekspagina: een `Event` met `eventSchedule`
(`Schedule`: `repeatFrequency: "P1W"`, `byDay`, `startTime`, `endTime`,
`startDate`, `endDate`, `exceptDate`, `scheduleTimezone:
"Europe/Amsterdam"`). Voor zover bekend leest Google `eventSchedule` niet
voor zijn evenementenweergave; die wil een `startDate`. Daarom daarnaast de
eerstvolgende keer als `Event` met `startDate`, en op de pagina van een keer
die keer, met `eventStatus` `EventCancelled` of `EventRescheduled` (plus
`previousStartDate`) bij een uitzondering. De plugins hebben nu nergens
JSON-LD; dit is de eerste.

## 10. Stappen

Elke stap is los op te leveren en laat de site werkend achter.

| Stap | Wat | Maat | Tests |
|---|---|---|---|
| 1 | **Vers houden**: haak `tick`, route `/api/tick` (demo, commonground), `deploy.sh tick <site>`, cronregel, `rolledOver()`. Lost het backlogpunt op voor gewone evenementen | S | `rolledOver` (grenzen van het venster, niets vandaag); route weigert zonder token |
| 2 | **Uitrol**: `recurrence.ts` met `Recurrence`, `EventException`, `occurrences`, `nextOccurrence`, `lastEnd`, `describeRecurrence`, `toRRule` | M | tabeltests per frequentie; interval; `until` en `count`; de 31e en "laatste vrijdag"; zomertijd (27 maart en 3 april 2027; 02:30 in beide overgangsnachten); uitzonderingen; begrenzing; elke regel ook via `ical.js` vergeleken |
| 3 | **Schema**: `recurrence` en `exceptions` in `EventSchema`, `emptyData`, de demo-seed (Tuindag), label van `repeat`. De admin toont de regel nog als JSON-vak | S | oude items parseren ongewijzigd; `superRefine` (start past bij de regel, `until` en `count` niet samen) |
| 4 | **Weergave**: `listOccurrences`, `isPast` voor reeksen, `EventList` op keren, `series` in `EventsConfig`, de reekspagina (zin plus komende keren), zoekindex | M | `listOccurrences` met een nepstore (volgorde, `when`, venster); blok toont één keer per reeks; de Tuindag staat na zaterdag nog bij komend |
| 5 | **Editor**: `RecurrenceEditor` (frequentie, interval, weekdagen, eind, voorbeeld van de eerste keren) in de admin en in `EventForm` voor leden (`EventInput` krijgt `recurrence`) | M | omzetten formulier naar regel en terug (puur); met de hand in de demo: Tuindag maken, wijzigen, beëindigen |
| 6 | **Aanmelden per keer**: kolom `occurrence` plus migraties, `UserStore`, `effective()`, `status`/`attend`/`withdraw` met `scope`, `AttendButton`, organisatorscherm, accountoverzicht | L | het `UserStore`-contract op beide dialecten; `effective` (alle rijen uit §7.1); maximum per keer, reeks bij een volle latere keer; actions weigeren een datum buiten de regel |
| 7 | **Opruimen**: `purgeAttendances`, de regels van §7.5 in `tick`, de privacytekst | S | per regel uit §7.5 een geval; een reeks zonder eind blijft staan; verwijderd evenement |
| 8 | **Uitzonderingen en adres per keer**: knoppen "wijzig" en "vervalt", `/events/<slug>/<datum>`, canonical | M | route: geldige datum, ongeldige datum (404), vervallen keer; aanmelden dicht bij vervallen |
| 9 | **.ics** per evenement | S | uitvoer teruglezen met `ical.js` en vergelijken met `occurrences()`; `UNTIL` in UTC |
| 10 | **schema.org** | S | JSON-LD per geval (reeks, keer, vervallen) als momentopname |
| 11 | **Bestaande teksten**: script met de lijst per site, omzetten met de redactie | S | geen |
| 12 | **Meldingen** bij wijzigen of vervallen | M | wie krijgt wat, per rij uit de tabel in §7.5 |

Volgorde: 1 kan meteen. 2, 3 en 4 maken de Tuindag zichtbaar goed en zijn
samen de eerste oplevering. 5 maakt het bruikbaar voor de redactie. 6 en 7
horen bij elkaar. 8 tot 12 in elke volgorde.

Bij elke stap hoort een regel in `CHANGELOG.md`, de handleiding (wat de
redacteur ermee kan) en `docs/architecture.md`; stap 1 ook in
`docs/deploy-vps.md`, stap 6 in de backlog (Agenda (c) deels af).

## 11. Keuzes voor Mark

**A. Opslag van de regel.** *Voorstel:* gestructureerde velden, de RRULE
afgeleid (§4.1). Alternatief: de RRULE-string opslaan; dat is dichter bij de
standaard, maar vraagt een parser en laat regels toe die de editor niet kan
tonen.

**B. De oude `repeat`-tekst.** *Voorstel:* blijft als toelichting; omzetten
met de hand aan de hand van een lijst (§4.2). Alternatief: veld laten
vervallen zodra er een regel is.

**C. Uitrekenen.** *Voorstel:* eigen code, met `ical.js` als controle in de
tests (§5.1). Alternatief: `rrule-temporal` als de deelverzameling later
toch groeit (jaarlijks, `BYSETPOS`).

**D. Een adres per keer.** *Voorstel:* ja, `/events/<slug>/<datum>`, bij het
eerste bezoek gebouwd, canonical naar de reeks, in stap 8 (§6.4).
Alternatief: alleen ankers op de reekspagina; dan is er geen doel voor een
link naar één keer.

**E. Vensters en het blok.** *Voorstel:* agenda 3 maanden vooruit, de
reekspagina 6 keren, het blok één keer per reeks (§5.3, §6.2).

**F. `tick` als vierde haak van een plugin.** *Voorstel:* ja, elk uur, één
route en één cronregel per site; de prikker gebruikt hem daarna voor zijn
eigen opruimen (§6.5). Alternatief: een functie die alleen plugin-events
exporteert.

**G. Waar `attendances` woont.** *Voorstel:* in de kern laten en één kolom
toevoegen (§7.1). Alternatief: eerst verhuizen naar plugin-opslag; dat kan
alleen op Postgres en schuift het aanmelden per keer een stap op.

**H. Reeks en een volle keer.** *Voorstel:* de reeksaanmelding gaat door als
de eerstvolgende keer plek heeft; op latere volle keren sta je op "misschien"
(§7.4). Alternatief: weigeren zolang er binnen het venster een volle keer is.

**I. Bewaartermijn.** *Voorstel:* 14 dagen na de keer of na de reeks; een
reeks zonder eind bewaart zijn reeksleden zolang hij loopt (§7.5).
Alternatief: reeksleden van een reeks zonder eind elk jaar om bevestiging
vragen.

**J. Een vervallen keer.** *Voorstel:* zichtbaar als "vervalt" tot de datum
voorbij is (§8). Alternatief: weglaten uit de agenda.

**K. Wie mag een reeks maken.** *Voorstel:* ook leden, via `EventForm`
(stap 5), met dezelfde rechten als voor een los evenement. Alternatief:
alleen de redactie, in de admin.

## 12. Bewust niet

- Jaarlijks, `BYSETPOS`, `RDATE`, meer keren per dag (§4.1).
- "Deze en alle volgende wijzigen" als één handeling.
- Een .ics **inlezen** als bron van evenementen.
- Een wachtlijst bij een volle keer.
- Een tijdzone per evenement; de zone is die van de site.
- De organisator laten kiezen dat aanmelden alleen per keer of alleen voor de
  reeks kan: de keuze ligt bij de bezoeker (§2).
