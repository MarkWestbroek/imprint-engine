# Ontwerp: de beeldbibliotheek

> Stand: 28 september 2026. Besluiten van Mark staan gemarkeerd met **▶**;
> alle punten uit §11 zijn inmiddels besloten.
> Aanleiding: plank-widgets-en-plugins.md §5 (de bibliotheek is kern, geen
> plugin) en backlog S8. Volgende toepassing: een portfolio-site voor
> fotografen op Imprint.

## 1. Wat er is

`AssetStore` (content-core) bewaart bytes en geeft een content-addressed URL
terug (hash in de naam); de file-backend serveert via `/api/assets/…`;
`assets:gc` ruimt op en respecteert tijdreizen. Content verwijst per URL-string.
Geen metadata, geen upload-UI, geen picker.

## 2. Het asset als content

Nieuw kern-contenttype `asset`, één record per upload:

| Groep | Velden |
|---|---|
| techniek (bij upload) | `url`, `hash`, `mime`, `size`, `width`, `height`, `variants[]` |
| beschrijving | `title`, `alt`, `caption` |
| herkomst | `credit`, `licence`, `source` (bv. voorgevuld uit EXIF Artist/Copyright) |
| ordening | `folder`, `tags[]` |
| beeld | `focus` {x, y} (brandpunt voor bijsnijden) |
| foto (uit EXIF) | `taken`, `camera`, `lens`, `exposure` (f, sluitertijd, ISO, brandpunt), `gps` (alleen als bewaard, §5) |
| toegang | `access`: public \| restricted (§6) |

Als content heeft een asset historie, tijdreizen en relatieregels. Een betere
alt-tekst is gewoon een nieuwe versie.

## 3. Verwijzen: asset, met URL als uitweg

▶ **Besluit**: content verwijst naar een **asset** (`{ asset: "<slug>" }`, een
zachte slug-verwijzing zoals andere relaties); een veld accepteert daarnaast
een **losse URL** (extern beeld, of bestaande content van vóór de bibliotheek).

Gevolgen:
- alt, credit en varianten komen altijd uit de bibliotheek;
- "gebruikt in" is een omgekeerde relatie-query, geen stringzoektocht;
- een RelationRule bewaakt verwijderen (waarschuwen of weigeren zolang er
  naar verwezen wordt);
- migratie gaat geleidelijk: bestaande URL's blijven werken; een script kan
  URL's die naar `/api/assets/…` wijzen omzetten naar asset-verwijzingen.

Technisch (zo gebouwd in stap 3): de verwijzing is een **string**
`asset:<slug>` in hetzelfde veld dat een URL kan bevatten — geen object. Zo
blijven alle bestaande velden en opgeslagen content geldig zonder migratie,
en kan elk veld beide. `assetSrc(kinds)` in content-core markeert het veld
(de soorten die het accepteert gaan als `x-imprint.asset` mee in de JSON
Schema), zodat `SchemaForm` er de kiezer van maakt; viewers zetten de waarde
om met `resolveMedia()`. In V3 heet dit al `AssetUrl` met widget `media`.

## 4. Ordening: mappen grof, tags fijn

▶ **Besluit**: **mappen** voor de grove indeling (bv. *schetsen*, *externe
afbeeldingen*, *medewerkers*) — één map per asset, zodat niet alles door
elkaar staat. **Tags** voor de fijnafstemming, omdat één beeld vaak meerdere
doelen dient — meerdere tags per asset.

▶ **Tags komen uit een kleine tag-bibliotheek met structuur**: niet één lange
lijst, maar **taglijsten** (vocabulaires), bv.

| Taglijst | Tags |
|---|---|
| Onderwerp | portret, straat, landschap, product |
| Project | musicbrain, volksgebouw, imprint |
| Gebruik | hero, social, druk |

Voorstel:
- Contenttype `taglist` (naam, omschrijving, tags[] met label + slug, volgorde);
  een asset-tag is `lijst/tag` (`onderwerp/portret`).
- Per taglijst in te stellen of redacteuren vrij nieuwe tags mogen toevoegen
  (open) of alleen kiezen (gesloten).
- **Generiek maken**: taglijsten zijn niet specifiek voor beelden. Pagina's,
  posts en straks events kunnen dezelfde lijsten gebruiken (Drupal noemt dit
  *vocabularies*). Daarom komen ze in de kern, en de bibliotheek is de eerste
  gebruiker.
- ▶ De **inhoud** van de taglijsten is per site anders; het mechanisme is kern.
- ▶ **Mappen werken als een bestandssysteem**: een beeld leeft op precies één
  plek. Verplaatsen = de map wijzigen; pagina's merken daar niets van, want ze
  verwijzen naar het asset, niet naar het pad. Wie een beeld op twee plekken
  "wil hebben", gebruikt tags.
- Technisch: een eenvoudige boom (`folder`-pad als string, `schetsen/2026`),
  beheerd in het bibliotheekscherm; geen apart contenttype nodig tenzij mappen
  eigen rechten krijgen.

## 5. Varianten

Een **variant** is een verkleinde kopie van het origineel voor het web (bv.
400, 800, 1600 en 2400 px breed, als WebP/AVIF). De viewer zet ze in een
`srcset`; de browser kiest de kleinste die scherp genoeg is voor het scherm.
Het **origineel blijft altijd onaangeroerd bewaard**.

▶ **Besluit: varianten maken bij upload** (`sharp`, vaste set breedtes). Dat is
voorspelbaar: na de upload bestaat alles wat een pagina nodig heeft, er is
niets dat voor het eerst bij een bezoeker moet worden berekend, en de
varianten gaan gewoon mee in de backup. Het alternatief ("op aanvraag": pas
maken als een pagina voor het eerst om 800 px vraagt, dan bewaren) bespaart
alleen opslag voor maten die nooit gebruikt worden — niet de moeite waard.

▶ **Opslag mag niet verdubbelen** (grote portfolio's). Dat blijft ruim binnen
de perken: een foto van 24 MP is als JPEG 10–25 MB; vier WebP-varianten tot
2400 px zijn samen typisch 1–2 MB, dus 5–10 % extra. Regels:
- nooit een variant groter dan het origineel;
- geen variant in het formaat van het origineel (dat ís het origineel);
- RAW-bestanden niet in de bibliotheek, alleen de ontwikkelde JPEG/TIFF;
- bij een wijziging van de variantenset: opnieuw genereren als achtergrondtaak,
  oude varianten via `assets:gc`.

## 6. EXIF

EXIF kost nauwelijks ruimte (enkele tot tientallen kB per foto). Het gaat om
**privacy**: telefoonfoto's bevatten de **GPS-locatie** (bv. van je huis). De
cameragegevens zijn voor fotografen juist waardevol en op een portfolio zelfs
iets om te tonen.

▶ **Besluit** (zoals hieronder):
- Het **origineel** houdt altijd zijn EXIF (het is jouw bestand).
- De **webvarianten** krijgen een EXIF-beleid met drie standen:
  *alles bewaren* · *alleen locatie weghalen* · *alles weghalen*.
- Het beleid is een **persoonlijke instelling** (default per gebruiker, bv.
  fotograaf: *alles bewaren*), met een default per site (*alleen locatie
  weghalen*) en per upload te overschrijven.
- EXIF wordt bij upload **uitgelezen** naar de assetvelden (camera, lens,
  belichting, datum, credit). Een portfolio-widget kan die onder een foto
  tonen ("Leica Q2 · 28 mm · f/2.8 · 1/250 · ISO 100").
- ▶ **Ook de shootlocatie** kan bewust getoond worden, en de bibliotheek én
  een portfolio kunnen **filteren** op lens, camera, datum en locatie. Later:
  een plaatsnaam bij de coördinaten (reverse geocoding) en de `map`-widget
  met de plekken van een serie.

## 7. Toegang — per asset én per formaat

Nu is elk asset openbaar: wie de URL heeft, ziet het beeld.

▶ **Besluit: `access` komt er nu in.** En het is scherper dan één vlag per
asset. Aanleiding: een collega-fotograaf wil foto's **verkopen**; dan mogen de
grote formaten niet zomaar beschikbaar zijn, die gaan **achter een betaalmuur**.
Toegang geldt dus **per formaat**:

| Wat | Voorbeeld-default | Wie |
|---|---|---|
| kleine varianten (≤ `publicMaxWidth`, bv. 1600 px) | publiek, optioneel met watermerk | iedereen |
| grotere varianten | restricted | ingelogd / lid |
| **origineel** | **nooit publiek** | eigenaar, redactie, of wie hem **gekocht** heeft |

- Publieke varianten: gewone content-addressed URL's, cachebaar door Caddy.
- Alles daarboven: geserveerd via een route die langs de **AuthZEN-poort**
  gaat, of als **ondertekende, tijdelijke download-URL** (S3 presigned URL,
  bv. 24 uur geldig) — dat laatste past op MinIO en is precies hoe
  verkoopplatforms leveren.
- Een aankoop is voor de poort gewoon een permissie ("mag origineel van asset
  X"); de **verkoop zelf** (winkelmand, betaling, factuur) is een plugin
  (plank §3, e-commerce). De bibliotheek levert alleen: toegang per formaat,
  ondertekende downloads, watermerk op publieke varianten.
- Belangrijk: **een beeld op een beperkte pagina** krijgt niet vanzelf een
  beperkte asset — dat blijft een eigenschap van het asset zelf, zodat één
  beeld op een publieke én een beperkte pagina kan staan.

## 8. Opslag: file, of S3 (MinIO)

▶ **Besluit: voor nu MinIO, in een eigen bucket met een eigen sleutel** (op
de gedeelde instantie). Garage/SeaweedFS blijven de uitwijk als de
MinIO-distributie een probleem wordt.


De `AssetStore`-interface maakt dit een configwissel. Stand van zaken: lokaal
draait al een MinIO-container van het bitemporal-project (`bitemp-minio-v06`,
poort 9000/9001).

Voorstel:
- **Eén MinIO-instantie per machine delen mag**, maar elke site/app krijgt een
  **eigen bucket en een eigen sleutel** met een policy die alleen die bucket
  mag. Dan zijn ze in de praktijk gescheiden, zonder extra container.
- Een **aparte container** alleen als je de levenscycli wilt ontkoppelen (een
  upgrade of herstart van de bitemporal-MinIO raakt dan de sites niet).
- **Let op**: MinIO heeft in 2025 de community-editie ingeperkt (de beheer-
  console uitgekleed, en voor zover bekend geen nieuwe kant-en-klare images en
  binaries meer; alleen broncode). Controleer dat vóór we erop bouwen. S3-
  compatibele alternatieven zonder dat risico: **Garage** (AGPL, licht,
  gemaakt voor kleine installaties) en **SeaweedFS** (Apache-2). Omdat
  Imprint via de S3-API praat, is de keuze later te wisselen.
- Op één VPS is de **file-backend + restic-backup** (plank §4.4) ook een
  prima eindstation. S3 wordt pas echt nodig bij meerdere servers of als de
  beelden buiten de server moeten staan.

## 9. UI

- **Bibliotheekscherm** (Content → Media): mappenboom links, raster in het
  midden, filters op taglijsten, uploaden met drag-and-drop, detailpaneel
  rechts (metadata, EXIF, varianten, **gebruikt in**).
- **Picker** in `SchemaForm` voor elk `AssetRef`-veld: "kies uit bibliotheek"
  / "upload nieuw" / "externe URL".
- **In de rich-text-editor** (TipTap): dezelfde picker achter een
  afbeeldingknop.
- **Taglijsten** beheren: een eigen scherm onder Model & config.

## 10. Volgorde

Herzien 28 september 2026, na de vraag van de patch-editor (§12). Wat de
architectuur vastlegt, schuift naar voren, zodat een externe client er
later als dunne laag bovenop komt in plaats van als verbouwing.

1. ✅ `asset` + upload (sniffen, EXIF, varianten) + bibliotheekscherm met
   mappen + toegang per formaat.
2. **Taglijsten én een algemene upload-kern.**
   - Taglijsten (kern) + tags in de bibliotheek; filteren op
     lens/camera/locatie.
   - Tags en `group` al bij upload meegeven (§12.3).
   - De upload-logica losmaken van de admin-route: één functie
     `ingestFiles(ctx, subject, files, { folder, tags, group, exif })` die
     door de admin-route, straks de API en scripts gebruikt wordt (§12.1).
   - **Bestandssoorten als handlers**: `image`, `svg`, `document`, en
     nieuw `audio` (wav) en `data` (midi, json). Elke soort heeft een eigen
     herkenning (aan de bytes), metadata en eventuele varianten (§12.2).
   - Maximale grootte per soort, in te stellen in `imprint.config.ts`.
   - `serveAsset` met streams en HTTP Range-requests (spoelen in audio).
3. `AssetRef` + picker in `SchemaForm`; beeldwidgets erop, URL's blijven werken;
   migratie van `/api/assets/…`-URL's; "gebruikt in". Een `audio`-asset
   voedt ook de `audio`-widget.
4. **Externe clients** (§12.4): persoonlijke API-tokens met scopes, de route
   `/api/media` (upload + lijst) als dunne laag op `ingestFiles`, en een
   CORS-allowlist per site. Eerste gebruiker: de patch-editor van MusicBrain.
5. `srcset` in de viewers; focuspunt bij bijsnijden.
6. TipTap met afbeeldingknop.
7. MinIO-backend (eigen bucket) + ondertekende downloads; voor grote
   bestanden eventueel direct naar de bucket (presigned PUT) als extra
   uploadvorm naast multipart (§12.5).

## 10b. Stand

- **Stap 1 klaar** (28 september 2026): `asset`, upload, scherm met mappen,
  toegang per formaat. Afwijking: het persoonlijke EXIF-beleid wordt nu per
  browser onthouden (localStorage), nog niet per gebruiker in de database.
  Opslag nog op de file-backend; MinIO is stap 7.
- **Stap 2 klaar** (28 september 2026): taglijsten, filters, `ingestFiles`,
  soorten als handlers (audio, data), limiet per soort, groepen, Range.
  Toevoeging: de admin kan bij uploaden kiezen voor "as one group" (bv. RAW
  + JPEG); de groepsnaam is dan de eerste bestandsnaam + een tijdstempel.
  Taglijsten worden nu alleen vanuit de bibliotheek gebruikt; pagina's volgen.
- **Stap 7 klaar, lokaal** (28 september 2026): `S3AssetStore`, één bucket
  per site met een eigen gebruiker (policy alleen op die bucket, bewezen:
  AccessDenied op de bucket van de ander), `assets:to-s3`, lokaal alles
  verhuisd (413 + 14 bestanden). ▶ VPS: een eigen MinIO-container in de
  Imprint-compose (besluit Mark, 29 september); klaar om uit te voeren.
- **Stap 6 klaar** (28 september 2026): TipTap als teksteditor met een
  afbeeldingknop op de bibliotheekkiezer; markdown blijft de opslag
  (`asset:<slug>` in beeld- en linkadressen), getoond via de ref-route
  `/api/assets/_ref/<slug>` (302 naar de publieke versie).
- **Stap 5 klaar** (28 september 2026): `imgProps` (srcset/sizes/width/height)
  in de viewers en de galerij-islands; focuspunt klikken in de bibliotheek,
  als `object-position` waar bijgesneden wordt.
- **Stap 3 klaar** (28 september 2026): kiezer, verwijzing als string
  `asset:<slug>`, viewers, "Used in", `media:refs`. Nog zonder kiezer: beeld-
  velden binnen lijsten van objecten (logo's, personen, testimonials).
- **Stap 4 klaar** (28 september 2026), vóór stap 3 omdat de patch-editor
  erop wachtte: API-tokens (tabel `api_tokens`, SHA-256, scopes, vervaldatum,
  intrekken; beheer onder het account), `/api/media` met CORS-allowlist,
  alles-of-niets-upload. Contract zoals in §12.4.

## 11. Besluiten (28 september 2026)

- Varianten bij upload, zonder verdubbeling van de opslag (§5).
- EXIF-beleid met drie standen en een persoonlijke default; locatie mag
  bewust getoond worden; filteren op lens/camera/locatie (§6).
- `access` nu, per formaat; origineel nooit publiek; betaalmuur via de poort +
  ondertekende downloads, verkoop zelf als plugin (§7).
- MinIO in een eigen bucket (§8).

## 12. Externe clients en andere bestandssoorten (de patch-editor)

**Aanleiding** (28 september 2026): de patch-editor van MusicBrain
(editor.musicbrain.nl, een statische Vite-app zonder login) maakt per opname
een koppel van drie bestanden met dezelfde naam: `take-xxx.wav` (audio),
`take-xxx.mid` (MIDI) en `take-xxx.patch.json` (de patch, zodat de opname
opnieuw te laten klinken is). Versie 2 van de editor moet zo'n koppel met één
klik in de bibliotheek zetten, in een map en met tags.

▶ **Mark: eerst volgens plan door, maar de architectuur moet dit nu al
dragen**, zodat het straks een dunne laag is en geen verbouwing.

Wat er in stap 1 niet is: geen API voor een externe client (alleen
`POST /admin/upload` met de sessiecookie van de admin), geen CORS, geen lijst,
geen tags bij upload, alleen afbeeldingen/SVG/PDF, maximaal 50 MB (ongeveer
drie minuten wav 24-bit stereo), en geen koppels.

### 12.1 Eén upload-kern, meerdere ingangen

De verwerking hangt nu aan de admin-route (`uploadAssets`). In stap 2 wordt
dat één functie die niets van HTTP weet:

```
ingestFiles(ctx, subject, files[], { folder, tags[], group?, exif })
  → [{ slug, kind, url, ok, error? }]
```

Drie ingangen roepen dezelfde functie aan:

- de admin-route (`/admin/upload`, sessiecookie);
- de API (`/api/media`, token, stap 4);
- scripts en ingest (bv. een import van WordPress-media of Lightroom).

Autorisatie gaat via de `subject` en de PDP (`create` op `asset`), niet via
de manier van inloggen.

### 12.2 Bestandssoorten als handlers

`file.kind` wordt een uitbreidbare lijst van handlers, elk met:

| Soort | Herkenning (bytes) | Metadata | Varianten |
|---|---|---|---|
| `image` | sharp | breedte, hoogte, EXIF | WebP 400–2400 |
| `svg` | `<svg` | — | — (sandbox-CSP bij serveren) |
| `document` | `%PDF-` | — | — |
| `audio` (nieuw) | `RIFF….WAVE`, MP3 (later FLAC/OGG) | duur, samplerate, kanalen, bitdiepte | voorlopig geen (later een MP3/Opus-previewversie) |
| `video` | MP4 (`ftyp`, geen AVIF/HEIF; alleen H.264), WebM | duur, breedte, hoogte, codec, geluid ja/nee | geen, ook geen omzetting |
| `html` | `<!doctype html` of `<html` | — | — (sandbox-CSP bij serveren; alleen beheerders; controle bij upload) |
| `data` (nieuw) | MIDI `MThd`; SysEx (F0 … F7-berichten, databytes < 0x80); JSON die parst (met maximale grootte) | MIDI: sporen, ppq; SysEx: aantal berichten, fabrikant-ID; JSON: optioneel een `$schema`/`type` | — |

Het record krijgt per soort een optioneel metadatablok (`photo` bestaat al;
`audio` en `data` komen erbij). Een plugin kan later een soort toevoegen (bv.
3D-modellen, `.glb`), op dezelfde manier als plugins nu contenttypen
toevoegen. De **maximale grootte** wordt per soort instelbaar in
`imprint.config.ts` (bv. `media: { maxBytes: { audio: 500_000_000 } }`).

Serveren: audio en video hebben **HTTP Range-requests** nodig (spoelen in de
speler). `serveAsset` leest nu het hele bestand in één keer; dat gaat in stap
2 over op streams en `Range`, ook met het oog op MinIO.

### 12.3 Koppels: `group`

▶ **Besluit (Mark): een echt koppel**, geen gedeelde tag.

- Een optioneel veld **`group`** (een slug, bv. `take-2026-09-28-1412`) op
  het asset. Alle bestanden van één opname dragen dezelfde `group`.
- De bibliotheek toont een groep als één kaart met de losse bestanden erin;
  verwijderen en verplaatsen gelden voor de hele groep.
- Een widget kan een groep als geheel tonen (speler + MIDI-download +
  "open in editor" via de patch).
- Tags blijven voor terugvinden; `group` is voor samenhang.
- Heeft een groep later eigen metadata nodig (titel, beschrijving, datum van
  de sessie), dan komt er een contenttype `asset-group` met dezelfde slug;
  de assets hoeven dan niet te veranderen.

Het veld komt in stap 2 in het schema en bij upload, zodat stap 4 alleen nog
een API is.

### 12.4 De externe API (stap 4)

- **Authenticatie**: persoonlijke **API-tokens**, per gebruiker aan te maken
  in de admin, met een **scope** (bv. `media:upload`, `media:read`) en een
  vervaldatum; opgeslagen als hash (zoals wachtwoorden), intrekbaar. De
  client stuurt `Authorization: Bearer …`. De token levert een `subject`
  (de gebruiker) plus de scopes; de PDP beslist zoals altijd. Geen
  sessiecookie over domeinen heen: die is `SameSite=Lax` en host-only, en
  CORS met credentials zou de admin-sessie aanvalbaar maken vanaf een andere
  origin.
- **Contract** (door de editor bevestigd als passend):

  ```
  POST /api/media        multipart: file[], folder, tags[], group?, exif?
                         → { assets: [{ slug, kind, url, group? }] }
  GET  /api/media?folder=&tag=&group=
                         → { assets: [{ slug, kind, url, title, tags, group, … }] }
  ```

- ▶ **Besluit (Mark): toegang voor andere origins via een CORS-allowlist**
  per site in `imprint.config.ts` (bv. `https://editor.musicbrain.nl`), alleen
  op `/api/media`, zonder credentials (het token is de credential). Reden:
  het zit in de configuratie van de instantie, dus het gaat mee als je een
  site op een andere server of instantie zet; een Caddy-route zou per server
  opnieuw moeten.
- **Tokenbeheer** in de admin (Beheer → Users of een eigen scherm "API
  tokens"): aanmaken (token één keer tonen), scopes, vervaldatum, intrekken,
  laatst gebruikt.

- **De editorkant staat klaar** (MusicBrain commit `4693dc7`, 28 september):
  één `POST https://musicbrain.nl/api/media` per opname met `file[]` (wav,
  mid, patch.json), `folder` (standaard `opnames/sim`), `tags[]` (standaard
  `sim-opname`), `group` (de take-id) en `exif=none`; `Bearer`-token zonder
  credentials. De editor verwacht aparte statussen: **401/403** (token),
  **413** (te groot), en vangt netwerk- en CORS-fouten af. Eisen voor ons:
  - te grote bestanden geven **413**, niet 400 of 500;
  - de soort `data` moet JSON van **enkele MB** aankunnen (de patch is een
    projectsnapshot, honderden kB tot een paar MB): standaardlimiet voor
    `data` bv. 20 MB;
  - de browser stuurt `audio/wav`, `audio/midi` en `application/json` mee;
    wij herkennen aan de bytes, het meegestuurde type is alleen een hint.
- Na stap 4 meldt deze sessie het aan de editorsessie, die dan met een echt
  token test.
- **Lezen** (28 september): `/api/assets` heeft dezelfde CORS-allowlist
  (alleen GET), zodat de editor takes met `fetch()` inleest.
- ▶ **Privé-takes: uitgesteld** tot OpenFTV overal staat, mét policies. Idee
  van Mark: de editor krijgt echte logins; gebruiker of usergroup gaat mee
  met de take en is de sleutel bij opvragen. Tot dan zijn API-uploads publiek.

### 12.5 MinIO en grote bestanden (stap 7)

Voor de client verandert het contract niet: de site neemt de upload aan en
schrijft zelf naar MinIO. Pas als bestanden te groot worden om via de site te
lopen (lange opnames, RAW-series), komt er een tweede uploadvorm bij:
"vraag een upload-URL → PUT direct naar de bucket → bevestig". Die bouwen we
alleen als het nodig blijkt; de rest van de API blijft gelijk.

### 12.6 Wat dit nu al vastlegt (om later niet te hoeven verbouwen)

1. Upload-kern los van transport (§12.1) — stap 2.
2. Bestandssoorten als handlers, met metadata en maximale grootte per soort
   (§12.2) — stap 2.
3. `group` en `tags` in het schema en bij upload (§12.3) — stap 2.
4. Streaming en Range bij serveren (§12.2) — stap 2.
5. Autorisatie via `subject` + PDP, onafhankelijk van cookie of token
   (§12.1, §12.4) — stap 2 voorbereid, stap 4 af.
