# Gesprekken-plugin: een venster op de e-dienst Gesprekken

> Ontwerp van 10 december 2026 (Mark + Claude). Status: **voorstel**, nog niets
> gebouwd. Gaat over twee repo's: de e-dienst **Gesprekken** (Go, eigen repo) en
> **Imprint** (deze repo, `plugin-gesprekken`). De open keuzes staan in §11.

## 1. Probleem

Gesprekken is een losse e-dienst voor chat: gesprekken, gespreksdeelnemers,
deelnames, bijdragen in Markdown met versies, leesbevestigingen en bijlagen,
achter een REST-API onder `/v1` volgens de NL API Design Rules. Mark wil die
chat op Imprint-sites tonen, voor ingelogde leden, zonder dat Imprint zelf
gesprekken gaat bewaren. Dezelfde backend moet ook andere kanalen bedienen:
telefoon, een puur sprekend kanaal (iemand die blind is) en een eigen apparaat.

Drie dingen staan dat nu in de weg (stand van de Gesprekken-code, gelezen op
10-12-2026):

1. **Geen toegangscontrole.** Geen token, geen sessie, CORS `*`. De voorkant
   "logt in" door een deelnemer uit de volledige lijst te kiezen
   (`UserPicker.jsx`). Wie de bijdrager of lezer is, staat in de body van het
   verzoek (`bijdragerId`, `lezerId`), net als de tijdstippen (`geleverd`,
   `gelezenOp`). De regel "alleen de bijdrager mag bewerken" vergelijkt twee
   waarden die allebei van de client komen.
2. **Live volgen is polling.** `ChatView.jsx` haalt elke 3 seconden *alle*
   bijdragen van het gesprek op, met bijdragers, bijlagen en alle lezingen, zonder
   paginering. De kosten groeien met de lengte van het gesprek maal het aantal
   open vensters.
3. **Geen manier om een apparaat zonder toetsenbord aan te melden.**

Wat verder opviel en in dit ontwerp meegenomen is:

- `GET /v1/gesprekken` geeft alles terug; "mijn gesprekken" is een filter in de
  browser (`GesprekkenList.jsx`).
- De geneste routes controleren niet of een bijdrage bij het gesprek uit het pad
  hoort (`GetBijdrage`, `UpdateBijdrage`, `PatchBijdrage`, `CreateLezing` zoeken
  alleen op `bijdrageId`). Zodra toegang per gesprek geldt, is dat een lek.
- Documenten (`/v1/documenten`, MinIO) zijn te uploaden en te downloaden door
  iedereen die het id kent; `bronId` komt van de client.
- Bewerken schrijft de versie en de nieuwe tekst in losse statements, zonder
  transactie.
- Foutantwoorden geven de databasefout door in `detail`.
- `referentie` van een deelnemer is een vrije tekst zonder unieke index.
- Het model en de OpenAPI noemen de tekst Markdown (`text/markdown`), maar de
  enige client schrijft en toont WhatsApp-notatie (`*vet*`, `_cursief_`,
  `~doorhalen~`, `formatMessage.js`). In CommonMark is `*vet*` cursief. Zie
  keuze K7.

## 2. Uitgangspunten

Besloten door Mark:

- Gesprekken blijft een losse e-dienst en **de bron**. De plugin bewaart geen
  gesprekken, bijdragen of lezingen; hij is een UI.
- Eén backend, meerdere kanalen (computer, telefoon, spraak, eigen apparaat).
- Gesprekken aanvaardt Imprint-gebruikers; Imprint krijgt een kleine haak om dat
  mogelijk te maken. Een apparaat koppel je zoals bij WhatsApp: met een QR-code.
- Het venster volgt live wat er gebeurt.

Daaruit volgt voor het ontwerp:

- **Elk kanaal is een gewone client van dezelfde API**, met een bearer-token. De
  Imprint-plugin is er één van, niet een bevoorrechte tussenlaag.
- **Gesprekken kent geen wachtwoorden en geen e-mailadressen.** Identiteit komt
  van een uitgever die Gesprekken vertrouwt (een Imprint-site).
- **Imprint kent geen gesprekken.** `plugin-gesprekken` heeft geen contenttype
  en geen plugin-opslag.

```mermaid
flowchart LR
  subgraph imprint["Imprint-site (uitgever)"]
    S["sessie (cookie)"] --> T["bewijs uitgeven<br/>(plugin-action)"]
    J["/.well-known/jwks.json"]
    P["plugin-gesprekken<br/>client-eiland"]
  end
  subgraph g["e-dienst Gesprekken"]
    A["/v1 REST"]
    E["/v1/gebeurtenissen (SSE)"]
    K["apparaatkoppeling"]
    DB[(Postgres)]
  end
  T -->|"JWT, 10 min"| P
  P -->|"Bearer"| A
  P -->|"Bearer, stroom"| E
  g -.->|"haalt publieke sleutels"| J
  D["telefoon / spraak / eigen apparaat"] -->|"apparaattoken"| A
  D --> E
  D --> K
  A --> DB
  E --> DB
```

## 3. Identiteit: een ondertekend bewijs

### 3.1 Vergelijking

| | Ondertekend bewijs (JWT) + JWKS | Volledige OIDC-provider in Imprint | Token-introspectie (RFC 7662) |
|---|---|---|---|
| Werk in Imprint | sleutel, één adres, één uitgeef-functie | autorisatie-endpoint, toestemming, clientregistratie, discovery, id-tokens, redirects | opake tokens + een endpoint dat Gesprekken mag bevragen |
| Werk in Gesprekken | handtekening en claims controleren | idem, plus de redirect-stroom | per verzoek (of per cache-periode) Imprint bellen |
| Koppeling in bedrijf | geen: Gesprekken werkt door als de site even weg is | geen | hard: site weg = chat weg; extra vertraging per verzoek |
| Intrekken | binnen de levensduur van het bewijs (10 min) | idem | direct |
| Nodig voor | een UI op de eigen site | "inloggen met Imprint" op een vreemd domein | directe intrekking |

**Voorstel: het ondertekende bewijs.** De plugin draait op de site waar het lid
al ingelogd is; er is geen derde partij die een redirect-stroom nodig heeft. Een
levensduur van 10 minuten geeft bijna dezelfde intrekbaarheid als introspectie,
zonder de koppeling in bedrijf. De weg naar OIDC blijft open: `iss`, `aud`, `sub`
en een JWKS zijn dezelfde bouwstenen; een discovery-document en een
autorisatie-endpoint kunnen er later bij zonder dat Gesprekken verandert.

### 3.2 Het bewijs

Een JWT, ondertekend met **EdDSA (Ed25519)**; Node (`node:crypto`) en Go kunnen
dat zonder extra afhankelijkheid van betekenis.

| Claim | Inhoud | Waarom |
|---|---|---|
| `iss` | de oorsprong van de site (`https://…`) | welke uitgever |
| `aud` | de naam van deze Gesprekken-installatie | een bewijs voor een andere e-dienst werkt hier niet |
| `sub` | het id van de `users`-rij, als tekst | stabiel, ook als de naam ooit wijzigt; geen e-mailadres |
| `name` | de weergavenaam van het lid | wat andere deelnemers zien |
| `groepen` | slugs van groepen waarvan het lid actief lid is **en** waarvoor de site een groepsgesprek heeft aangezet | toegang tot groepsgesprekken (§4), niet meer dan nodig |
| `iat`, `exp` | uitgifte en einde; `exp − iat` = 10 minuten | Gesprekken weigert bewijzen die langer dan 15 minuten gelden |
| `jti` | willekeurig | herleidbaar in logs; geen replay-administratie |

Niet in het bewijs: e-mailadres, rol op de site, wachtwoordgegevens, andere
groepslidmaatschappen.

Voor beheer (een groepsgesprek aanmaken, een deelnemer afsluiten) geeft de site
**zichzelf** een bewijs: `sub` = de uitgever zelf, `scope: "beheer"`, één minuut
geldig, alleen serverside gemaakt en gebruikt. Zelfde sleutel, zelfde controle.

### 3.3 Uitgeven en verversen

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (plugin-eiland)
  participant I as Imprint-site
  participant G as Gesprekken
  B->>I: plugin-action "bewijs" (sessie-cookie, zelfde oorsprong)
  I->>I: sessie geldig? lid bestaat nog? groepen ophalen
  I-->>B: JWT (10 min) + adres van Gesprekken
  B->>G: GET /v1/gesprekken (Authorization: Bearer)
  G->>G: kid onbekend? JWKS van deze uitgever ophalen (cache)
  G->>G: handtekening, iss, aud, exp; deelnemer zoeken of aanmaken
  G-->>B: 200, alleen eigen gesprekken
  Note over B,I: ruim voor exp: opnieuw stap 1, zonder dat het lid iets merkt
```

- **Geen refresh-token in de browser.** De sessie-cookie van Imprint is het
  middel om te verversen. Het bewijs staat alleen in het geheugen van de pagina,
  niet in `localStorage`.
- **Bij elke uitgifte leest Imprint de `users`-rij opnieuw.** De sessie-cookie
  zelf is niet intrekbaar (backlog: "sessies intrekbaar"); een verwijderd of
  geblokkeerd lid krijgt zo binnen 10 minuten geen toegang meer tot Gesprekken.
- **De uitgeef-functie hoort in de engine** (`@imprint/runtime-admin`,
  bijvoorbeeld `issueServiceToken(admin, { audience, claims, ttl })`), niet in de
  plugin: een volgende e-dienst gebruikt dezelfde haak. De plugin roept hem aan
  vanuit een gewone plugin-action; daar is geen nieuwe route voor nodig.

### 3.4 Sleutelbeheer en -wissel

- Per site een sleutelpaar. De privésleutel staat in de omgeving van de site
  (`imprint.secrets`, naast `SESSION_SECRET`), nooit in de repo.
- De publieke sleutels staan op `/.well-known/jwks.json`: een dun routebestand
  in de site dat doorverwijst naar een handler in `runtime-admin` (zoals
  `api/media/route.ts` naar `mediaApi`). Plugins hebben geen haak voor
  HTTP-routes; voor dit ene adres is dat ook niet nodig.
- `kid` = de JWK-thumbprint (RFC 7638).
- De configuratie neemt een **lijst** sleutels; de eerste ondertekent, alle
  staan in de JWKS. Wisselen: (1) nieuwe sleutel achteraan toevoegen, (2) wachten
  tot de cache van Gesprekken verlopen is (10 minuten), (3) nieuwe sleutel
  vooraan zetten, (4) na 15 minuten de oude weghalen. Geen onderbreking.
- Gesprekken bewaart een JWKS 10 minuten en haalt hem opnieuw op bij een
  onbekende `kid`, hooguit één keer per minuut per uitgever. De sleutel komt
  altijd van het **geconfigureerde** adres van de uitgever, nooit van een adres
  uit het token (`jku`). Toegestane algoritmen staan vast (`EdDSA`); `none` en
  HMAC worden geweigerd.
- Gelekte sleutel: uit de JWKS halen en Gesprekken herstarten (of de cache via
  een beheeractie legen); alle bewijzen van die sleutel zijn dan ongeldig.

### 3.5 Van lid naar gespreksdeelnemer

Gesprekken houdt een lijst **vertrouwde uitgevers** bij (configuratie, later een
tabel): per uitgever een korte code, `iss`, het JWKS-adres, de toegestane
oorsprongen (CORS) en het deelnemertype voor nieuwe deelnemers.

- De `referentie` van een deelnemer wordt `urn:uitgever:<code>:<sub>`, met een
  unieke index. Het veld bestaat al en is hiervoor bedoeld ("URN die de
  deelnemer buiten dit systeem identificeert").
- **Eerste keer:** bij het eerste geldige bewijs maakt Gesprekken de deelnemer
  aan (naam uit `name`, type volgens de uitgever, standaard `partij`). Daarna
  zoekt het op `referentie`.
- **Naam gewijzigd:** wijkt `name` af van wat er staat, dan werkt Gesprekken de
  naam bij. Imprint blijft de bron van de naam.
- **Meerdere sites:** dezelfde persoon op twee sites is twee deelnemers. Dat is
  bewust: de sites weten niets van elkaar, en samenvoegen op e-mailadres zou
  Gesprekken persoonsgegevens geven die het niet nodig heeft. Een gesprek kan wel
  deelnemers van verschillende uitgevers hebben.
- Bestaande deelnemers (handmatig aangemaakt, vrije referentie) blijven bestaan;
  een beheerder kan er één aan een lid koppelen door de referentie te zetten.

## 4. Autorisatie in Gesprekken

De identiteit komt voortaan **uit het token**; `bijdragerId` en `lezerId` in de
body vervallen, en `geleverd` en `gelezenOp` zet de server.

| Handeling | Wie |
|---|---|
| Gesprek lezen (gesprek, deelnames, bijdragen, versies, lezingen, stroom) | wie een lopende deelname heeft, of wie in `groepen` de groep van het gesprek heeft |
| Bijdrage plaatsen, lezing registreren | idem |
| Bijdrage bewerken of terugtrekken | alleen de bijdrager (regel bestaat, nu op het token) |
| Gesprekkenlijst | alleen de eigen gesprekken (filter in de query, niet in de browser) |
| Gesprek aanmaken | elke deelnemer; de maker krijgt een deelname met rol `beheerder` |
| Deelnemer toevoegen of deelname beëindigen | beheerder van dat gesprek; jezelf beëindigen mag altijd |
| Deelnemers opvragen | jezelf, en wie een gesprek met je deelt |
| Deelnemers beheren, gesprek verwijderen, groepsgesprek aanmaken | alleen `scope: beheer` (de uitgever zelf) |
| Document uploaden | elke deelnemer; de uploader wordt vastgelegd |
| Document downloaden | wie het gesprek van de bijbehorende bijdrage mag lezen; zonder bijdrage alleen de uploader |

**Groepsgesprekken.** Een gesprek krijgt een optionele `context`
(`urn:uitgever:<code>:groep:<slug>`). Wie een bewijs van die uitgever heeft met
die groep in `groepen`, mag erin; de deelname wordt bij de eerste toegang
aangemaakt (voor "gelezen door iedereen" en de deelnemerslijst). Verlaat iemand
de groep, dan verdwijnt de groep uit het volgende bewijs en eindigt de toegang
binnen 10 minuten; Gesprekken sluit de deelname af bij de eerstvolgende
geweigerde toegang. Er is dus geen synchronisatie van lidmaatschappen nodig en
geen haak op ledenmutaties in Imprint (die bestaat ook niet). Zie keuze K3.

**Nodig in de handlers:** één middleware die het token controleert en de
deelnemer in de context zet; één functie `magLezen(deelnemer, gesprek)`; en in
elke geneste route de controle dat de bijdrage bij het gesprek uit het pad
hoort.

**Bijlagen in de browser.** Een `<img>` stuurt geen `Authorization`-header mee.
Voorstel: `GET /v1/documenten/{id}/download` geeft met een token een omleiding
naar een kort geldig ondertekend adres van de objectopslag (presigned, 60
seconden); de plugin haalt dat adres op en zet het in `src`.

**Overgang van de open API.** Eén instelling `AUTH_MODE`:

| Stand | Gedrag | Waar |
|---|---|---|
| `off` | zoals nu | alleen lokaal ontwikkelen |
| `optional` | een token wordt gecontroleerd en gaat vóór de body; zonder token werkt het oude gedrag, met een waarschuwing in het log | labomgeving, tijdens de ombouw |
| `required` | zonder geldig token `401` met `WWW-Authenticate: Bearer`; body-identiteit genegeerd | elke omgeving die van buiten bereikbaar is |

De bestaande React-voorkant blijft bruikbaar als testgereedschap via een
**ontwikkel-uitgever**: een lokaal sleutelpaar en een klein commando dat een
bewijs voor een gekozen deelnemer maakt; de deelnemerkiezer vraagt dat aan in
plaats van zelf een id mee te sturen. De ontwikkel-uitgever staat nooit in de
lijst van een bereikbare omgeving. De API-versie gaat naar 2.0.0 (`/v2` of een
duidelijke breuk in `/v1`, zie K8), `openapi.json` krijgt een `securityScheme`.

**CORS.** `*` vervalt. `Access-Control-Allow-Origin` is de oorsprong van het
verzoek als die bij een vertrouwde uitgever hoort, met `Vary: Origin`;
toegestane headers `Authorization, Content-Type, Accept, Last-Event-ID,
Idempotency-Key`. Geen `Allow-Credentials`: er gaan geen cookies naar
Gesprekken. Apparaten en apps zonder browser hebben geen CORS nodig.

## 5. Een apparaat koppelen met een QR-code

De OAuth **device authorization grant** (RFC 8628) is precies dit geval: een
apparaat zonder toetsenbord toont (of spreekt) een code, de gebruiker keurt goed
op een apparaat waar hij al ingelogd is.

**Wie geeft het apparaat zijn token?** Gesprekken zelf, niet Imprint. Een
apparaat moet weken blijven werken; een lang geldig token van Imprint zou
Gesprekken dwingen bij Imprint na te vragen of het nog geldt (introspectie, in
§3.1 afgewezen). Als Gesprekken het apparaattoken uitgeeft en bewaart, is
intrekken direct en lokaal. De **goedkeuring** is een verzoek met het gewone
bewijs van het lid; daarmee staat vast wie het apparaat koppelt.

```mermaid
sequenceDiagram
  autonumber
  participant A as Apparaat
  participant G as Gesprekken
  participant L as Lid (telefoon of pc, ingelogd op de site)
  participant I as Imprint-site
  A->>G: POST /v1/apparaatkoppelingen {naam, uitgever}
  G-->>A: device_code, user_code (8 tekens), verification_uri(_complete), expires_in 600, interval 5
  A->>A: toont QR van verification_uri_complete, of leest de code voor
  loop elke 5 s
    A->>G: POST /v1/token (grant_type=device_code)
    G-->>A: authorization_pending
  end
  L->>I: scant QR → /gesprekken/koppel?code=… (logt zo nodig eerst in)
  I-->>L: bewijs (zoals §3.3)
  L->>G: GET /v1/apparaatkoppelingen/{user_code} (Bearer)
  G-->>L: naam van het apparaat, tijdstip van aanvraag
  L->>L: leest: "Koppel 'Keukenluidspreker'? Code BCDF-GHJK"
  L->>G: POST /v1/apparaatkoppelingen/{user_code}/goedkeuring (Bearer)
  G->>G: apparaat vastleggen bij deze deelnemer
  A->>G: POST /v1/token
  G-->>A: apparaattoken
  I->>I: melding aan het lid: "Nieuw apparaat gekoppeld"
```

Stap voor stap:

1. Het apparaat vraagt een koppeling aan. `uitgever` is de code van de site
   waarvoor het is ingesteld; Gesprekken kiest daarmee het `verification_uri`
   (de koppelpagina van die site). Zonder `uitgever` wijst het adres naar een
   keuzepagina van Gesprekken zelf.
2. `user_code`: 8 tekens uit 20 medeklinkers (`BCDF-GHJK`), zoals de RFC
   aanraadt: geen woorden, goed voor te lezen. `device_code`: 32 willekeurige
   bytes, alleen bij het apparaat bekend. Beide 10 minuten geldig, eenmalig.
3. Met scherm: QR. Zonder scherm: het apparaat spreekt de code en het lid typt
   hem in op `/gesprekken/koppel`.
4. De koppelpagina vraagt **altijd** om een uitdrukkelijke bevestiging, ook als
   de code in de QR zat, en toont de naam van het apparaat en de code om te
   vergelijken.
5. Het apparaat krijgt bij de volgende poll zijn token. Antwoorden volgens de
   RFC: `authorization_pending`, `slow_down`, `access_denied`, `expired_token`.
6. De plugin zet een Imprint-melding voor het lid (de bestaande meldingen); de
   plugin doet de goedkeuring zelf, dus hij weet het zonder terugkoppeling van
   Gesprekken.

**Het apparaattoken** (keuze K5): één opaak token, gehasht bewaard (zelfde
patroon als `api_tokens` in Imprint: prefix + hash), bij elk verzoek in de
database opgezocht. Het vervalt na 90 dagen zonder gebruik en uiterlijk na een
jaar. Geen refresh-stroom: dat houdt een eenvoudig apparaat eenvoudig, en de
opzoeking maakt intrekken direct. Een apparaat handelt als de deelnemer, maar
mag geen andere apparaten goedkeuren en geen beheer doen.

**Intrekken.** `GET /v1/apparaten` (eigen apparaten: naam, gekoppeld op, laatst
gebruikt) en `DELETE /v1/apparaten/{id}`; de plugin toont dit als "Mijn
apparaten". Intrekken sluit ook de open stromen van dat apparaat. Verdwijnt het
lid zelf, dan sluit de site de deelnemer af met een beheerbewijs
(`DELETE /v1/gespreksdeelnemers/{id}/apparaten`); gebeurt dat niet, dan vangt de
vervaltermijn het op.

## 6. Live volgen

### 6.1 Mechanisme

| | Polling (nu) | Long-polling | Server-sent events | Websockets |
|---|---|---|---|---|
| Vertraging | tot 3 s | direct | direct | direct |
| Belasting | elke 3 s de hele lijst per venster | één hangend verzoek | één open verbinding, alleen wijzigingen | idem |
| Door proxies heen | altijd | altijd | gewoon HTTP; buffering uitzetten | upgrade nodig; vaker gedoe |
| Herstel na breuk | vanzelf | zelf bouwen | `Last-Event-ID` in de standaard | zelf bouwen |
| Richting | – | server → client | server → client | beide |

**Voorstel: SSE voor lezen, REST blijft voor schrijven.** Chat heeft alleen
server → client nodig; schrijven gaat al via REST en houdt zo zijn foutafhandeling,
validatie en OpenAPI. Websockets voegen pas iets toe bij veel kleine berichten
van client naar server. Zelfs "is aan het typen" kan zonder: een `POST` per paar
seconden en een vluchtige gebeurtenis in de stroom. Long-polling blijft als
terugval voor apparaten die geen stroom kunnen lezen (§8).

### 6.2 De stroom

`GET /v1/gebeurtenissen` (`text/event-stream`): **één stroom per client** met
alles wat de deelnemer mag zien, optioneel versmald met `?gesprek=<id>`. Eén
stroom volstaat dan voor het open gesprek én de ongelezen-tellers in de lijst.

| Gebeurtenis | Gegevens |
|---|---|
| `bijdrage.geleverd` | de bijdrage, zoals `GET …/bijdragen/{id}` hem geeft |
| `bijdrage.bewerkt` | idem (nieuwe tekst, `laatstBewerktOp`) |
| `bijdrage.teruggetrokken` | `gesprekId`, `bijdrageId` |
| `lezing.geregistreerd` | `gesprekId`, `bijdrageId`, `lezerId`, `gelezenOp` |
| `deelname.begonnen` / `deelname.beeindigd` | de deelname |
| `gesprek.aangemaakt` / `gesprek.beeindigd` | het gesprek |
| `opnieuw-laden` | geen; de client haalt de stand via REST op |
| `: ping` (commentaarregel) | elke 25 seconden, houdt de verbinding open |

De client werkt zijn lijst bij uit de gebeurtenis en hoeft niets opnieuw op te
halen. Dat vraagt wel **paginering** op `GET …/bijdragen` (`?voor=<id>&limit=50`):
het venster laadt de laatste 50 en haalt oudere op bij omhoog scrollen.

### 6.3 Herstel na een verbroken verbinding

- Elke wijziging schrijft, **in dezelfde transactie**, een rij in een tabel
  `gebeurtenissen` (oplopend id, gesprek, soort, gegevens). Het `id:` van het
  SSE-bericht is dat id. De handlers krijgen daarvoor transacties (die ontbreken
  nu, ook bij bewerken).
- Bij herverbinden stuurt de client `Last-Event-ID`; de server speelt eerst alles
  met een hoger id af dat de deelnemer mag zien, en gaat dan live verder.
- De tabel bewaart 7 dagen. Is het gevraagde id ouder, dan stuurt de server
  `opnieuw-laden`.
- **Volgorde.** Een oplopend id volgt de volgorde van *toewijzen*, niet van
  *committen*; een trage transactie kan dan na herstel overgeslagen worden.
  Daarom neemt het schrijven van een gebeurtenis één advisory lock binnen de
  transactie, zodat ids in commit-volgorde komen. Op deze schaal (hooguit
  tientallen schrijfacties per seconde) kost dat niets merkbaars. De client
  ontdubbelt op id.

### 6.4 Het token en `EventSource`

`EventSource` kan geen `Authorization`-header meesturen. De opties:

| Optie | Oordeel |
|---|---|
| Token in de query (`?access_token=`) | belandt in toegangslogs en geschiedenis; afgewezen |
| Cookie op het domein van Gesprekken | cookie van een derde partij; browsers blokkeren dat; afgewezen |
| Eenmalig kaartje (`POST` met bearer → kaartje van 30 s in de query) | werkt met `EventSource`, maar het automatische herverbinden gebruikt het verbruikte kaartje; je bouwt het herverbinden dan toch zelf |
| **`fetch` met een leesbare stroom** | header kan mee; werkt in alle huidige browsers; herverbinden en `Last-Event-ID` zelf doen (enkele tientallen regels) |

**Voorstel: `fetch`-stroom.** Apparaten en apps sturen de header toch al mee, dus
er is één manier. De server sluit de stroom op het `exp` van het bewijs; de
client haalt een nieuw bewijs en verbindt opnieuw met `Last-Event-ID`. Dat
gebeurt dus elke 10 minuten en oefent het herstelpad voortdurend. Een stroom op
een apparaattoken blijft open tot hij breekt of het token wordt ingetrokken.

### 6.5 Achter een reverse proxy

- Antwoordheaders: `Content-Type: text/event-stream`, `Cache-Control: no-store`
  (staat al op alles), `X-Accel-Buffering: no`.
- **Caddy** spoelt een antwoord met `text/event-stream` direct door; geen
  aparte instelling nodig. Compressie niet over deze route. Bij een herlaad van
  de configuratie breken stromen; de client verbindt opnieuw.
- **Een ingress met nginx** (Kubernetes): buffering uit voor deze route en een
  leestijd die langer is dan de ping (bijvoorbeeld 120 s tegenover 25 s).
- **Go:** per stroom na elk bericht `Flush()`; het einde volgt uit
  `Request.Context().Done()`. De server heeft nu geen schrijftijdslimiet; komt
  die er, dan krijgt deze route een uitzondering (`http.ResponseController`).
  Bij afsluiten eerst de stromen netjes sluiten.
- HTTP/2 tussen browser en proxy, zodat de stroom geen van de zes
  HTTP/1.1-verbindingen per oorsprong bezet houdt.

### 6.6 Schaal

- Eén proces: een verdeler in het geheugen (per gesprek de abonnees, per abonnee
  een begrensde wachtrij). Een abonnee die niet bijhoudt wordt afgesloten en
  herstelt via `Last-Event-ID`. Een open stroom kost een goroutine en enkele
  kilobytes; duizenden stromen op één proces is geen probleem.
- Meerdere processen: na de commit een Postgres-`NOTIFY` met het id van de
  gebeurtenis; elk proces luistert (`LISTEN`), leest de rij en verdeelt hem. Geen
  extra infrastructuur (geen Redis of berichtenbus) tot de metingen erom vragen.
- Grenzen: hooguit 5 gelijktijdige stromen per deelnemer of apparaat; een
  toegangscontrole per gebeurtenis (lidmaatschap van het gesprek kort gecachet).

## 7. De Imprint-plugin

### 7.1 Rechtstreeks of via Imprint?

| | Browser praat rechtstreeks met Gesprekken | Imprint als tussenlaag |
|---|---|---|
| Stroom | rechtstreeks, buiten het Next-proces om | elke open stroom is een open verbinding in het Node-proces van de site; server actions kunnen niet stromen |
| Kanalen | zelfde pad als telefoon, spraak en apparaat | de andere kanalen gaan toch rechtstreeks: twee paden om te beveiligen en te testen |
| API-oppervlak | één (de e-dienst) | elk endpoint nog eens in Imprint |
| CORS en CSP | nodig: oorsprong toestaan in Gesprekken, `connect-src` als de site een CSP krijgt | niet nodig |
| Token in de browser | ja, 10 minuten, in het geheugen | nee |
| Storing van de site | lopende chat werkt door tot het bewijs verloopt | chat direct weg |

**Voorstel: rechtstreeks.** Het token in de browser is geen wezenlijk extra
risico: script dat op de site binnenkomt kan bij een tussenlaag net zo goed met
de sessie-cookie namens het lid handelen. Imprint doet serverside alleen: het
bewijs uitgeven, de JWKS tonen, en beheer met een beheerbewijs (een groepsgesprek
aanmaken, een deelnemer afsluiten).

### 7.2 Wat de plugin levert

`@imprint/plugin-gesprekken`, aan te zetten met
`gesprekkenPlugin({ url, audience, uitgever })` in `imprint.config.ts`.

| Onderdeel | Haak | Inhoud |
|---|---|---|
| Widget `gesprek` | `widgets` (schema) + viewer die de site componeert | één gesprek in een pagina: een vast gesprek (id) of "het gesprek van deze groep" |
| Widget `gesprekken` | idem | lijst met eigen gesprekken en ongelezen-tellers, opent het venster |
| `/gesprekken` | `publicRoute` (onder `/members`: er is een sessie nodig) | lijst + venster, volledige pagina; dit is ook het telefoonkanaal (responsief) |
| `/gesprekken/koppel` | `publicRoute` | apparaat goedkeuren (§5) |
| `/gesprekken/apparaten` | `publicRoute` | "Mijn apparaten": bekijken en intrekken |
| `/admin/gesprekken` | `screen` + `menu` | status (e-dienst bereikbaar, uitgever bekend, sleutel-id's), groepsgesprekken aanzetten per groep |
| Actions | `actions` | `bewijs` (voor het lid), `groepsgesprek` (beheer), `apparaatGemeld` (melding zetten) |

- De viewers zijn serverside en bijna leeg: ze renderen één **client-eiland**
  dat het bewijs ophaalt en met Gesprekken praat. Publieke pagina's blijven dus
  prerendered; wie niet ingelogd is ziet een verwijzing naar inloggen, geen
  inhoud.
- De widget "gesprek van deze groep" leest de groep uit de `WidgetContext`,
  zoals de andere groepswidgets; `plugin-groups` hoeft niets van chat te weten.
- Eerste versie van het venster: lezen, schrijven, antwoorden op een bijdrage,
  eigen bijdrage bewerken en terugtrekken, "bewerkt" met versies,
  leesbevestigingen, ongelezen. Bijlagen en emoji-kiezer volgen.
- Een nieuw package met markup: `@source`-regel in `globals.css` van elke site
  die het aanzet, en een `COPY`-regel in de Dockerfile.

### 7.3 Markdown

`AnnotationText` (`plugin-annotations/src/text.tsx`) doet precies wat een
bijdrage nodig heeft: `react-markdown` zonder rauwe HTML, een korte lijst
toegestane elementen, links met `rel="ugc nofollow"`, een Enter blijft een
regeleinde. Een plugin hoort niet van een andere plugin af te hangen, dus het
component verhuist naar `@imprint/runtime-admin` (naast `markdown.tsx`,
bijvoorbeeld als `MemberText`) en `plugin-annotations` gebruikt het daarvandaan.
Zie K7 voor het verschil met de WhatsApp-notatie van de huidige voorkant.

Daarnaast één functie `spreektekst(markdown)`: de tekst zonder opmaaktekens,
links als "link naar …". Die levert de toegankelijke naam van een bijdrage en is
dezelfde tekst die het spraakkanaal voorleest.

### 7.4 Toegankelijkheid

De eisen aan het venster, ook de basis voor het spraakkanaal:

- De berichtenlijst is een `role="log"` (impliciet `aria-live="polite"`): een
  schermlezer leest nieuwe bijdragen van anderen voor zonder de focus te
  verplaatsen. Eigen bijdragen, leesbevestigingen en bewerkingen worden niet
  aangekondigd.
- Elke bijdrage is een `article` met een naam uit één stuk: "Anna, 14:32:
  tekst", daarna status in woorden ("gelezen door 3 van 4"), niet alleen
  vinkjes of kleur. Tijd in `<time datetime>`.
- Alles met het toetsenbord: handelingen per bijdrage zijn echte knoppen die bij
  focus zichtbaar worden (de huidige voorkant toont ze alleen bij hover, met een
  emoji als inhoud). Enter verstuurt, Shift+Enter is een nieuwe regel, en er is
  een zichtbare knop Verstuur. Na versturen blijft de focus in het invoerveld.
- Met pijltjes door de bijdragen lopen (één tabstop voor de lijst), zodat Tab
  niet door honderd berichten hoeft.
- "Nieuwe bijdragen" is een knop met het aantal in de naam; fouten in
  `role="alert"`; verbindingsstatus ("verbinding verbroken, opnieuw aan het
  verbinden") in een eigen, rustige live-regio.
- De koppelpagina toont de code ook als tekst en werkt zonder camera.
- Kleuren uit de design-tokens; `prefers-reduced-motion` gerespecteerd.

## 8. Spraak en een eigen apparaat (hoofdlijnen)

Spraak is **een client**, geen functie van Gesprekken: spraakherkenning en
voorlezen zitten in het apparaat, in een app, of in een aparte spraakpoort die
zich met de apparaatkoppeling aanmeldt. Wat de API daarvoor moet bieden:

| Behoefte | In de API |
|---|---|
| Aanmelden zonder toetsenbord | apparaatkoppeling met voorgelezen code (§5) |
| "Wat is er nieuw?" | `GET /v1/gesprekken?ongelezen=true` met tellers; `GET …/bijdragen?na=<id>` |
| Volgen zonder stroom | `GET /v1/gebeurtenissen?na=<id>&wacht=25` als gewoon JSON-antwoord (long-polling op dezelfde tabel) |
| Voorleesbare tekst | veld `spreektekst` bij een bijdrage, of `Accept: text/plain`; zelfde regels als §7.3 |
| Bijgelezen zijn in één keer | `PUT /v1/gesprekken/{id}/leesstand {totEnMet}` in plaats van een lezing per bijdrage |
| Veilig opnieuw versturen | `Idempotency-Key` op `POST …/bijdragen`: een haperend netwerk of een herhaalde spraakopdracht geeft geen dubbel bericht |
| Ingesproken bericht | geluid als bijlage (`audio/ogg`, `audio/mpeg` toevoegen aan de toegestane typen), met de herkende tekst als tekst van de bijdrage |
| Melding als de app dicht is | buiten deze opzet: Web Push of een pushdienst, later, als aparte afnemer van de gebeurtenissen |

De telefoon heeft geen eigen ontwerp nodig: `/gesprekken` responsief is het
telefoonkanaal; een app wordt later een client met de apparaatkoppeling.

## 9. Veiligheid en privacy

**Wat Gesprekken van een lid bewaart:** de referentie (uitgever + id), de
weergavenaam, het deelnemertype, deelnames, bijdragen met versies, lezingen
(leestijdstippen zijn gedragsgegevens), namen en gebruikstijden van apparaten.
Geen e-mailadres, geen wachtwoord, geen rol, geen andere groepslidmaatschappen
dan die van gesprekken waar het lid in zit.

**Wat Imprint bewaart:** niets van de chat. Alleen de instelling welke groepen
een groepsgesprek hebben, en de melding "apparaat gekoppeld".

**Verwijderen.** Terugtrekken markeert een bijdrage alleen; tekst en versies
blijven. Dat past bij de overheidscontext waar Gesprekken vandaan komt, maar een
community-site moet een vertrekkend lid kunnen vergeten. Voorstel (K6): bij het
afsluiten van een deelnemer wordt de naam "Voormalig deelnemer", de referentie
gewist en vervallen de apparaten; of ook de teksten weggaan is een instelling per
uitgever.

**Misbruik van de QR-stroom.** Het bekende risico is *device code phishing*: een
aanvaller start zelf een koppeling en stuurt het slachtoffer de link; keurt die
goed, dan heeft de aanvaller toegang.

| Maatregel | Tegen |
|---|---|
| Altijd een bevestigingsscherm met de naam van het apparaat, de code en de zin "Koppel alleen een apparaat dat je nu voor je hebt" | goedkeuren zonder te begrijpen wat |
| Code 10 minuten geldig en eenmalig | een oude link |
| Begrenzing van pogingen op `user_code` per deelnemer en per adres; `slow_down` op de poll | raden van codes |
| Melding aan het lid bij elke koppeling; lijst met intrekken | onopgemerkt blijven |
| Een apparaat kan geen apparaten goedkeuren en geen beheer doen; hooguit 10 apparaten per deelnemer | doorgroeien vanuit één gestolen token |
| Vervaltermijn op het apparaattoken | vergeten apparaten |

**Verder:**

- Controle van het bewijs: vaste lijst algoritmen, `iss` uit de lijst, sleutel
  alleen van het geconfigureerde adres, `aud`, `exp` met 30 seconden speling,
  maximale levensduur.
- Geen tokens in logs: `Authorization` en de query uit toegangslogs filteren
  (de Caddy-configuratie van de sites doet dat al).
- Begrenzing per deelnemer op schrijven en uploaden; een maximale lengte voor
  een bijdrage.
- Foutantwoorden zonder databasefout in `detail`.
- Markdown wordt nergens als HTML weergegeven; de huidige voorkant doet dat nu
  met eigen escaping en reguliere expressies, wat kwetsbaarder is dan een
  parser met een lijst toegestane elementen.
- JWKS ophalen alleen over HTTPS, met een tijdslimiet.

## 10. Stappenplan

Grootte: **S** = tot een dag, **M** = enkele dagen, **L** = een week of meer.
G1–G4 en I1–I3 samen geven een werkend venster met polling; daarna live (G5,
I4) en de apparaten (G6, I6).

### Gesprekken (eigen repo)

| # | Stap | Grootte |
|---|---|---|
| G1 | Opruimen vóór de beveiliging: bijdrage-hoort-bij-gesprek in alle geneste routes, transacties, geen databasefouten in antwoorden, unieke index op `referentie` | S |
| G2 | Vertrouwde uitgevers (configuratie), JWKS ophalen en cachen, middleware die het bewijs controleert en de deelnemer zoekt of aanmaakt; `AUTH_MODE` | M |
| G3 | Autorisatie volgens §4: identiteit en tijd uit token en server, lijst gefilterd, rol `beheerder` op deelname, `scope: beheer`, `context` en `groepen`; CORS per uitgever; OpenAPI bijgewerkt | M |
| G4 | Ontwikkel-uitgever en de bestaande voorkant erop aangepast (bewijs in plaats van id's in de body) | S |
| G5a | Tabel `gebeurtenissen` in de transacties; paginering op bijdragen | M |
| G5b | `GET /v1/gebeurtenissen` (SSE): verdeler, ping, `Last-Event-ID`, `opnieuw-laden`, sluiten op `exp`; opruimtaak van 7 dagen | M |
| G5c | De eigen voorkant van polling naar de stroom | S |
| G5d | `LISTEN/NOTIFY` voor meer dan één proces | S, pas als nodig |
| G6 | Apparaatkoppeling: aanvragen, goedkeuren, `/v1/token`, apparaattokens, `/v1/apparaten`, begrenzingen | M |
| G7 | Documenten achter toegang: uploader vastleggen, download via kort geldig adres | S |
| G8 | Voor spraak: `leesstand`, `Idempotency-Key`, `spreektekst`, long-polling, geluid als bijlage | M |
| G9 | Deelnemer afsluiten en vergeten (K6) | S |

### Imprint (deze repo)

| # | Stap | Grootte |
|---|---|---|
| I1 | Engine-haak: sleutels in `imprint.secrets`, `issueServiceToken`, JWKS-handler in `runtime-admin` + het routebestand per site; documentatie van de sleutelwissel | M |
| I2 | `AnnotationText` naar `runtime-admin` (`MemberText`), `plugin-annotations` erop over; `spreektekst` | S |
| I3 | `plugin-gesprekken`: configuratie, action `bewijs`, API-client, het venster (lijst, gesprek, schrijven, antwoorden, bewerken, terugtrekken, lezingen) met polling, widgets `gesprek` en `gesprekken`, `/gesprekken` | L |
| I4 | Live: `fetch`-stroom met herverbinden en ontdubbelen; verbindingsstatus | S |
| I5 | Toegankelijkheid volgens §7.4, getest met toetsenbord en een schermlezer; browsertest | M |
| I6 | `/gesprekken/koppel`, "Mijn apparaten", melding bij koppeling | S |
| I7 | Groepsgesprekken: aanzetten per groep in `/admin/gesprekken`, claim `groepen`, widget "gesprek van deze groep" | M |
| I8 | Bijlagen in het venster | M |
| I9 | Eerste site zet de plugin aan; handleiding, architecture.md, CHANGELOG, backlog | S |

## 11. Open keuzes voor Mark

| # | Keuze | Voorstel |
|---|---|---|
| K1 | Bewijs: JWT + JWKS, volledige OIDC, of introspectie | **JWT + JWKS**, 10 minuten geldig; OIDC kan er later op (§3.1) |
| K2 | Browser rechtstreeks naar Gesprekken, of via Imprint | **Rechtstreeks**; Imprint geeft alleen het bewijs uit en doet beheer (§7.1) |
| K3 | Groepsgesprekken: toegang via de claim `groepen`, of deelnames synchroniseren vanuit Imprint | **Claim.** Geen synchronisatie, geen haak op ledenmutaties, toegang vervalt vanzelf. Prijs: Gesprekken ziet de slugs van groepen met een gesprek |
| K4 | Wie mag een gesprek beginnen | **Elk lid**, met de leden die hij uitnodigt; groepsgesprekken alleen via beheer. Alternatief: alleen groepsgesprekken in de eerste versie (kleiner, geen ledenkiezer nodig) |
| K5 | Apparaattoken: één opaak token met opzoeking, of kort toegangstoken + refresh-token | **Eén opaak token**, 90 dagen zonder gebruik, hooguit een jaar; eenvoudig voor een apparaat en direct in te trekken |
| K6 | Vertrekkend lid: alleen ontkoppelen, of ook teksten wissen | **Ontkoppelen en naam vervangen** als standaard; teksten wissen als instelling per uitgever |
| K7 | Opmaak van bijdragen: CommonMark (zoals de API zegt) of de WhatsApp-notatie van de huidige voorkant | **CommonMark + GFM** als norm; de eigen voorkant gaat mee (`**vet**`), de werkbalk zet de tekens. Bestaande bijdragen in de labomgeving zijn testgegevens |
| K8 | De breuk in de API: `/v2`, of `/v1` aanpassen | **`/v1` aanpassen** (API-versie 2.0.0 in de header): er zijn nog geen afnemers buiten de eigen voorkant |
| K9 | Eén Gesprekken-installatie voor alle sites, of één per site | **Eén installatie, meerdere uitgevers**; daar is de uitgeverslijst voor. Een site met eigen eisen aan bewaren kan later een eigen installatie krijgen zonder dat de plugin verandert |
| K10 | Welke site eerst | De community-site met groepen: daar is een groepsgesprek meteen nuttig en zijn er testleden |

## 12. Bewust niet

- Geen kopie van gesprekken in Imprint, ook geen cache: zoeken in chat en
  meldingen over chat zijn functies van Gesprekken of van een latere afnemer van
  de gebeurtenissen.
- Geen websockets, geen berichtenbus, geen Redis in deze opzet.
- Geen spraakherkenning of voorlezen in Gesprekken zelf.
- Geen samenvoegen van dezelfde persoon over sites heen.
- Geen end-to-end-versleuteling: de e-dienst leest de teksten (versies, zoeken,
  voorlezen); dat is een andere e-dienst.
