# Backlog — Imprint

Open punten, bij elkaar geharkt uit de README, de requirements
([website-requirements.md](website-requirements.md), eisnummers `W*`/`S*`) en de
ideeën die onderweg in de bouwsessies langskwamen. Geen planning — een lijst om
uit te kiezen.

Maat: **S** ≈ een uurtje · **M** ≈ een dagdeel · **L** ≈ groter/meerdaags.

## Review 28 september 2026

De [architectuur- en productreview](review-2026-09-28.md) bevat onderbouwing,
verificatiegrenzen en voorgestelde prioriteiten, geen vastgestelde planning.
Nieuwe concrete vervolgpunten naast de bestaande SSRF-, sessie- en draftitems:

- [ ] **Geplande vervanging houdt huidige publicatie live** (R1): gereproduceerd
      dat een toekomstige versie de huidige pagina onmiddellijk onzichtbaar
      maakt; tests voor vervanging, annuleren en verlopen toevoegen.
- [ ] **Gelijktijdige writes en redacteurconflicten** (R3): DB-invarianten,
      serialisatie per sleutel en optimistic locking; echte Postgres-proef.
- [ ] **Generieke tijd-/taalbewuste pluginreads en publicatiecache** (R5):
      ook wiki/planning; publicatiemoment testen met warme cache.
- [ ] **Gerichte detailqueries en foutisolatie** (R6): niet alle pagina's
      laden en valideren voor een enkele slug; schema-/widgetmigraties meenemen.
- [ ] **Toegankelijke tabs, lightbox en autoplay** (R8): focusbeheer,
      toetsenbordbediening en pauze; WCAG-controles naast rendergoldens.
- [ ] **Kwaliteitsgates herstellen/verbreden** (R9): achtergebleven
      Imprint-catalogustest bijwerken, Postgres-contracttests verplicht in CI,
      packages onder lint brengen.

### Aanvulling: eigen websites, portfolio en Go-backend

Zie de [bijgestelde review](review-2026-09-28.md#10-bijstelling-na-toelichting-van-mark)
en [ontwerpopdracht](design/opdracht-review-doorontwikkeling.md). Dit zijn
voorstellen voor vervolgwerk, geen reeds opgeleverde mogelijkheden.

- [ ] **Verzoeken in Imprint zelf** (29 dec 2026, **L**): besloten, en alleen
      op imprint-engine.nl (besluit Mark). Een contenttype `verzoek` met titel,
      afzender (site of spoor), soort, omvang, status (nieuw, gepland, gebouwd,
      afgewezen), tekst en de versie waarin het gebouwd is. Indienen via een
      formulier in de admin en via de schrijf-API met een token; een lijst met
      filter op status en afzender. Eerst de inhoudelijke punten. Nog te
      beslissen: verwijst een verzoek naar deze backlog, of komt de backlog
      op termijn uit de verzoeken?
- [ ] **Imprint-site als showcase** (1 dec 2026):
      - [x] ~~Galerij "Gemaakt met Imprint"~~ (`/gemaakt-met`, widget
            `showcase`). Uitrollen: `./deploy.sh seed imprint --only=page --lang=nl`
            en `SITES=imprint ./deploy.sh`.
      - [x] ~~Plugincatalogus~~ (`/plugins`, widget `plugins`): een kaart
            per plugin, met de sites die hem gebruiken. Uitrollen als de
            galerij (seed met `--new`, daarna `SITES=imprint ./deploy.sh`).
      - [x] ``Widgetcatalogus`` (`/widgets`, widget `widgets`): leest de
            standaardbibliotheek uit en tekent per widget het `example`.
            Vervolg: het voorbeeld ook in de studio tonen bij "widget
            toevoegen"; de musicbrain-fixtures (`test/render/fixtures.ts`)
            uit `example` laten lezen (één bron, raakt de goldens);
            voorbeelden voor de widgets die nu een bestand of het netwerk
            nodig hebben; uitleg en voorbeelden per taal.
      - [x] Demo-site (`demo.imprint-engine.nl`): gebouwd 7 dec 2026
            (`sites/demo`, buurttuin De Wilg; [design/editor-demo.md](design/editor-demo.md)).
            - [x] Live gezet 7 dec 2026 (DNS, `.env`, database, Caddy). Leegmaken
                  met de hand (Mark), geen cron.
            - [x] "Probeer"-links op imprint-engine.nl: menu, voorpagina,
                  /mogelijkheden, /widgets en vijf plugins op /plugins.
            - [ ] Als het nodig blijkt: limiet op opslaan en kanttekeningen
                  per sessie, `rel="nofollow ugc"` op links van bezoekers.
      - [ ] Mogelijkheden uitbreiden (meertaligheid, beeldbibliotheek,
            thema's, toegang, tijdreizen, API, bezoekcijfers).
      - [x] ``Het vertrouwenspunt`` (open source, zelf hosten, export met
            historie): op de nieuwe pagina `/over`, met wie erachter zit en
            het merk. `/praktijk` en `/merk` sturen door.
      - [ ] Exports naar gangbare formaten (CSV/Excel per contenttype,
            Word/Markdown per pagina, WordPress-WXR), naast de JSON-backup.
            Alleen inhoud; functies (plugins, widgets) gaan niet mee.
      - [ ] Architectuurdocumentatie als wiki op de site ("voor architecten
            en developers"), gemodelleerd in Omnium.
      - [ ] Een pagina per site in de galerij, en schermafbeeldingen
            verversen als een site verandert.
- [ ] **Open-source-/dependencybeleid toetsen**: benodigde functies,
      licenties, containerdistributie, self-hosting en volledige data-export;
      ook de bestaande Go-library en gekozen objectopslag meenemen.
      _Licentie van Imprint zelf: EUPL-1.2 sinds v0.16.0 (was MIT); de
      afhankelijkheden zijn permissief of MPL/LGPL en passen daarbij._
- [ ] **Go-backendcontract en adapterproef**: echte library inspecteren,
      generieke tijd-/taalbewuste reads, conflicten, historie-import,
      service-authenticatie, site-isolatie en cachegedrag aantonen.
- [ ] **Eerste WordPress-migratie voorbereiden**: site-/plugininventaris,
      herhaalbare dry-run-import, media, URL-mapping, vergelijking en rollback.
- [ ] **Portfolio naast Adobe beproeven**: voortbouwen op de besloten
      [beeldbibliotheek](design/beeldbibliotheek.md); gecureerde series,
      beeldkwaliteit, mobiel laden, privacy/toegang en beheer toetsen voordat
      het publieke domein verhuist. Geen aanname van WordPress-export bij Adobe.

---

## 1. Widgets

De catalogus nu: `text`, `table`, `image`, `gallery`, `carousel`, `album`,
`map`, `video`, `hero`, `accordion`, `divider`, `downloads`, `posts`,
`itinerary`, `board`, `boardspec`, `template`, `list`, `callout`, `embed`,
`treeview`, `api`, `releases`, `products`, `kanban`, `planning`.

### Planning-borden (nieuw in 0.11.0)
- [x] ~~**Planning als content**~~ — `planning` + `planning-item` contenttypen,
      admin-bord met drag&drop + edit-drawer, `planning`-widget (board- én
      generieke modus), `component.phase`-veld. Elke move = bitemporale versie.
- [ ] **Fasen-editor** voor de generieke widgetmodus — de `phases`-lijst is nu
      een JSON-box in de widget-config; verdient een rij-editor. _(S)_
- [ ] **Kaart-body echte rich text** — nu markdown-textarea; de WYSIWYG-editor
      (zie §7) zou hier ook passen, met een content-picker voor interne links
      (`[[type/slug]]`-autolink). _(chat-idee; M)_
- [ ] **Kaart-body-template configureerbaar** — bij het kiezen van een
      component vult een lege body nu vast met `Werken aan [naam](/…)`. Een
      per-bord of per-widget sjabloon met velden (`{{component}}`,
      `{{component.description}}`) zou dit vrij definieerbaar maken (à la de
      template-widget). _(chat-idee; M)_
- [ ] **Generieke modus verschuifbaar** — nu read-only; een gemachtigde
      gebruiker zou ook een component tussen fasen mogen slepen (zet
      `component.phase`). Meestal doet het project dit via de API. _(idee; M)_
- [ ] **Board as-of in de widget** — de widget leest `listItems` (huidig); de
      publieke weergave reist nog niet mee met time-travel (de historie zelf
      wél, via de item-versies). _(S)_

### Custom editors (het editor-seam bestaat, wordt nog nauwelijks benut)
- [ ] **Specs-editor** voor `product.specs` — nu een JSON-box, verdient hetzelfde
      grid als de table-widget. _(chat-idee; S)_
- [ ] **Downloads-editor** voor `release.downloads` (label/url/checksum). _(S)_
- [ ] **API-widget-editor** met een apart **zoekterm**-veld i.p.v. de query in de
      lange URL verstoppen — dit maakte de "Kraftwerk"-verwarring. _(chat-idee; S)_
- [ ] **Menu-items** in de `treeview`-widget: nu nog een JSON-box. _(S)_

### Nieuwe widgettypen

- [ ] **Partituur (`score`): controle op telefoon** (S): testen in Safari en op een
      echte iPhone, waar volledig scherm met partituur waarschijnlijk niet kan.- [x] ~~**`itinerary`**~~ — gedaan in 0.8.0.
- [x] ~~**`gallery` / media**~~ — gedaan in 0.8.0 (gallery-widget + lightbox;
      `product.media` wordt op de productpagina gerenderd). Voor W3 rest **video**.
- [x] ~~**foto-carrousel**~~ — gedaan in 0.8.0.
- [x] ~~**externe foto-repo / Lightroom-view**~~ — gedaan in 0.8.0; de
      Lightroom-provider loopt sinds 0.8.1 de echte share-API af en is
      geverifieerd met Marks "@2020 Street"-album (11 foto's).
- [x] ~~**interactieve kaart**~~ — gedaan in 0.8.0 (Leaflet/OSM).
- [x] ~~**agenda op de kaart, in vijf talen**~~ — gedaan 22-12-2026
      (`plugin-events`: widget `events-map`, kaart op `/events` en per
      evenement, tijdzone per evenement, teksten en/nl/fr/de/bg).
      - [ ] Frans, Duits, Bulgaars, Spaans (erbij sinds 23-12-2026) en Pools (24-12-2026) laten nalezen door een moedertaalspreker.
      - [ ] Titel en beschrijving van een evenement per taal.
      - [ ] De formulieren waarmee leden een evenement plannen zijn nog
            Nederlands; de zoekpagina en standaardwidgets kennen nog geen
            Frans, Duits en Bulgaars.
      - [ ] Kleur van de punten uit het thema van de site.
- [x] ~~**kanban-bord**~~ — gedaan in 0.8.0.
- [x] ~~**`downloads`**~~ — gedaan in 0.9.0 (W7).
- [x] ~~**`posts` / nieuws-feed**~~ — gedaan in 0.9.0 (W6-deel; RSS staat nog open).
- [x] ~~**`accordion` / FAQ**~~ — gedaan in 0.9.0.
- [x] ~~**`hero`**~~ — gedaan in 0.9.0.
- [x] ~~**`divider` / spacer**~~ — gedaan in 0.9.0.
- [x] ~~**`video`**~~ — gedaan in 0.9.0 (YouTube/Vimeo privacy-embed of bestand;
      rest van W3).
- [x] ~~**quote, code, mermaid, v3model, tabs, cards, buttons, logos, toc,
      breadcrumb, audio, pdf, file, timeline, mediatext, people, testimonial,
      pricing**~~ — gedaan in 0.11.0 (plank §2).
- [ ] **`search`** — zoeken in content; plugin met `SearchAdapter`, eerst
      Postgres FTS, dan Meilisearch (plank §4.2). _(L)_
- [ ] **Lijst-varianten** — de `list`-widget kan alleen links; Pleio doet ook
      *feed* en *slider* als weergavevorm. _(idee; M)_
- [ ] **Bronnen-laag** — `source` (URL, secret bij naam, TTL, mapping) +
      `readSource()` in de engine + viewwidgets (`table`/`cards`/`chart`/`stat`
      op een bron); `list` krijgt een bron-modus; `rss` als XML-bron. Plank §1.
      _(M/L)_
- [ ] **Host-allow-list voor serverside fetch** — `api`, `album`, `v3model`
      (url) en straks `source` halen door redacteuren ingevulde URL's op de
      server op: SSRF. Allow-list in `imprint.config.ts`, default alleen https
      naar publieke hosts. _(S; vóór de bronnen-laag)_
- [ ] **`chart`** (Chart.js, MIT) — mét de bronnen-laag. _(M)_
- [ ] **Snippets** (Wagtail): herbruikbare widget-instanties over pagina's
      heen, op één plek bewerkt. _(M)_
- [ ] **`example`-config per widget** (Gutenberg `block.json`) voor een preview
      in de catalogus-dialoog. _(S)_
- [x] ~~**V3-diagram bij de bron (Omnium)**~~ — de `v3model`-widget haalt de
      SVG bij Omnium (`OMNIUM_URL`; GET op naam+versie+asOf, POST met
      modelcode), saneert en plaatst hem inline. Opdracht:
      design/opdracht-omnium-render-api.md.
- [ ] **Omnium-diagram: rest** — ~~(a) keuzelijst diagram/domein in de
      studio~~ (gedaan: `V3ModelEditor`; bij "Van URL" nog vrij tekstveld); ~~(b) `OMNIUM_URL` in `deploy/vps`~~ (gedaan 6-10: build + runtime,
      standaard `https://app.omnium-ide.nl`, live sinds Omnium api 0.9.0); (c) daarna `v3-diagram.tsx`
      schrappen; (d) klikbare entiteiten via `linkPattern`. _(S)_

### Widget-contract
- [ ] **`help` als markdown** i.p.v. één regel, met een "meer info"-uitklap in de
      sidebar. _(chat-idee; S)_
- [ ] **Widget-versie pinnen** — het contract kent `version`, maar content kan er
      (nog) niet tegen pinnen. Pas nodig als er breaking widget-wijzigingen komen.
      _(chat-idee; M)_

---

## 2. Studio & admin

- [x] ~~**As-of-preview**~~ — gedaan in 0.10.0: "Time travel" op het
      admin-dashboard (draft mode + `asOf`-cookie; `currentRows` reist nu op
      beide tijdassen). Sinds 0.11.0 reizen ook de widgets met eigen
      store-reads (posts, list, releases, boardspec, itinerary, downloads,
      products) mee.
- [ ] **Preview-URL voor drafts** (S5: draft → preview-URL → publish). Nu wel
      draft-vlag + studio-concept, geen deelbare preview-link. _(S5; M)_
- [ ] **"Vertaal mijn wijzigingen" op de andere sites** — gebouwd in de kern
      (24-12-2026) en aangezet op vedatour; een andere meertalige site zet het
      aan met vier wrappers, `AdminActions.translations` en het routebestand
      `[type]/changes/[...slug]`. Ook nog open: voorstellen voor andere typen
      dan pagina's, en een overzicht van alle openstaande voorstellen.
- [ ] **Lettertypen lokaal op de andere sites** — tien sites halen hun
      lettertypen nog met `next/font/google` op tijdens de build; een
      mislukte download laat de build falen (gezien bij vedatour, 24-12-2026).
      vedatour levert ze nu zelf mee (`app/fonts.css`); de rest kan dezelfde
      weg volgen. Idem `<html lang>` per taal op paratmos, pi, omnium en
      imprint (nu een `lang` op een omhullend element).
- [ ] **Drafts in een tabel** i.p.v. procesgeheugen — een niet-opgeslagen
      studio-concept overleeft nu geen serverherstart. _(bekend; M)_
- [x] **Users-beheer in de admin** — `/admin/users` (admins: toevoegen, rol,
      wachtwoord resetten, verwijderen; iedereen: eigen wachtwoord wijzigen),
      plus `npm run user` als noodingang via SSH. _(README)_
- [ ] **Sessie intrekken bij reset/rol/verwijderen** — de sessiecookie is
      stateless (HMAC, 12u), dus een gereset of gedegradeerde gebruiker blijft
      tot 12u ingelogd in een browser die al openstond. Vraagt een
      `session_epoch`-kolom die `getSession()` meeneemt. _(M)_
- [ ] **Wachtwoord vergeten zonder SSH** — nu is `npm run user -- passwd`
      (CLI, bij de database) de enige weg terug; september 2026 weer nodig
      gehad. Wacht op de configureerbare mail (§6); dan liever meteen de
      magic-link uit de requirements (§C) dan een reset-token-flow, met een
      "wachtwoord vergeten"-link op het loginscherm. _(S10-afhankelijk; M)_
- [ ] **Rollen per content-item** (`ContentUser`: creator/owner/contributor) staan
      in het schema maar worden niet gehandhaafd; S3 vraagt ook een
      *product-editor*-rol. _(S3; M)_
- [x] ~~**Default views uitbreiden (product)**~~ — gedaan in 0.11.0: vier
      subject-widgets (subjectheader, spectable, components, releases in
      product-modus) delen de secties met de ingebouwde pagina
      (`product-sections.tsx`), en `_view/product` wordt meegeseed als
      1-op-1-reproductie — overrulen is nu veilig én bewerkbaar. Nog open:
      - [ ] zelfde behandeling voor **component** en **release** (hun
            fallbacks zijn rijker: gepinde versie/kanaalweging resp.
            component-lijst). _(M)_
- [ ] **Media-bibliotheek** — ontwerp in `docs/design/beeldbibliotheek.md`.
      Alles besloten (§11 daar): asset-verwijzing met URL-uitweg; mappen als
      bestandssysteem + taglijsten (kern); varianten bij upload; EXIF-beleid
      per gebruiker; toegang per formaat (origineel nooit publiek, betaalmuur);
      MinIO in eigen bucket. _(S8; L)_
      - [x] ~~Stap 1: `asset`-type, upload (sniffen, EXIF, varianten), scherm met
            mappen, toegang per formaat in de serveerroute~~ — gedaan.
      - [x] ~~Stap 2: taglijsten (kern) + tags uit lijsten; filteren op
            tag/soort/camera/lens/locatie; upload-kern `ingestFiles`; soorten
            als handlers (+ audio, data); limiet per soort; `tags`/`group`
            bij upload; streams + Range~~ — gedaan.
      - [ ] Taglijsten ook voor pagina's en andere contenttypen (het
            mechanisme is kern; de pickers ontbreken nog).
      - [x] ~~Tag hernoemen of verwijderen in een lijst~~ — gedaan
            (hernoemen met samenvoegen, verwijderen, lijst hernoemen/verwijderen).
      - [x] ~~Stap 3: verwijzing + kiezer in `SchemaForm` en editors;
            beeldwidgets erop; `media:refs`; "Used in"~~ — gedaan (als string
            `asset:<slug>`, zie ontwerp §3).
      - [ ] Kiezer ook voor beeldvelden in lijsten van objecten (logo's,
            personen, testimonials): nu een JSON-box, `asset:naam` plakken werkt.
      - [ ] `ogImage` van pagina's echt in de metadata gebruiken (het veld heeft
            nu een kiezer, maar de site leest het nog niet).
      - [ ] **Bestaande beelden in Media** (Mark, 29-09: "in Media zie ik geen
            bestanden, ze staan wel op alle pagina's"). Media toont alleen
            bibliotheekitems; de beelden op de pagina's komen van vóór de
            bibliotheek: (1) bord-renders/pinouts van de board-spec-ingest
            (`/api/assets/<component>/<versie>/…`, nu in MinIO, geen item) en
            (2) beelden uit `public/` van de site (in code/image). Opties, nog te
            kiezen door Mark:
            - importscript voor (1): een item per bestand in map
              `boards/<component>/<versie>`, met varianten, alt uit de
              board-spec en "gebruikt in"; het bestand blijft staan. Dan ook de
              ingest voortaan items laten aanmaken, anders loopt het uiteen;
            - (2) uploaden in de bibliotheek + verwijzingen naar `asset:naam`
              omzetten (`media:refs` uitbreiden) — deels hard in de code;
            - of zo laten: alleen nieuwe uploads in Media.
      - [x] ~~Stap 4: externe clients — API-tokens met scopes, `/api/media`
            (upload + lijst), CORS-allowlist in de config~~ — gedaan; de
            patch-editor kan testen.
      - [x] ~~CORS ook op `/api/assets` voor de toegestane origins~~ — gedaan
            (alleen lezen, zonder credentials; Range en Content-Range mogen mee).
      - [ ] **Privé-takes / eigenaarschap** — ▶ Mark: uitstellen tot OpenFTV
            overal staat, mét policies. Richting: de editor krijgt echte logins
            (niet alleen een API-token); bij opslaan gaan gebruiker of
            usergroup mee met de take, en dat is de sleutel voor de
            toegangscontrole bij opvragen. Nu: uploads via de API zijn
            publiek; `restricted` betekent "elke ingelogde lezer", en
            redacteuren/admins zien en wijzigen alles in de bibliotheek.
      - [ ] Rate limiting op `/api/media` (nu alleen token + scopes).
      - [x] ~~Take-widget + `PUT /api/media/<slug>`~~ — gedaan 29-09-2026.
      - [ ] Take-player: de vitest-tests staan alleen in de editor-repo; bij
            een nieuwe kopie de commit in de README bijwerken (nu `867f859`,
            byte-gelijk).
      - [ ] Take-player opnieuw kopiëren (upstream t/m `4bc4bbb`, 29-09): de hele
            map, inclusief het nieuwe `noteEdit.ts` (MidiRoll importeert het).
            Optioneel daarna: golfvorm achter de noten in de widget (`peaks`,
            min/max-paren, bv. 1600 kolommen, server- of client-side uit de wav).
      - [x] ~~Stap 5: `srcset` in de viewers; focuspunt bij bijsnijden~~ — gedaan.
      - [x] ~~Stap 6: TipTap met afbeeldingknop~~ — gedaan; opslag blijft markdown.
      - [ ] Tabellen in de visuele editor (TipTap-extensie + turndown-gfm);
            nu via de Markdown-tab.
      - [x] ~~Stap 7: MinIO-backend (eigen bucket per site)~~ — gedaan; lokaal
            verhuisd.
      - [x] ~~**VPS naar MinIO**~~ — gedaan 29-09-2026: eigen MinIO, beide sites
            op hun bucket, backup neemt het MinIO-volume mee.
      - [ ] Oude asset-volumes op de VPS opruimen (`imprint_musicbrain_assets`,
            `imprint_imprint_assets`) als de sites een tijd goed op MinIO draaien.
      - [ ] `npm run backup` en `npm run assets:gc` voor de bucket (nu alleen
            schijf, en gc alleen MariaDB).
      - [ ] Ondertekende, tijdelijke download-URL's (presigned) voor
            originelen — nodig voor de betaalmuur/verkoop.
      - [ ] EXIF-beleid als echte persoonlijke instelling (nu per browser).
      - [ ] Rookproef op de Imprint-site (Postgres) met Marks eigen login.
- [ ] **Foto-verkoop (plugin)** — winkel/betaling bovenop de bibliotheek:
      aankoop = permissie op het origineel, levering via ondertekende URL.
      Vraag van een collega-fotograaf. Betalen zelf komt uit de betaalplugin
      hieronder. _(L; na de bibliotheek en de betaalplugin)_
- [x] ~~**Locatie-aanmeldingen**~~ — gedaan (24-12): `plugin-locaties`, formulier met
      kaart en adreszoeker, overzicht met kaart onder /admin/locaties
      ([design](design/locatie-aanmeldingen.md)). Open: mail aan de organisatoren
      bij een nieuwe aanmelding, bevestiging aan de aanmelder en export.
      Status, prioriteit, notities, bewerken en sorteren zijn er sinds 24-12.
- [ ] **Agenda op het gedeelde adres** — `plugin-events` heeft nog een vrij
      veld `address`; overzetten op `PostalAddress` (content-core/address) met
      de landenlijst. Later eventueel de veldvolgorde per land uit de
      adresgegevens van Google (libaddressinput).
- [ ] **Betaalplugin met Mollie (`plugin-betalingen`)** — een site laat
      bezoekers online betalen, zonder account. Eerst tickets voor
      evenementen, later foto's. Gevraagd door Mark, 22-12-2026. _(L)_
      - **Waarom Mollie:** geen maandkosten, alles via één API. Klanten zitten
        in NL, BE, LU, DE en BG, allemaal euro: iDEAL/Wero, Bancontact,
        kaarten en PayPal. Tarieven op 22-12-2026: iDEAL/Wero NL € 0,32,
        Bancontact 1,40% + € 0,25, Europese consumentenkaart 1,80% + € 0,25.
        Stripe is het alternatief (iets goedkoper, wereldwijd). Mollie komt
        daarom achter een kleine interface: betaling maken, status opvragen,
        terugbetalen.
      - **Eigen account per site:** het geld gaat rechtstreeks naar wie
        verkoopt; Imprint houdt nooit geld van een ander vast. De sleutel
        staat in de env van de site (`MOLLIE_API_KEY`), nooit in content of
        git. Zonder sleutel is er geen betaalknop.
      - **Opslag:** eigen tabellen via `storage`, zoals `plugin-prikker`:
        bestelling, regels, betaling. Geen content, want het zijn
        persoonsgegevens met een bewaartermijn. Bedragen in hele centen; prijs
        en omschrijving worden bij het bestellen vastgelegd.
      - **Verloop:** bestellen → betaling bij Mollie → bezoeker betaalt daar →
        terug naar de bedankpagina → mail met bevestiging. De prijs komt altijd
        van de server. Alleen de status die de server zelf bij Mollie opvraagt
        telt; de terugkeer van de bezoeker bewijst niets.
      - **Webhook:** Mollie stuurt alleen een id. De route haalt daarmee de
        betaling op, vergelijkt bedrag en bestelling, en mag dezelfde melding
        vaker krijgen zonder dubbel te leveren of te mailen.
      - [x] Stap 1, basis (23-12-2026, `docs/design/betalingen.md`): pakket, tabellen, Mollie-koppeling, webhook,
            bestel- en bedankpagina, mail. Tests met een nagebootste Mollie;
            daarna een proef met een testsleutel.
      - [x] Stap 2, tickets (23-12-2026): ticketsoorten op een evenement (naam, prijs,
            aantal). Het maximum telt onbetaalde bestellingen kort mee, zodat
            er niet te veel wordt verkocht. Ticket met QR-code in de mail.
            `ticketLink` blijft voor verkoop elders, zoals Hipsy.
      - [ ] Stap 3, beheer: terugbetalen (ook deels), export voor de
            boekhouding, inchecken aan de deur. Het scherm met bestellingen
            is er (23-12-2026, `/admin/betalingen`).
      - [ ] Stap 4, foto-verkoop hierop aansluiten.
      - **Niet in de eerste versie:** abonnementen, winkelmand over meerdere
        evenementen, andere munten dan de euro, geld verdelen over meerdere
        verkopers.
      - [ ] Adres alleen voor kaarthouders: bij een bijeenkomst bij iemand thuis
            het adres in de mail en op de bestelpagina, en nergens anders (ook
            niet via de content-API). Nu alleen met de hand te mailen.
      - [ ] Franse, Duitse en Bulgaarse teksten laten nalezen.
      - **Uitzoeken vóór livegang:** btw-tarief en factuur per verkoper en
        land, bewaartermijn, verkoopvoorwaarden en annuleren, en welke
        rechtsvormen en landen Mollie als verkoper toelaat.
      - **Besloten (Mark, 22-12-2026):** de eerste site is een nieuwe, die nog
        gemaakt moet worden. Het liefst heeft die organisatie een eigen
        Mollie-account en ontvangt ze het geld zelf.
      - **Beslissen (Mark):** betaalt de verkoper of de bezoeker de
        transactiekosten?
- [ ] **Chrome-varianten** — de grove pagina-indeling (logo-positie,
      header/footer-variant) parameteriseren per site, als server-side laag
      naast de client-side thema-tokens (zie architecture.md §3c). _(M)_
- [~] **Editor-demo online** (`/editor`, eis A1) — de MusicBrain-editor is een
      zelfstandige Vite/React-SPA zonder database (draait een complete synth
      in simulatiemodus). **Gekozen (juli 2026): eigen subdomein**
      `editor.musicbrain.nl` als aparte Plesk-vhost, gedeployd uit het
      MusicBrain-repo op eigen release-tempo; de editor is puur statisch
      (geen Node/Passenger, `vite base` blijft `/`). Imprint's `/editor`
      linkt erheen — geen ContentStore-koppeling.
      - [x] Imprint-kant: `/editor`-landingspagina + menu-item (juli 2026).
      - [x] MusicBrain-repo: editor in de huisstijl (variant B — licht
        werkinstrument met merk-accenten; `doc/styleguide.md` +
        `editor/src/tokens.css`), deploy-doc in `doc/editor-deploy.md`.
      - [x] Plesk: subdomein **editor.musicbrain.nl draait live** (statische
        docroot `editor/dist`, `npm install` i.p.v. `npm ci`, webhook aan).
      - [ ] Rest-styling: de laatste blauwtjes in uitklapmenu's, de
        cyaan-hue gelijktrekken met `--accent-2`, en de emoji in submenu's.
        Donker thema voor de editor is bewust géén doel (Mark werkt overdag
        liever licht); een kleurswitch ooit misschien. _(S)_
      _(A1; grotendeels af)_

---

## 3. Contentmodel, API & opslag
- [ ] **Inrichtings-UI op het Omnium-register** (2-11-2026, vraag Mark via
      INRICHTEN_VIZ): `@imprint/plugin-omnium` (client, widgets omnium-lijst/
      -detail/-formulier/-keten, route `/inrichting/<pad>/<id>` met
      `_view`-templates) en een besloten `sites/inrichting`, op Fundament.
      Ontwerp: [design/omnium-inrichting.md](design/omnium-inrichting.md);
      wacht op Marks akkoord en de open punten daar (§7).
      - [x] Fase 1 (5-11): `@imprint/plugin-omnium`. Client, sleutels, widgets
            `omnium-lijst`/`omnium-detail`, `omniumPage()`, tests op een
            synthetische fixture. Open: lijstdefinities volgen (het register
            heeft er nog geen), een voorbeeldrecord voor templates in de
            studio. Vorm en sleutels op 5-11 tegen het echte register gecontroleerd
            (40 records, alle adressen uniek).
      - [x] Fase 2: `sites/inrichting` (besloten, route `/inrichting/[...path]`),
            lokaal getest tegen het echte register (5-11).
      - [ ] NL Design System-huisstijl (nu een eigen, sobere stijl).
      - [x] Tab Bronnen en tekeningen (6-11), openbare uitleg met de
            inrichting achter de login.
      - [ ] `full/artefacten` bevat alle payloads (SVG's van 150 kB); een
            lijst haalt ze nu elke keer op. Vragen om een lichtere route of
            veldkeuze in het register, of per verzoek cachen.
      - [x] JSON als boom (6-11); live-link voor formulieren.
      - [ ] bpmn-js/dmn-js voor gegenereerde BPMN/DMN-XML; live-links voor
            andere soorten (zaaktype in Open Zaak, objecttype).
      - [ ] Versie-eisen per component naast "Draait" (Mark 8-11: bouwen
            zodra TRANSFORMATIES echte bereiken levert; nu alles `*`). Doorsnede
            van `artefact_identificaties.doelVersieRange` per doelcomponent,
            plus `EdienstversieComponentvereiste.versieRange`; rood als de
            draaiende versie er niet aan voldoet. Niet opslaan, afleiden.
      - [x] Componentversies (6-11): FUNDAMENT vult ze uit de images in het
            cluster (`scripts/omnium-componentversies.ps1`, opnieuw na een
            upgrade); de plugin toont ze bij componenten en resultaten.
      - [ ] **Omgevingswizard** (Fundament `docs/inrichtingstool-als-plugin.md` §4)
            - [x] Stap 2–5 alleen-lezen (25-11): scan (eindpunt, opgenomen
                  of voorbeeld), kaarten per laag, modelversie, gesplitst
                  scherm met koppelingen uit de artefacten.
            - [x] Het scan-eindpunt van de plugin aangesloten (25-11, plugin
                  0.6.0, Secret `inrichting-scan`); de opname blijft terugval.
            - [x] Lijnen tussen model en doelen, passief (25-11): smallere
                  kolommen, aanwijzen licht de andere kant op.
            - [x] Lijnen actief (25-11, lokaal getest met een nep-register):
                  trekken, verleggen, wissen; één registratie per handeling.
            - [x] Schrijfaccount (rol bouwer) aanmaken en als Secret
                  `omnium-koppelaar` zetten; daarna één echte proef (29-11:
                  nieuw, verleggen, wissen, component op- en afvoeren; nagelezen
                  door INRICHTEN_VIZ). Leverde de fix voor hubvelden op.
            - [x] Verleggen van het doel op de dag van aanmaken: afvoer + nieuw
                  voorkomen, geen einde vóór begin (regel INRICHTEN_VIZ, Mark 29-11).
            - [x] Afvoerknop in stap 3 voor componenten waar niets naar
                  verwijst (Mark 29-11).
            - [x] Lijnen vanaf gegevenselementen en velden (25-11; een veld als
                  zijn gegevenselement met het veld in het naampad).
            - [ ] Lijnen leggen met het toetsenbord.
            - [x] Niet-herkende onderdelen opnemen als component (25-11,
                  alleen in de browser): naam, laag, herkenningsregel, doel;
                  gecontroleerd zoals het register het nodig heeft.
            - [x] Die opname in het register schrijven (25-11, lokaal getest met
                  een nep-schrijfproxy): Component met naam, laag en herkenning in
                  één registratie. Live pas met het schrijfaccount en het
                  schrijffilter van BACKEND (api 0.33.0).
            - [ ] Omgeving schrijven (namespaces, modelversie, `isDoel`).
            - [x] Stap 6 Transformaties, alleen-lezen (25-11).
            - [x] Stap 1 Installatie (25-11, alleen-lezen) op `GET /inrichtingstool`;
                  toont "ontbreekt" tot plugin v0.9.0 live is.
            - [ ] Opslaan: Omgeving (namespaces, modelversie, `isDoel`),
                  Koppeling en Transformatie, na de modelwijziging (§5) en
                  Marks besluit over koppeling per omgeving of per e-dienstversie.
            - [ ] OpenAPI per component in de doelboom; koppeling verfijnen;
                  transformatie kiezen of maken (stap 6, assistent).
      - [ ] **Inrichtingsatlas** (Fundament `docs/ux-inrichtingsatlas-ontwerp.md`,
            30-11), fase 1 alleen-lezen:
            - [x] Dienstoverzicht e-dienst × omgeving uit de uitrollen
                  (widget `omnium-dienstoverzicht`, 1-12).
            - [x] Inrichtingspaspoort per dienst × omgeving (gewenst,
                  uitgerold, waargenomen, beschikbaar uit elkaar; 1-12).
            - [ ] Gewenst en waargenomen echt vullen: vraagt een gekozen
                  versie per omgeving en teruglezing in het register.
            - [x] Waterstede als omgeving in het register (`ws`, 1-12).
            - [ ] Componentversies bij `pd` en `ws` in het register
                  (FUNDAMENT); tot dan toont het paspoort daar *onbekend*.
      - [ ] **Werkplaats per dienst** (Fundament `docs/werkplaats-plan.md`,
            Mark akkoord 9-11). Fase A, de leesweergave:
            - [x] Route `…/versies/<nr>/werkplaats/<stap>`, afgeleide
                  stappenbalk, drie panelen; stap 3, 4, 5, 6 en 7 met inhoud
                  uit het register, stap 1 en 2 als lege staat (9-11).
            - [x] Eigen formulierweergave uit een neutrale beschrijving
                  (formio via adapter, plus het contract `formulier-neutraal`
                  0.1 van TRANSFORMATIES), "deze keuze raakt" uit de traceregels.
            - [x] "Weggelaten" velden (9-11): het e-dienstmodel heeft nu
                  traceregels met actie gekozen/weggelaten (generatie
                  2026-11-09a); de uitsnede streept weggelaten delen door.
            - [x] Generaties (9-11, registerschema 7): stap 6 groepeert per
                  `ArtefactHerkomst.generatie` en vergelijkt de inhoud met de
                  vorige versie. Echt oud-tegen-nieuw per label vanaf de
                  volgende generatie.
            - [x] Fase B laag 1 (10-11): proefbewerken van het formulier in
                  de browser, acties met schema, voorbeeld leeft mee.
            - [x] Fase B laag 2 gebouwd (10-11): opslaan in de branch van de
                  dienstversie, getest met een nagebootste Studio.
            - [x] Laag 2 echt getest (10-11): account en Secret
                  `omnium-schrijver` staan; lokaal tegen de Studio op cg-test
                  een wegwerpwijziging opgeslagen in de branch "Werkplaats
                  Gehandicaptenparkeerkaart aanvragen 0.1.0" (hoofd onaangeroerd).
            - [x] Laag 2 live op cg-test (10-11, image 0.15.0-cf280c0).
            - [x] Gematerialiseerd lezen via Omnium (GET …/model/:profiel,
                  10-11): ingebouwd met terugval op zelf naspelen zolang
                  render 0.4.2 er niet is. Ook 409 `branch_bestaat` bij
                  afsplitsen wordt opgevangen.
            - [ ] Zelf naspelen schrappen zodra render 0.4.2 op cg-test draait.
            - [x] Het veldpad van een nieuwe vraag (10-11): regel van
                  TRANSFORMATIES (eigenaar via compositie, rol = meervoud); alleen
                  velden van het doeltype en wat het erft worden aangeboden.
            - [ ] Fase C (jobs), F (stamdata): zie het plan.
      - [x] Fundament voorbereid (5-11): `deploy/k8s/` + runbook
            [deploy-fundament.md](deploy-fundament.md), dry-run tegen het cluster.
      - [x] Namespace, rol en database in `pg-main`, hostnaam in het certificaat
            (FUNDAMENT, 5-11).
      - [x] Leestoken, grants, uitrol (5-11): de site draait op
            https://inrichting.fundament.common-ground-lab.nl; FUNDAMENT
            gemeld dat de bucket *Bound* is.
      - [ ] **Dienstenmodule** (17-12, leiding INRICHTEN_VIZ; Fundament
            docs/ai-modelvoorstel-uit-pdc.md):
            - [x] Product kiezen (UPL + Samenwerkende Catalogi) en voorstel
                  bekijken (branch: diagrammen, verschillen, deep link).
            - [x] Leesrecht van het site-account op het proefproject en de
                  branch (17-12, OMNIUM-UI). Uitrollen wacht op Mark.
            - [x] Per beslisregel waar hij vandaan komt (wetsartikel), en
                  pijlen/verwijzingen bij naam in de verschillen.
            - [x] Verwijzingen ook als lijnen in het diagram: kennisbronnen
                  met een stippellijn naar de beslissing (18-12).
            - [ ] Een voorstel laten maken (de agent): wacht op de keuze
                  worker of run in Omnium.


- [ ] **Engine en instanties werkelijk scheiden** — voer het
      [architectuurrevisievoorstel](design/engine-instance-plugin-architectuur.md)
      gefaseerd uit: composition root, gedeelde renderer/standaardwidgets,
      generieke admin en studio, daarna Planning als eerste proefplugin.
      MusicBrain blijft tijdens iedere fase releasable; Imprint is de tweede
      instantiatietest. Begin met Fase 0 (besluiten + karakterisatietests), niet
      met het kopiëren van `/admin`. Opdracht en volgorde:
      [opdrachtbrief](design/opdracht-engine-bibliotheek-backend-site.md)
      (vier lagen; Postgres-backend als spike vóór de composition root).
      _(architectuurrevisie; L)_
      - [x] **A. Fase 0 — architectuurcontract** (september 2026):
        `docs/architecture.md` §0 (vier lagen + regels + besluiten + open
        vragen) en karakterisatietests (`npm test`, §8): contractsuite voor
        file- en DB-store, schrijfkant, widget-model, relaties, itinerary,
        `layoutRows`, studio-ops, MusicBrain-catalogus.
      - [x] **Open vragen uit A** beslist (Mark, september 2026): basisthema's/
        presets horen in de bibliotheek, identiteit blijft van de site;
        "bibliotheek" is voorlopig een verzamelnaam, geen package-groep.
      - [x] **B. Postgres naast MariaDB** (september 2026): `DbContentStoreBase`
        + `PgContentStore`, schema/journal per dialect, Postgres in compose,
        beide backends door dezelfde lees- en schrijfcontractsuite;
        `sites/imprint` op Postgres, `sites/musicbrain` ongewijzigd.
      - [x] **Users op Postgres** (september 2026, Fase 3 stap 1) —
        `UserStore`-basis + `DbUserStore`/`PgUserStore`, één contractsuite op
        beide databases; `npm run user` en de seed volgen het URL-schema.
      - [ ] **Backup en assets-gc op Postgres** — `npm run backup` en
        `npm run assets:gc` zijn nog MariaDB-only; nodig vóór de Imprint-site
        een admin met echte content krijgt (Fase 3 stap 7). _(S)_
      - [ ] **MusicBrain naar Postgres?** — aparte beslissing nu B bewezen is;
        migratiepad = backup → seed via `openContentDatabase` (historie
        meenemen vraagt een rij-voor-rij kopie, geen `putItem`). _(M)_
      - [x] **C. Fase 1** (september 2026): `@imprint/extension-api` met
        `defineImprint()`/`createImprint()`; `imprint.config.ts` in beide
        sites, `content.ts`/`auth.ts`/`assets.ts` lezen uit de instantie.
      - [x] **Fase 2** — renderer + standaardwidgets naar de engine; viewers
        krijgen een expliciete `WidgetContext`; `chrome`, viewers en editors
        krijgen dan hun slot in `ImprintConfig`. _(L)_
        - [x] Stap 1, renderer vastgelegd (september 2026): golden HTML van
          `PageRenderer`, alle viewers, `DefaultView` en `SiteChrome` op de
          nieuwe `MemoryContentStore` (`sites/musicbrain/test/render/`).
        - [x] Stap 2, renderer en layouthelpers naar de engine (september
          2026): `@imprint/runtime-admin` met `PageRenderer`, `Widget`,
          `layoutRows` en `Markdown`; de site bindt hem aan haar viewers.
          Golden HTML en CSS ongewijzigd. Tailwind scant het package en slaat
          `test/` over; `css-coverage.test.ts` bewaakt dat voortaan.
        - [x] Stap 3, viewers een expliciete `WidgetContext` (september
          2026): `ctx` met store, schrijfkant en leesopties, per verzoek
          gebouwd in `src/lib/widget-context.ts`; lintregel tegen de oude
          imports; `DefaultView` mee naar de engine; module-mocks en de
          experimentele vlag weg uit de tests.
        - [x] Stap 4, catalogus splitsen (september 2026): twintig
          standaardwidgets naar `@imprint/widgets-standard` (schema's en
          viewers, per widget te kiezen); tien domeinwidgets blijven in
          MusicBrain; studio-catalogus aantoonbaar ongewijzigd; `WidgetFrame`
          naar de engine.
        - [ ] Slots voor `chrome` en editors in `ImprintConfig` — verschoven
          naar Fase 4, waar de studio ze nodig heeft. Viewers blijven een
          sitebinding (`src/components/page-renderer.tsx`), omdat
          `extension-api` framework-vrij blijft.
        - [x] Stap 5, het exitcriterium (september 2026): de Imprint-site
          rendert `/techniek` uit Postgres of `content/` met dezelfde
          renderer en acht gekozen standaardwidgets; tokencontract gevuld met
          het Imprint-palet.
        - [x] ~~**Basistaal per site**~~ — gebouwd 20-11-2026 (stap A van
          [design/meertaligheid.md](design/meertaligheid.md)): `locales` en
          `defaultLocale` in `imprint.config.ts`, de store leest en schrijft
          in de basistaal, en de studio waarschuwt bij een pagina in een taal
          die de site niet heeft.
        - [ ] **Viewers per widget importeerbaar** — `standardViewers` is één
          object, dus elke site bundelt alle twintig viewers en hun
          client-eilanden, ook als ze er acht kiest. Losse exports per widget
          laten de bundler de rest weglaten. _(S)_
        - [ ] **CSS-dekking ook voor de Imprint-site** — de golden-HTML- en
          CSS-dekkingstests bestaan alleen voor MusicBrain; de Imprint-CSS is
          bij stap 5 met de hand gecontroleerd. Het harnas delen zodra een
          tweede site het nodig heeft. _(S)_
        - [ ] **Navigatie van de Imprint-site uit de contentstore** — het menu
          is nog code, dus `/techniek` is alleen via de URL bereikbaar. _(S)_
      - [x] **Secrets in de config** (september 2026, Fase 3 stap 1) —
        `secrets` in `ImprintConfig`; alleen `imprint.config.ts` leest nog
        `process.env`.
      - [x] **Contenttypecatalogus beschikbaar/actief** (september 2026,
        Fase 3 stap 1) — `CONTENT_TYPES` + `contentTypes` in de config; de
        zeven losse typelijsten zijn weg. Het admin-menu leest er nog niet
        uit; dat hoort bij stap 5.
      - [x] **Browsertests van de admin** (september 2026, Fase 3 stap 2) —
        `sites/musicbrain/e2e/`: login, lijsten, opslaan met revalidatie,
        validatie, historie, herstel, aanmaken, verwijderen,
        gebruikersbeheer, studio-rooktest; productie én `next dev`.
      - [ ] **Leesbare validatiefouten in de itemeditor** — een ongeldige
        waarde geeft nu de ruwe zod-issues als JSON naast de knop
        (`[{"code":"too_small", … "path":["tagline"] …}]`). Per veld tonen,
        bij het veld. Hoort bij de formulieren (ontwerp §5); de browsertest
        in `e2e/content.spec.ts` moet dan mee. _(S)_
      - [ ] **Thema-script via `next/script`** — `ThemeInit` rendert een kale
        `<script>`; op een 404 in dev waarschuwt React dat die in de browser
        niet draait. Onschuldig (de server-HTML heeft hem al uitgevoerd), maar
        het staat nu als bekende uitzondering in `e2e/test.ts`.
        `strategy="beforeInteractive"` lost het op; toets dan het flitsvrije
        laden. _(S)_
      - [ ] **Dev-indicator bedekt de uitlogknop** — linksonder in de
        admin-rail, alleen in `next dev`. Verplaatsen via `devIndicators.position`
        of de knop. _(S)_
      - [x] **Fase 3 stap 4: admin-context en generieke clientcomponenten
        naar `@imprint/runtime-admin`** (september 2026) — `/admin`,
        `/forms`, `AdminContext`; actions als props.
      - [x] **Fase 3 stap 5, eerste helft: login, dashboard, lijst,
        itemeditor, historie en herstel uit het package** (september 2026)
        — `runtime-admin/admin-server`; menu uit de catalogus plus
        `contributions`; dunne routes in de site.
      - [x] **Fase 3 stap 5, tweede helft: gebruikers, relaties, default
        views en modeloverzicht uit het package** (september 2026).
      - [x] **Fase 3 stap 6 en 7** (september 2026) — sessie en preview in
        het package; de Imprint-site heeft `/admin` op Postgres (13 dunne
        bestanden). Getoetst met een Playwright-doorloop: inloggen, lijst,
        meta-save van een gecomponeerde pagina (layout blijft), historie,
        herstel, gebruikers, relaties, model, uitloggen, geen console-errors.
      - [ ] **Browsertests voor de Imprint-site** — de e2e-harnas
        (`sites/musicbrain/e2e`) is MusicBrain-specifiek (MariaDB, :3200);
        generaliseren naar een gedeelde `e2e/`-map met per site een
        database en poort, zodat de Imprint-admin ook in CI meeloopt. _(M)_
      - [x] **Pagina's bewerken op de Imprint-site** (september 2026, Fase 4
        stap 2/3) — de gedeelde studio, met Imprints acht widgets en zijn
        header/footer als chrome.
      - [x] **Fase 4 stap 4: standaard-widgeteditors naar `widgets-standard`**
        (september 2026) — `standardEditors` voor table, gallery/carousel en
        map; MusicBrain houdt board en kanban; de Imprint-site heeft de
        editors en het externe album erbij.
      - [ ] **Studio: "Saved ✓" verdwijnt bij een nieuwe pagina** — na
        "Create page" springt de studio naar de URL van de pagina en raakt de
        melding kwijt; de redacteur ziet geen bevestiging. Melding via de
        URL (`?saved=1`) of via de draft meegeven. _(S)_
      - [ ] **Studio: een snelle klik na typen kan sidebar-invoer verliezen**
        — meta- en widgetvelden gaan met ~350 ms debounce naar de draft;
        een canvas-actie (rij of widget toevoegen) daarbinnen ververst het
        canvas vóór de invoer verstuurd is. Flush de debounce vóór elke
        dispatch. Gezien in de browsertest (`e2e/studio.spec.ts`, `synced()`). _(S)_
      - [ ] **Studio-chrome, de rijkere variant** — na Fase 4: de studio
        kent menu en thema's van de site (optionele `nav`/`themes` op het
        chrome-slot), zodat de redacteur in het canvas van thema kan
        wisselen en het menu ziet zoals de bezoeker. Besluit Mark: Fase 4
        begint met het kale slot (één component om het canvas), en dit
        is de bewuste vervolgstap. Zie revisievoorstel, Fase 4. _(S–M)_
      - [ ] **Vaste pagina's van de Imprint-site naar content** (na Fase 4,
        besluit Mark september 2026) — `/mogelijkheden`, `/praktijk` en de
        tekst van `/` worden content-pagina's met de acht standaardwidgets;
        de homepage-route blijft code (merkbeleving). Voor de stukken die de
        huisstijl dragen komen site-eigen widgets: `capabilities`
        (genummerde lijst met Lucide-iconen) en `studio-scene` (de
        HTML/CSS-tekening van de studio); `/merk` blijft code of krijgt
        een eigen widget. Meteen een proef van het widgetmodel: kan een
        site zijn vormgeving als widgets aan de redactie aanbieden? Pas
        zinvol zodra de studio in het package zit. _(M)_
      - [x] **Fase 5 stap 2 en 3: plugincontract en `@imprint/plugin-planning`**
        (september 2026) — drie haken in de site, planning uit de kern.
      - [x] **Fase 5 stap 4: `@imprint/plugin-wiki`** (september 2026) —
        publieke-route-haak, `AdminTypeScreen`, wiki uit de kern.
      - [x] **Fase 5 stap 5: exitproef** (september 2026) — de Imprint-site
        zonder plugins kent planning noch wiki; Fase 5 af.
      - [ ] **Browsertests: slepen in planning en wiki** — kaart verslepen op
        het planbord, pagina/folder verplaatsen in de wiki-studio; nu alleen
        aanmaken, tonen en toegang getest. Drag & drop in Playwright vraagt
        `dragTo` met de HTML5-dataTransfer-events. _(S)_
      - [ ] **Widgets van plugins automatisch in de catalogus** — nu spreidt
        de site `planningWidgets`/`planningViewers` zelf (de catalogus is
        van de site); een `WidgetTypeRegistry.has()`-merge in `createImprint`
        plus viewers via de context zou dat één regel minder maken. _(S)_
      - [x] **Fase 6, eerste slice** (september 2026) — pluginchecks bij
        opstarten, grenscontrole in `npm test`, Extensions op het dashboard.
      - [ ] **Fase 6, rest (vragen aan Mark)** — (a) een
        engine-compatibiliteitsveld per plugin (`engine: "^0.10"`) dat
        `createImprint` controleert; (b) een healthcheck-endpoint
        (`/api/health`: database, plugins, migratiestand) voor de VPS;
        (c) wat een pagina doet met een widget die niet meer geregistreerd
        is — nu een harde fout bij lezen (open vraag 8 van Fase 3: melding
        in de preview?); (d) pluginmigraties in het drizzle-journal zodra een
        plugin een eigen tabel nodig heeft. _(M)_
      - [ ] **Sessies intrekbaar** — besloten in het ontwerp Fase 3 (§1),
        maar nog zonder stap in het plan: een sessietabel of een
        versieteller per gebruiker, zodat een wachtwoordreset of uitloggen
        een gelekt cookie ongeldig maakt. _(S–M)_
      - [x] **Bouwen of lenen vóór Fase 3** — beslist (Mark, 16 september
        2026): eigen admin, van andere CMS'en alleen ideeën; formulieren en
        lijsten volgens Omnium; rechten via PxP met twee sidecar-PDP's
        (AuthZEN NL Gov, FTV); opslag op termijn als gegenereerd register.
        Zie [ontwerp Fase 3](design/fase-3-admin-toegang-tijdreizen.md); open vragen staan in §11.3
        daarvan.
      - [x] **Poortje in AuthZEN-vorm, asynchroon, beslisser in het proces;
        `access: public | restricted` op alle inhoud** (september 2026,
        Fase 3 stap 3) — `access.ts`; onbereikbare PDP = nee voor beperkt en
        schrijven; `/members/<slug>` voor beperkte pagina's en wiki's.
      - [ ] **Spoor toegang: twee PDP's als sidecar** — OpenFTV zoals in
        Omnium, HTTP-adapter achter `ImprintConfig.pdp`, correlatie
        (`trace_id` in `context`) met het logboek. Ontwerp §4. _(M)_
      - [ ] **Inlogpagina voor leden** — een reader logt nu in via `/admin`
        en ziet daar het formulier opnieuw (wel ingelogd). Eén `/login?to=`
        voor iedereen, met terugkeer naar de beperkte pagina; hoort bij de
        gedeelde admin (stap 5). _(S)_
      - [ ] **Ledenweergave van beperkte producten, componenten en releases**
        — die verdwijnen nu uit de publieke site; `/members/…` rendert alleen
        pagina's en wiki's. Met de default views (Fase 4) één generieke
        ledenroute per type. _(M)_
      - [ ] **Studio-canvas leest als bezoeker** — `widgetContext()` kent in
        de studio geen subject, dus een list-widget verbergt beperkte items
        voor de redacteur op het canvas. Subject doorgeven vanuit de studio
        (Fase 4). _(S)_
      - [ ] **Toegang per widget (deelcontent)** — een beperkte widget op
        een publieke pagina. Besluit Mark (september 2026): later, als eigen
        stap na Fase 3. Voorkeur Partial Prerendering (`cacheComponents`:
        statische schil, dynamisch gat per beperkte widget); alternatief laden
        in de browser via de API. Fase 3 reserveert alleen de plek in het
        schema. Ontwerp §4.3. _(L)_
      - [ ] **Spoor register: Imprint op een gegenereerd register** —
        contentmodel in V3 en het canonieke model (bron van waarheid; de
        eerste versie uit de zod-schema's), register genereren en als
        container draaien, `BitempContentStore` door de contractsuites,
        migratie met droogloop; eerst de Imprint-site. Ontwerp §3. _(L)_
      - [ ] **Voorwaarden in Omnium voor het register** — echte formele tijd,
        historie inlezen, materiële tijd als tijdstip en bevraagbaar, de
        gebruiker vastleggen bij een registratie, apart register per
        toepassing, schemawijzigingen uitvoeren, bulkimport, PEP per type en
        item, standaard weigeren. Werk in Omnium; ontwerp §3.3.
      - [x] **Tijdreislekken gedicht** (september 2026) —
        `getSiteConfig(opts)`, thema-CSS in de root-layout en default views
        lezen met de leesopties van het request. Ontwerp §8.4. Wat in code
        staat (widgetselectie, SiteChrome) en widgetversies blijven open.
      - [ ] **Widgetversie per instantie** — hoofdversie opslaan bij de
        widget, zodat een brekende widgetwijziging zichtbaar is bij
        tijdreizen. Ontwerp §9. _(M)_
      - [ ] **Fase 7 — configuratie in de tijd (voorstel)** — actieve
        catalogus, instellingen, formulier- en lijstdefinities en
        toegangsbeleid als bitemporele configuratie. Ontwerp §8.5; nog te
        besluiten. _(L)_
      - [ ] **Karakterisatie uitbreiden**: admin-flows (login, save,
        restore, studio-save) en API-routes zijn nog alleen end-to-end
        bewaakt (`npm run smoke`, `npm run testcase:bitemporal`); vóór
        Fase 3 vastleggen zoals de renderer. _(M)_

- [ ] **Typelijsten consolideren** — `ContentType` staat in vijf losse
      allowlists (admin-action, list/edit/history-routes, content-API's
      INGESTABLE). Bij de wiki-typen vergat ik er één en dat gaf een
      cryptisch "Unknown content type" pas bij het opslaan. Eén gedeelde
      bron per context (schrijfbaar / lijstbaar / ingestbaar) maakt een
      nieuw type weer één regel. _(S)_
- [ ] **Hulp in de admin: zelfde principe als Omnium** (Mark, 19 september
      2026) — nu is de admin-help een wiki op de publieke site (`/help`), en
      dat wringt: het is hulp bij de admin, niet voor bezoekers (als
      members-wiki gaf hij bovendien een 500, zie §6). Omnium heeft het
      principe al uitgewerkt: *hulp is aanwezig en bewust van de toestand,
      maar nooit modaal*, in oplopende "bij-de-hand-houden"-factor —
      mouseover → lege staten die uitleggen → command palette → eenmalige
      contextuele hints → checklist i.p.v. wizard; referentiedocumentatie
      apart, met "Meer…"-links erheen. Ontwerp: Bitemporal-repo
      `docs/plans/2026-09-10 Begeleiding in de Studio — palette, lege staten,
      hints, checklist (ontwerp).md` (backlog §28 daar). Voor Imprint is het
      metamodel het zod-schema: veldhulp afleiden uit `.describe()` in
      `SchemaForm`, widgethulp uit het widget-contract (§1 "`help` als
      markdown"), de Help-wiki als referentie. Eén ontwerp voor beide tools
      maken. _(ontwerp eerst; M)_
- [x] **help.imprint-engine.nl: één generieke help** (Mark, 7 december
      2026; gebouwd 11 december, `sites/help`,
      [design/help-site.md](design/help-site.md)) — de handleiding als wiki,
      bij elke build geïmporteerd uit `docs/handleiding.md`; de knop Help in
      elke admin wijst erheen.
      - [x] Live zetten: DNS-record, `.env`, database, Caddy (11 december 2026).
      - [x] musicbrain.nl/help (de oude Help-wiki, juli): doorverwijzing in
            Caddy naar help.imprint-engine.nl, per pagina naar het eigen
            hoofdstuk (Mark, 11 december 2026). De wiki-content blijft in de
            database van MusicBrain staan.
      - [ ] Oude adressen bij een hernoemd hoofdstuk (aliaslijst), als het nodig blijkt.
- [x] **Handleiding: één bron kiezen** — besloten 11 december 2026:
      `docs/handleiding.md` is leidend, de help-site wordt eruit gegenereerd.
- [ ] **Documentatie differentiëren** — `docs` is nu één optioneel veld (pagina-slug
      of inline markdown). Het UML liet `Documentation` bewust vaag; board-spec was
      de eerste uitwerking. _(open ontwerp; M)_
- [~] **Wiki (site-in-de-site)** — drie nieuwe contenttypen (Wiki /
      WikiFolder / WikiPage): een op zichzelf staande informatiebundel met
      eigen treeview-navigatie onder één URL-voorvoegsel (Help, Cortex
      deep-dive). Ontwerp: docs/design/wiki.md.
      - [x] Schema's + relatieregels + admin (juli 2026): de drie typen
        bestaan, met `visibility` op Wiki, enforced refs
        (page→folder→wiki), en beheer onder Content → Wiki. Verplaatsen =
        het folder-veld wijzigen.
      - [x] **PEP** (juli 2026): `authorize()` in lib/authorize.ts met
        inplugbaar `PolicyDecisionPoint`-interface (AuthZEN-snijvlak —
        gestandaardiseerd op het PEP↔PDP-contract, niet op een policytaal,
        zodat later een policies-als-content-PDP of Marks ODRL-gebaseerde
        taal kan inpluggen). `staticPdp` = vaste regelset; `canEdit()` is
        een wrapper over het PEP.
      - [x] Publieke route + wiki-chrome (juli 2026): `/<wiki>/…` rendert in
        de catch-all met navigatieboom links en pagina rechts. Opgelost op
        het laatste segment (paginaslug uniek per wiki), dus verplaatsen
        breekt geen links; het folderpad in de URL is cosmetisch.
        `visibility: members` gaat door het PEP en rendert dynamisch
        (ledencontent komt niet in statische HTML). Boom-query in
        lib/wiki.ts, view in components/wiki-view.tsx.
      - [x] **Wiki-studio v1** (juli 2026) — /admin/wiki (overzicht +
        aanmaken op titel) en /admin/wiki/[slug]: boom links (pagina's en
        folders slepen = folder/parent-veld wijzigen, cykel-bescherming),
        eigenschappen + markdown-tekst rechts, niets geselecteerd = de
        wiki zelf (titel/beschrijving/zichtbaarheid). Slugs worden per
        wiki gescopet en uit de titel gegenereerd (wiki-prefix +
        nummering). De platte typelijsten zijn uit de rail; generiek
        bewerken kan nog via /admin/wiki-folder e.d. Volgorde slepen met
        invoeg-streepjes zit erin (hernummering server-side), net als
        inline hernoemen (dubbelklik; slug blijft stabiel dus links breken
        niet) en cascade-delete van folders (compositie, met waarschuwing
        die de aantallen noemt). _(was M)_
      - [x] **Publiceer-knop** (juli 2026) — "Publiceer → live" in de
        studio: POST per item naar de live content-API (wiki → folders,
        ouders eerst → pagina's) met PUBLISH_URL/PUBLISH_TOKEN uit de
        lokale .env.local. Wiki-typen zijn INGESTABLE.
      - [x] Gedogfood (juli 2026): de handleiding leeft als Help-wiki
        (/help, 4 folders, 12 pagina's); docs/handleiding.md blijft als
        reservekopie.
      - [ ] **Publiceren spiegelt niet** — de knop telt op (nieuwe versies);
        een lokaal verwijderde pagina/folder blijft op het doel staan.
        Optie: een "wat verdwijnt er"-vergelijking vóór publiceren, of een
        expliciete sync-modus. _(S–M)_
      - [ ] **Wiki verwijderen** kan nergens (folders/pagina's wel). Zelfde
        patroon als delete-board: cascade + waarschuwing met aantallen.
        _(S)_
      - [ ] Later: policies als content (PDP/PAP), `[[wiki-links]]`,
        overerving van rechten, zoeken binnen een wiki. _(M–L)_
- [x] ~~**Asset-opruiming**~~ — gedaan in 0.11.0: `npm run assets:gc`
      (dry-run default, `--delete` om echt op te ruimen). Verwijdert alleen
      bestanden waar geen énkele historische rij naar wijst — History en
      time travel behouden hun assets.
- [x] ~~**MinIO/S3 AssetStore**~~ — gedaan (bibliotheek stap 7), zie hieronder.
- [ ] **Migratie naar het bitemporal-register** (bitemporal2026) achter de
      `ContentStore`. _(README/§B3; L)_
- [x] ~~**RSS-feed**~~ — gedaan in 0.11.0: `/feed.xml` (W6-rest), met
      `rel=alternate` in de metadata.
- [ ] **sitemap.xml + robots.txt**; OG-images per pagina genereren. _(W13; M)_

---

- [ ] **Prikker en agenda delen (Agendaas)** (29-11-2026): plan in
      [design/prikker-en-agenda-delen.md](design/prikker-en-agenda-delen.md),
      `@imprint/plugin-prikker`, eigen tabellen via
      [plugin-opslag](design/plugin-opslag.md). Naam en domein: Agendaas,
      `agendaas.nl` (live sinds 30-11, vindbaar sinds december 2026); het woord voor een
      peiling is "agendaas", adressen onder `/a`.
      - [x] Plugin-opslag in de engine (`storage`, `db:migrate:plugins`,
            `imprint.pluginDatabase`) (30-11).
      - [x] Fase 1, kern (30-11): aanmaken met mailbevestiging of account,
            deelnemerslink, antwoorden aanpassen en intrekken, overzicht en
            ranglijst, kiezen, sluiten, hard verwijderen, tijdzones,
            privacypagina; tests op geheugen en Postgres; in de browser
            doorgelopen (tijdelijk op commonground, niet gecommit).
      - [x] Fase 1, bewerken (24-12): tekst, plaats, sluitdatum en momenten
            toevoegen op de beheerpagina. Rooster op telefoonbreedte
            gecontroleerd (geëmuleerde iPhone): de pagina schoof zijwaarts
            zodra er antwoorden waren; opgelost.
      - [ ] Fase 1, rest: "mijn agendazen" voor wie ingelogd is. Vraagt een
            keuze: de beheerlink wordt niet bewaard (alleen een hash), dus
            een lijst kan er niet naar linken. Opties: beheren op grond van
            de sessie (naast de link), of de link versleuteld bewaren. Op
            agendaas.nl zelf heeft niemand een account; pas zinvol op een
            site met leden. Ook nog: op een echte telefoon bekijken.
      - [x] Fase 2 (24-12): uitnodiging na het kiezen (`METHOD:REQUEST`,
            vaste UID, SEQUENCE; wijziging en afzegging), herinnering aan de
            organisator een dag voor de sluitdatum, opruimen via cron,
            invulhulp voor DPIA en verwerkersovereenkomst
            ([design/agendaas-dpia-sjabloon.md](design/agendaas-dpia-sjabloon.md)).
      - [ ] Fase 2, rest: agendaas → `event` in een groep (pas zinvol op een
            site met `plugin-groups`); browsertests in de repo (er is nog
            geen e2e-opzet; nu losse Playwright-runs bij elke PR); de
            uitnodiging in echte mailprogramma's proberen (Outlook, Gmail,
            Apple Mail); de invulhulp laten nakijken door een jurist.
      - [x] Fase 3, begin (30-11): `sites/agendaas` lokaal (poort 3950),
            huisstijl van AGENDAAS-DESIGN (tokens, logo, favicon, home).
            Open uit het ontwerp: Atkinson Hyperlegible Next zelf hosten,
            beeld in de hero, antwoordtekens en segmentknoppen, volgorde op
            /meedoen en ranglijst met balkjes (keuzes voor Mark in
            `marketing/agendaas/README.md`), thema-schakelaar.
      - [x] Fase 3, uitrol (30-11): VPS opgeruimd en 2 GB swap,
            `sites/agendaas` op de VPS (database, plugin-tabellen, seed,
            admin), DNS en Caddy voor `agendaas.nl` en `www`, mail via
            Scaleway Transactional Email (SPF/DKIM/DMARC pass).
      - [ ] Fase 3, rest: Spamhaus-SBL van de VPS-range (SBL701186) laten
            opheffen door mijn.host of een ander IP-adres (de mail van
            agendaas gaat via Scaleway en heeft er geen last van); eventueel
            `afspraak.imprint-engine.nl`. De `noindex` is eraf (december).
      - [x] Fase 4, stap 1 (1-12): **vul in vanuit mijn agenda** per
            agendaas met een `.ics`-bestand (niveau A), alleen in de browser.
      - [x] Fase 4, stap 2 (1-12): hetzelfde met een gepubliceerd
            agenda-adres (niveau B; de server haalt het één keer op en
            bewaart niets).
      - [x] Fase 4, stap 3 (4-12): **afspraakpagina**: iemand plant een
            afspraak op de vrije plekken van jouw agenda. De eigenaar geeft
            een gepubliceerd agenda-adres (alleen bezet/vrij), werktijden en
            duur op; de bezoeker ziet alleen vrije plekken en kiest er een;
            de eigenaar krijgt een afspraakverzoek per mail (`METHOD:REQUEST`)
            en accepteert het in de eigen agenda. Geen schrijfrechten nodig.
      - [x] Afspraakpagina uitgerold (4-12; tabellen staan op de VPS).
      - [x] Opruimen via cron (24-12): `deploy.sh prikker agendaas` roept
            `POST /api/prikker` aan (`prikkerTick`), elk uur.
      - [ ] Afspraakpagina, vervolg: de uitnodiging in een echte
            Outlook-postbus proberen (Mark);
            instellingen bewerken; adres van de aanvrager eerst per mail
            laten bevestigen als er misbruik komt; als widget op een pagina
            van een andere imprint (nu: link naar `/a/afspraak#…`).
      - [ ] Fase 4, later: agenda blijvend koppelen (niveau C: OAuth met
            Microsoft Graph en Google Calendar, alleen bezet/vrij lezen,
            eventueel schrijven). Vraagt een app-registratie per leverancier
            en bij overheden toestemming van de beheerder.
      - [ ] Fase 4, daarna: per groep (warmtekaart, momenten voorstellen).
      - [ ] Plugin-opslag: een opdracht om de tabellen van een uitgezette
            plugin bewust te verwijderen; MariaDB-migraties voor de prikker als
            een MariaDB-site hem wil.

## 4. Board/MMB-spoor

- [x] ~~**Overige 12 borden publiceren**~~ — gedaan: MMB heeft de volledige set
      gepubliceerd (incl. gswitch-serie), sinds 0.10.x mét 3D-modellen.
- [x] ~~**Hotspot-punten meesturen**~~ — gedaan: de specs komen met `points`
      binnen (de interactieve modus staat overal aan).
- [ ] **Herpost met `kind` + GLB naar live** — wacht op de Plesk-pull van
      v0.10.2; daarna één herpost-run van MMB (editors → "Software",
      3D-tabs live). _(MMB; S aan hun kant)_
- [x] ~~**Boards-index**~~ — gedaan in 0.10.0: `/boards`, kaartenraster met
      render, component en versie.
- [x] ~~**Componentpagina: gepinde versie prominent**~~ (MMB-testcase assert 4
      + vraag 4) — gedaan in 0.10.0: de door de nieuwste release gepinde
      versie is de hoofdweergave (met "pinned by"-badge naar de release,
      kanaalweging stable > beta > dev); overige versies ingeklapt onder
      "Other versions". Zonder pins: vlakke lijst zoals voorheen.

---

## 5. Website (requirements die nog open staan)

- [ ] **W1** Nieuwsbrief-signup met double opt-in (staat nu als "coming soon").
      Vergt S10. _(must; M)_
- [x] ~~**W2/S7** Release-feed automatisch uit GitHub~~ — gedaan in 0.11.0:
      `POST /api/webhooks/github` (HMAC-signature, `GITHUB_WEBHOOK_SECRET`);
      repo→project/product-mapping in de site-config (`releaseSources`).
      Nog te doen aan jouw kant: secret zetten + webhook aanmaken in de
      GitHub-repo('s) + mapping invullen.
- [ ] **W4** Beta-/interesse-aanmelding per product (formulier → lijst). _(must; M)_
- [~] **Montagefilmpje Cortex** (wens Mark, 1 okt 2026): busboard, insteek-
      kaarten, jack8 en frontpaneel langzaam in elkaar gestoken, MusicBrain-
      muziek eronder — laat zien hoe een hardware-unit er uiteindelijk uitziet
      (Eurorack of standalone).
      - [x] ~~Interactief in de browser~~ — widget `assembly` (1 okt 2026),
            choreografie op `/cortex`; muziekbestand nog in te stellen zodra
            Mark een take kiest.
      - [x] ~~Oriëntatie per bord nalopen met Mark~~ — 1 okt: kaarten 180°
            (dubbele rij → busboard), fronten op 10,8 mm zodat de jacks door
            de gaten komen; `at` = bordvlak.
      - [ ] **Pot8-Front en Enc5-Front komen niet door de gaten**: hun
            KiCad-3D-modellen hebben geen as/knop (pot +1,5 mm, encoder
            +4,3 mm vóór het bord). 3D-model met as aan de footprints hangen
            en opnieuw publiceren (MusicBrain-kant); de site hoeft niets.
      - [ ] Kaartpinnen eindigen ~3 mm vóór de busboard-sockets; `at`-diepte
            van de kaarten (nu 37,1) finetunen tegen de echte headerlengte.
      - [x] ~~Paneel vs. busboard~~ — besluit 1 okt: **48 HP, paneel breder
            dan de print** (kolommen boven de gecentreerde slots, console
            links zonder PCB, codec-audio rechts). `frontpanel-v3.svg` in de
            site; kopie + de bewaarde 40 HP-schets (staand display) in
            MusicBrain `doc/mechanics/` (daar nog te committen).
      - [ ] **MusicBrain-repo bijwerken** (Mark): `frontpanel-v1.svg` →
            v3 als geldend; `MusicBrainAssembly.FCMacro` op `main_hp=48`,
            busboard-offset 35,7, kolommen op de slots, audiofront vervalt
            (zit in het hoofdpaneel). ENC5-encoders zitten in het GLB op
            −33/+21/+43,6 mm — klopt dat met de 17,6 mm-steek?
      - [x] ~~Mp4-render (route A), script~~ — `scripts/assembly-render/
            render_assembly.py` (Blender 5.2, Eevee; README ernaast): leest de
            page-config, haalt GLB's en SVG van de site, rendert, mengt audio.
      - [x] ~~Film op de site~~ — 1 dec 2026: Astra's bewegende
            studioversie (720p, 32 s, retromuziek uit de MusicBrain-engines;
            bron in de MusicBrain-repo, `tools/render-cortex-studio.py`) als
            `video`-widget bovenaan `/cortex`, bestand in
            `public/media/cortex-studio.mp4` + poster.
      - [ ] Definitieve 1080p-render van de studiofilm (MusicBrain-kant) en
            het bestand in `public/media/` vervangen; daarna YouTube/socials.
      - [ ] Busboard-spec v3.1 verwijst in zijn tekst naar
            `audio-aanlanding-v3.svg` (relatief pad, 404 op de site) — bij de
            volgende publicatie vanuit de KiCad-toolkit meenemen als asset.
      _(should; M)_
- [ ] **GitHub-releasefeed voor MusicBrain**: `releaseSources` kent geen
      tag-filter; `fw-0.5.78` zou als "vfw-0.5.78" verschijnen en de
      `banks`-release komt mee. Per bron een tag-prefix (filter + strip) →
      daarna gaat elke firmware-release automatisch de site op. _(should; S)_
- [ ] **S10** Formulieren → DB + notificatie-mail + spam-bescherming (de basis
      onder W1/W4). _(must; L)_ **Spooraanpassing (juli 2026)**: Mark bouwt in
      het bitemporal-project (Omnium) een metamodel-gedreven formuliereditor +
      React-renderer. Imprint levert de datakant:
      - [x] ~~metamodel uitleesbaar~~ — gedaan in 0.11.0: `GET /api/meta`
            (JSON Schema 2020-12 per contenttype, uit dezelfde zod-schema's,
            plus de relatieregels als referentietypen en de afgeleide
            itinerary).
      - [x] ~~**V3-formaat**~~ — gedaan in 0.11.0: `GET /api/meta?format=v3`
            levert het geneste `V3Model` (spec: design/v3-metamodel-spec.md;
            mapping: `v3-export.ts` — GE/relatie-splitsing, velden óp de
            relatie zoals Release↔Component-versie, centrale enums,
            datatypes Slug/Versienummer/Markdown/Kleur/AssetUrl/Json).
      - [ ] **Formulier-renderer als widget** — de Omnium-renderer (React)
            inpluggen als `form`-widget: configschema verwijst naar een
            formulierdefinitie, submits → S10-opslag. Aangescherpt
            (september 2026, [design/nl-design-system.md](design/nl-design-system.md)):
            - [ ] Utrecht in Omnium van `^13` naar 15 bijwerken. _(Omnium; S)_
            - [ ] Renderer uit Omnium losmaken als package: schema,
                  validatie en referentielijst-opties aangereikt i.p.v.
                  `useSchema()`/`fetch` naar `/api/viz/…`. _(Omnium; M)_
            - [ ] `form`-widget: server-viewer + renderer als client-eiland,
                  NL Design System als **CSS-klassen** (losse
                  `@utrecht/*-css`-packages, niet de React-bibliotheek: geen
                  `"use client"`) en een `nlds-bridge.css` die de
                  `--utrecht-*`-tokens aan de Imprint-tokens koppelt. _(M)_
            - [ ] Inzendingen buiten de bitemporele store (AVG: wisbaar).
            - [ ] NLDS-formulierrichtlijnen afvinken voor de widget en voor
                  `SchemaForm` in de admin. _(S)_
- [ ] **Productpagina toont toekomstige releases** — de releases-sectie in
      productmodus (`ProductReleases`, ook de `releases`-widget met een
      product) leest `listItems` zonder datumfilter, dus een release met een
      datum in de toekomst staat er al, terwijl `/releases` en de
      `downloads`-widget hem verbergen. Gevonden bij de renderer-
      karakterisatie (september 2026); bewust nog niet gerepareerd. _(S)_
- [ ] **W3** Foto/video op de productpagina (zie gallery-widget). _(must; M)_
- [ ] **W5/S9 Meertaligheid** — het fundament bestaat (elk item heeft `lang`,
      EN→NL-fallback in beide stores, `?lang=` op de API), maar er is nog
      geen gezicht: geen taal-switcher op de site, geen NL-content, en in de
      admin geen taalkeuze-flow (vertaling maken = zelfde slug met
      `lang: nl` opslaan, maar geen knop "vertaal dit item"). Ook nog open:
      `hreflang`/URL-strategie. **Ontwerp herzien (8-11-2026)**, vier lagen:
      basistaal per site, vaste teksten (catalogus nl/en/pl), beheeromgeving
      per gebruiker, meer talen naast elkaar:
      [design/meertaligheid.md](design/meertaligheid.md). Aanleiding: een
      eentalig Poolse site. Keuzes besloten 20-11-2026 (§7 daar): eerst de
      engine op de Imprint-site, dan inrichting en omnium, de taaltraining
      als laatste; commonground blijft zoals het is. _(should; L)_
      - [x] ~~Stap A: `locales` + basistaal in lezen/schrijven, `<html lang>`,
            waarschuwing in de studio.~~ Gebouwd 20-11-2026, aangezet op de
            Imprint-site.
      - [x] ~~Stap A uitrollen op de Imprint-site.~~ Op 10-12-2026 bleek er
            niets om te zetten: de vier pagina's stonden al als `nl` in de
            database. De vier dubbele `en`-rijen zijn via de store verwijderd.
      - [ ] De Imprint-site in het Engels (`/en`): gebouwd 10-12-2026. Uitrollen:
            tools-image bouwen, de siteconfig en de Engelse pagina's seeden
            (`./deploy.sh seed imprint --only=site,page --new`; de siteconfig
            krijgt daarmee `translations` en het echte `baseUrl`), dan bouwen. _(S)_
      - [x] ~~Stap A op inrichting en omnium: `defaultLocale: "nl"` in de
            config, `<html lang>` uit de config.~~ In de code sinds 20-11-2026.
      - [ ] `relabel-lang` draaien voor omnium (VPS:
            `./deploy.sh relabel-lang omnium --to=nl`) en voor inrichting
            (Fundament, daar met `npm run db:relabel-lang -- --to=nl` tegen de
            database van de site). Tot dan vallen de pagina's terug op `en`. _(S)_
      - [ ] De plugins schrijven hun items met een vast `"en"` en hun
            schema's hebben `lang` met standaard `en`. Zolang hun typen geen
            taal hebben is dat een etiket zonder betekenis; bij stap D per
            type beslissen of het vertaalbaar wordt. _(M)_
      - [x] ~~Het generieke formulier (`saveItem`) verhuist een item niet als
            je de taal wijzigt.~~ Sinds 20-11-2026 wel, net als de studio.
      - [ ] `defaultLocale` staat ook nog in de siteconfig in de store (de
            RSS-feed van MusicBrain leest het); de config is leidend. Het veld
            daar weghalen of laten volgen. _(S)_
      - [ ] Stap B: catalogi in widgets-standard, plugins en site-chrome;
            `formatDate`. _(M)_ Eerste deel gebouwd 20-11-2026: de helpers,
            `uiLocale`, de standaardwidgets, de zoekpagina en de kop en voet
            van de Imprint-site. Open:
            - [ ] De Poolse teksten laten nalezen (`widgets-standard` en
                  `runtime-admin`, `src/messages.ts`). **S**
            - [ ] De communityplugins (groepen, blog, evenementen, annotaties,
                  wiki, begrippen): teksten en datums staan in het Nederlands
                  in de code, ook formulieren en foutmeldingen. Catalogus per
                  plugin zodra een site ze in een andere taal nodig heeft. **L**
            - [ ] De plugins presentations en omnium. **S**
            - [ ] Inlog- en accountpagina's voor leden. **M**
            - [ ] "Loading map…" van de kaartwidget (staat in een
                  `dynamic`-lader, krijgt geen props). **S**
      - [ ] Stap C: beheeromgeving vertaald, taal per gebruiker. _(L)_
      - [ ] Stap D: vertalingen per item, `/en/`-prefix, `hreflang`. _(M+M+S)_
            Eerste deel gebouwd 20-11-2026 (de site-kant, in de engine);
            eerste gebruiker is paratmos. Open:
            - [ ] paratmos aansluiten: route, taalkeuze, `<html lang>` per
                  taal, de Engelse teksten uit WPML (sessie PARATMOS). **M**
            - [x] ~~Admin: taaltabs, een vertaling beginnen, kolom
                  *Translations*, melding bij een verouderde vertaling.~~
                  Gebouwd 20-11-2026. Niet in een browser gezien: eerst
                  bekijken op paratmos zodra dat twee talen heeft.
            - [ ] Bij een verouderde vertaling het verschil tonen in plaats
                  van een link naar de geschiedenis. **S**
            - [ ] Vertaalde slugs (`/en/about` naast `/over-ons`): niet
                  gebouwd, alleen als een site het nodig heeft. **M**
            - [ ] Plugin-typen (bericht, wiki, begrip) per taal. **M**
- [ ] **W8** Press kit als downloadbare zip. _(should; S)_
- [ ] **W11** Community: links + GitHub Discussions embed. _(should; S)_
- [ ] **W12** Privacy-vriendelijke analytics (Plausible/Umami). _(should; S)_
- [x] **W9** Demo van de studio en de samen-plugins: `sites/demo` op
      `demo.imprint-engine.nl`, met reset op afroep, wegwerpredacteur en
      twee demo-leden ([design/editor-demo.md](design/editor-demo.md)). Live
      zetten staat hierboven bij imprint-engine.nl.
- [ ] **W10** Dealer-portal achter login. _(later; L)_
- [ ] **Placeholder-content vervangen** — productteksten, links, domein zijn nog
      door mij verzonnen. _(README; M — jouw tekst)_

---

## 6. Deploy & beheer

- [ ] **lichtdraad.nl** (`sites/lichtdraad`): live sinds 26-12-2026, nog
      `noindex`. Open: nagaan of "Donker is de aarde" (tekst Martha Poldermans,
      melodie Elisabeth Lebret) nog beschermd is, en van wie "Daar waren eens
      drie Koningen" en "Als de zon is heengegaan" (uit Hongarije) zijn
      (Doehoek noemt geen maker of vertaler), en of de vertaling van "Ik loop
      hier met mijn lantaren" (Henk Sweers) beschermd is, en zo nodig toestemming
      vragen, vóór de `noindex` eraf gaat; of de kerstkaart erop komt, en met welke namen.
- [ ] **vedatour.org** (`sites/vedatour`, 23-12-2026): eerste schets van de
      toursite, `noindex`. Open: data, tijden en plaatsen bevestigen; hoe je je
      aanmeldt (tickets of donatie, zie de betaalplugin); organisatie en
      contact op de site; foto's met toestemming; teksten in Frans, Duits en
      Bulgaars laten nalezen; daarna `noindex` eraf.
      - [ ] Titel en beschrijving van een evenement per taal (nu Engels).
      - [ ] Kleur van de kaartpunten uit het thema.
- [ ] **pi-utrecht.nl** (`sites/pi`): **live sinds 11-12-2026** op de VPS
      (uitgerold, DNS om, Caddy-blokken aan, HTTPS; nog `noindex`). Open:
      SMTP voor het contactformulier (`PI_SMTP_*`, `PI_MAIL_FROM`,
      `PI_CONTACT_TO`), teksten nalopen (o.a. de Engelse vertaling) en dan
      `noindex` eraf; in de DNS `webmail.pi-utrecht.nl` op
      `mail.pi-utrecht.nl` zetten (de CNAME wees naar de apex, nu de VPS).
      Daarna pi.markwestbroek.nl laten doorsturen en het WordPress opruimen.
      - [ ] Ontwerpsessie logo: de triple yin-yang van de oude site staat
            nagetekend in `sites/pi/ontwerp/` (zwart en in de sitekleuren).
            Het symbool hoort bij het merk Postural Integration® (zie het
            PIASA-logo); eerst bij ICPIT navragen of het vrij te gebruiken is.
      - [ ] Geboortemaanden in de admin bij `{{leeftijd:…}}` op *Over mij*
            (in de repo staan alleen geschatte jaren).

- [ ] **Omnium-site live zetten** (11-10-2026): de site staat op
      omnium.imprint-engine.nl (noindex). Voor livegang: teksten bijstellen,
      plaatshouders invullen (geschiedenis, Paratmos, Mark,
      contact), de formatentabel en de statussen "te controleren" nalopen,
      eventueel een link naar een publieke Studio. AI via Fundament: pas
      linken (https://docs.fundament.projects.digilab.network/) als vaststaat
      dat Omnium hun lokale LLM mag gebruiken. Bij livegang: `robots` in
      `sites/omnium/src/app/layout.tsx` weg en een eigen domein kiezen.

- [ ] **Flaky render-tests: "Invalid hook call"** (2-12-2026): twee keer
      faalde de eerste `npm run verify` na een wijziging met een reeks
      `Invalid hook call` / `Cannot read properties of null (reading
      'useContext'|'useState')` in render-tests die er niets mee te maken
      hadden (musicbrain: album, tabs, mermaid, toc, planning, …; imprint:
      widgetcatalogus), via `next/link` en de client-islands. Direct opnieuw
      draaien gaf groen, zonder codewijziging. Beide keren draaide tegelijk
      `next dev` van musicbrain op poort 3000; eerder kwam dezelfde fout ook
      toen de tests met de verkeerde runner (vitest) werden gestart. Te
      onderzoeken: tsx-compilecache na een wijziging, twee React-kopieën
      (`npm ls react react-dom`), en of het zonder draaiende dev-server
      ook gebeurt. Doel: reproduceerbaar maken of uitsluiten, zodat een
      rode CI te vertrouwen blijft.

- [ ] **Resterende `npm audit`-meldingen** (29-09-2026, na de security-updates):
      `esbuild` ≤0.24 via `@esbuild-kit` onder `drizzle-kit` (alleen dev/migraties;
      `--force` zou drizzle-kit naar 0.18 downgraden) en `lodash-es` via `mermaid`
      (draait in de browser op diagrammen die redacteuren zelf schrijven). Opnieuw
      bekijken bij een nieuwe drizzle-kit of mermaid.

- [x] ~~**Deploy naar Plesk**~~ — live op https://musicbrain.nl sinds juli 2026;
      update-flow bewezen bij 0.9.0 (pull → gericht bijseeden → rebuild →
      `npm run smoke`). Servercommando's zonder SSH via Scheduled Tasks
      (patroon in de README).
- [x] ~~**CI**~~ — gedaan in 0.10.0: GitHub Actions draait typecheck + lint +
      build (file-store, geen DB) bij elke push/PR.
- [x] ~~**Deploy-inrichting VPS**~~ — september 2026: Dockerfile + `deploy/vps/`
      (compose, `deploy.sh`, `backup.sh`, Caddy-blok), lokaal getest voor beide
      sites; zie [deploy-vps.md](deploy-vps.md). **Imprint-site live** sinds
      19 september op https://imprint.musicbrain.nl (tijdelijk adres, noindex).
- [x] ~~**imprint-engine.nl aanzetten**~~ — live sinds 19 september 2026;
      `www` en `imprint.musicbrain.nl` sturen door.
- [x] ~~**Cron voor `backup.sh` + NAS-pull**~~ — cron sinds 19 september
      (03:15 UTC); sinds 21 september haalt de NAS elke dag om 06:00 op
      (`Pool1/backup/vps1/imprint`, alleen-lezen sleutel via `rrsync`, getest).
      Nog open op de NAS: een snapshot-taak voor de lange historie, want de VPS
      bewaart maar 3 dagen. Eerder: de Rsync-pull door de NAS, samen met die van
      Omnium. Stappen in [deploy-vps.md](deploy-vps.md) §Backups en in het
      Bitemporal-repo `docs/plans/2026-09-20 NAS haalt de VPS-backups op`.
      `backup.sh` neemt sinds 21 september ook `volksgebouw_data` en
      `psycholog_data` mee (volume + `.env` per site; regel `EXTRA` in het
      script), dus alle vijf de sites zitten in de nachtelijke backup. _(XS)_
- [x] ~~**De andere twee Quickhost-sites naar de VPS**~~ — 21 september 2026:
      **volksgebouwzeist.nl** (Next 14, agenda uit Google Calendar,
      contactformulier via de Quickhost-relay; de open schrijfkant van
      `/api/events` is dichtgezet) en **psycholog.pi-utrecht.nl** (Next 14,
      PL/NL/EN, eigen mini-CMS dat naar GitHub commit). Elk repo heeft nu een
      `Dockerfile` + `deploy/vps/` met README; de VPS heeft per privé-repo een
      alleen-lezen deploy-key. Nog open daar: de uploads van
      psycholog.pi-utrecht.nl van Plesk halen (staan nergens anders, dus de
      `/d/<uuid>`-links werken nog niet), de klassieke GitHub-token vervangen
      door de fine-grained `ewa-site-PAT`, en een Action voor automatisch
      deployen. Een migratie van die twee náár Imprint is een aparte afweging:
      wat Imprint daarvoor mist is meertaligheid in de admin (psycholog), een
      agendawidget en formulieren met mail (volksgebouw), en een
      mediabibliotheek met kiezer — zie §1, §2 en §5.
- [x] ~~**MusicBrain naar de VPS**~~ — 19 september 2026: lokaal + live-
      bewerkingen samengevoegd, naar Postgres gekopieerd, DNS om; smoke groen.
      Verslag in [deploy-vps.md](deploy-vps.md).
- [x] **Members-wiki geeft 500 in productie** (september 2026, Fase 3
      stap 3) — beperkte wiki's en pagina's renderen onder `/members/…`
      (`force-dynamic`); de statische catch-all leest geen cookies meer.
- [ ] **Opruimen na de verhuizing** — de Plesk-deploywebhook op GitHub
      verwijderen (hook 655391019, naar `cordelia.exsilia.net`); het
      `MUSICBRAIN_GITHUB_WEBHOOK_SECRET` op de VPS is een testwaarde: echte
      waarde uit Plesk overnemen als er een release-webhook naar
      `/api/webhooks/github` wijst; README §"Deploy naar Plesk" en
      overdracht.md §3 inkorten. _(S)_ — **19 september:** Plesk-webhook
      verwijderd; er wijst geen release-webhook naar musicbrain.nl en de
      site-config heeft geen `releaseSources`, dus het secret is leeg
      gemaakt (de route antwoordt 503 "webhook disabled"). Quickhost blijft
      (all-in hostingpakket): DNS, mail en `editor.musicbrain.nl` staan daar.
      Rest: README/overdracht inkorten.
- [ ] **Volgorde van `listPages` is niet deterministisch** — pagina's met
      dezelfde (of geen) `publishedAt` komen in database-volgorde terug; die
      verschilt tussen MariaDB en Postgres bij reads met `asOf` (gezien bij de
      kopie-controle). Tie-break op slug in `db-store-base.ts`; let op de
      golden-HTML-tests. _(XS)_
- [ ] **`npm run backup` schrijft verschoven tijden** — het leest met kale
      mysql2, die DATETIME als lokale tijd interpreteert, terwijl drizzle er
      UTC in zet. De ISO-tijden in `content_items.jsonl` liggen dus de
      tijdzone van de server ernaast; terugzetten op dezelfde machine heft dat
      op, elders niet. Fix: `dateStrings: true` en als UTC lezen, zoals
      `copy-mariadb-to-pg.ts`. _(XS)_
- [ ] **`npm run backup` en `assets:gc` op Postgres** — beide zijn nog
      MariaDB-only (`mysql2` rechtstreeks). Op de VPS vangt `backup.sh`
      (pg_dump) de backup op; `assets:gc` heeft nog geen vervanger. _(S)_
- [ ] **Image bouwen zonder database (CI/registry)** — kan zodra de publieke
      routes niet meer bij de build prerenderen maar bij het eerste verzoek
      (lege `generateStaticParams` + ISR); dan is de image
      omgevingsonafhankelijk en kan GitHub Actions hem bouwen. _(M)_
- [ ] **Seed triggert revalidatie** — `db:seed` schrijft rechtstreeks in de
      DB en leegt de Next-cache niet; geseede content verschijnt pas na een
      rebuild óf een willekeurige admin-save (juli 2026 live gebleken bij de
      "open brain"-uitrol: build vóór seed = oude content in de statische
      pagina's). Seed zou na afloop de revalidate-hook moeten aanroepen, dan
      is de volgorde niet meer belangrijk. _(S)_
- [ ] **Mail configureerbaar per instantie** — plan en keuze staan in
      [design/mail.md](design/mail.md) (19 september 2026: eerst de
      SMTP-relay van Quickhost, later een transactionele dienst). Kort: een
      `mail`-blok in
      `imprint.config.ts` (SMTP-host/poort/credentials uit de omgeving,
      afzender per site) met één `sendMail()` in de engine; geen mail
      geconfigureerd = functies die mail nodig hebben nette melding. Eerste
      gebruikers: wachtwoord-vergeten/magic-link (§2) en admin-mededelingen
      (nieuwe gebruiker aangemaakt, ingest-fout, backup mislukt, wekelijkse
      samenvatting).
      **De route is bewezen** (21 september 2026, contactformulier van
      volksgebouwzeist.nl op de VPS): Quickhost als relay, met
      `mail.<domein>:465` (SSL) en een mailbox van het domein. Onthoud van die
      exercitie: 587/STARTTLS weigert altijd (`454 … generic failure`, dezelfde
      melding als bij een niet-bestaande mailbox), en **niet** het kale domein
      als host nemen — Plesk noemt dat in "Mail Client Setup", maar dat A-record
      wijst na de verhuizing naar de VPS; `mail.<domein>` is ook de enige naam
      met een passend certificaat. Details in [design/mail.md](design/mail.md).
      Bouwen kan wachten tot §2 (wachtwoord vergeten) opgepakt wordt; dat is de
      eerste functie die mail nodig heeft. _(vraag van Mark, september 2026; M)_
- [x] ~~**Backups**~~ — gedaan in 0.11.0: `npm run backup` (hele bitemporale
      historie + users + assets, retentie 14, Node-only dus Plesk-Scheduled-
      Task-klaar); zie [backups.md](backups.md). Nog te doen: de dagelijkse
      taak aanmaken op Plesk + af en toe een backup van de server halen.
- [x] ~~**markwestbroek.nl live zetten**~~ — live sinds 15 november 2026
      (VPS, poort 3800; contactformulier getest via `noreply@markwestbroek.nl`).
- [ ] **paratmos.nl afmaken en live zetten** — `sites/paratmos` staat (v1:
      pagina's, blog, kennisbank, begrippen; lokaal op poort 3900). Nog te
      doen: Mark loopt de conceptteksten na (cases KVK en Common Ground,
      diensten, de eerste blogpost); bedrijfsgegevens (KvK, btw) en een
      privacyverklaring; de kernpagina over het bitemporele axioma in de
      kennisbank. De VPS-kant staat klaar in de repo (service, Caddy-blok met
      doorverwijzingen van de oude WordPress-adressen, runbook "paratmos.nl"
      in deploy-vps.md). **Live op https://paratmos.nl sinds 26-11** (DNS om,
      nieuw.paratmos.nl stuurt door); WordPress gekloond naar
      `oud.paratmos.nl` (certificaat daar nog niet actief, ligt bij Exsilia).
      Nog: `noindex` eraf zodra de teksten zijn nagelopen. Uitgerold op de VPS
      (loopback 3900) op 20-11; Engels onder `/en` erbij (stap D). Nog: de
      Engelse teksten zijn een concept-vertaling van de Nederlandse door
      Claude, niet de WPML-tekst van de oude Engelse pagina (die ging over de
      "holy trinity of enterprise modelling" met een eigen plaatje: Mark kan
      daar stukken uit overnemen). De Engelse pagina's wachten
      op meertaligheid in de engine.
- [ ] **Vindbaarheid voor blog en kennisbank** — RSS-feed voor
      `plugin-blog`-posts (nu alleen MusicBrain, uit pagina's), Open
      Graph-gegevens per post en wikipagina (titel, samenvatting, beeld) zodat
      een gedeelde link op LinkedIn een voorvertoning krijgt, en de
      sitemap. Nodig vóór paratmos.nl posts gaat delen. _(W13; M)_
- [ ] **Posts doorzetten naar LinkedIn** — eerst handmatig delen met een
      goede voorvertoning (zie hierboven); automatisch plaatsen vraagt een
      LinkedIn-app met OAuth en loont pas bij regelmatig publiceren. _(L)_
- [ ] **markwestbroek.nl afmaken** — `noindex` is eraf (december 2026, de
      site is goed genoeg); nog `[aanvullen]` in de tabel op `/woonwagen`
      invullen of weghalen; later modules
      "Te koop", Antonio en muziek (SoundCloud-account onbereikbaar). De
      woonwagenpagina's komen voorlopig uit de JSON in de repo (alleen die twee
      pagina's via de store bijwerken, geen volledige seed).
- [ ] **Meertaligheid in de engine** (november 2026, voor IMPRINT-CORE) —
      `Locale` is sinds 20-11 een vrije taalcode en een site heeft een
      basistaal (stap A van [meertaligheid.md](design/meertaligheid.md)),
      maar `<html lang>` is nog sitebreed. markwestbroek.nl lost het nu lokaal op (vertaling als
      subpagina `woonwagen/pl`, `lang` op de inhoud via `pageLang`, contactwidget
      met `taal`); in de engine horen: meer locales, `lang` per pagina,
      `hreflang`-koppeling tussen vertalingen en vertaalbare widgetteksten.

---

## 7. Open beslissingen (vragen aan Mark)

- [x] ~~**Taaltraining als imprint?**~~ — besloten en gebouwd (12-11): een
      eigen site `sites/taal` met `plugin-taal`; de opnamen gaan via de
      AssetStore en de les onthoudt hun adressen. Ontwerp in
      [design/taaltraining](design/taaltraining/README.md).
- [ ] **Taaltraining afmaken** (`sites/taal`, 12-11):
      - [x] ~~Uitrollen~~ — live op https://taal.imprint-engine.nl (12-11,
            VPS-poort 3700, bucket `imprint-taal`).
      - [ ] De Caddyfile in het Bitemporal-repo bijwerken met het blok van
            `taal` (de live Caddyfile heeft het al).
      - [ ] Azure-sleutel in `.env` op de VPS (`TAAL_AZURE_TTS_KEY`), dan
            `SITES=taal ./deploy.sh` en per les *Genereer*. De echte aanroep en de stemmen
            (`nl-NL-FennaNeural`) zijn nog niet tegen Azure getest, alleen
            tegen een nagebootste dienst.
      - [ ] De Poolse teksten laten nalezen door iemand die Pools spreekt
            (`plugin-taal/src/i18n.ts`, het menu, de pagina *O metodzie*).
            Tot dan staat de site op noindex.
      - [x] ~~De rest van het lesplan~~ — 45 lessen in zes fasen (13-11),
            met *situatie* en *Zag je dat?* per les.
      - [ ] De 40 nieuwe lessen laten nalezen: het Nederlands door Mark, het
            Pools door iemand die Pools spreekt. Ze zijn geschreven door
            Claude en alleen op vorm gecontroleerd (`check:lessen`).
      - [x] ~~Nederlands vanuit het Engels~~ — `/en`, alle 45 lessen en de
            grammatica met Engels, eigen startpagina en menu (20-11).
      - [ ] Het Engels laten nalezen (geschreven door Claude, alleen op vorm
            gecontroleerd). Twijfelgevallen van de vertalers: *(polite)* ook
            bij een antwoord met alleen *alstublieft*; *gemeente* = "the
            town hall"; les 24 "What did you say?" voor *Wat zeg je?*; les 33
            *zeg* "What is cheaper?" rekent "Welke fiets is goedkoper?" niet
            goed; datums in les 38 zijn dag-maand (Amerikaanse lezer).
      - [ ] Les 43: de brok *tot zo* staat niet in de dialoog (daar: *Tot
            straks!*). **S**
      - [x] ~~Pools voor Nederlandstaligen~~ — `/nl/polski`, ingang `/nl`:
            45 lessen en 31 grammatica-onderwerpen (20-11).
      - [ ] jezyk.imprint-engine.nl: A-record (bij de DNS-beheerder), het
            Caddy-blok uit de snippet, en de Poolse opnamen maken in de
            admin (Taal → Audio). **S**
      - [ ] De Poolse cursus laten nalezen door iemand die Pools spreekt.
            Geschreven en daarna proefgelezen door Claude; de vormen in de
            tabellen zijn stuk voor stuk nagelopen, de natuurlijkheid van
            de zinnen niet door een mens. Bekende vereenvoudigingen in de
            grammatica: 2–4 bij mannen (*dwóch braci*), genitief meervoud
            van zachte stammen, locatief op *-ech* (*we Włoszech*), *żaden*.
            Twijfels over toon: *ciasto z serem* (liever *sernik*), *Tu nie
            ma* zonder *ich*, *do czwartej* voor een kantoor.
      - [x] ~~Pools: *Zoek een woord*~~ — geslacht en naamvallen, aspect met
            partner en vormen, uit Wiktionary (20-11).
      - [x] ~~Hindi voor Nederlandstaligen, fase 0~~ — `/nl/hindi`, ingang
            `/hindi`: 10 lessen en 11 grammatica-onderwerpen, romanisering
            onder elke Hindi-tekst, typen in Latijnse letters (10-12).
      - [x] ~~bhasha.imprint-engine.nl: A-record en Caddy-blok~~ (live 10-12).
      - [ ] Hindi-opnamen maken in de admin (Taal → Audio, stem
            `hi-IN-SwaraNeural`); kost Azure-tegoed, Marks keuze. **S**
      - [x] ~~Hindi: fase 1 en *Zoek een woord*~~ — lessen 11–20 met negen
            nieuwe grammatica-onderwerpen (tijden, *kā/kī/ke*, verbogen vorm,
            *kunnen*, **को**, **ने**); woordenlijst van ≈1500 zelfstandige
            naamwoorden en 300 werkwoorden uit Wiktionary, te zoeken in
            Devanagari en Latijnse letters (10-12).
      - [ ] Hindi: de lessen laten nalezen door iemand die Hindi spreekt,
            vóór de cursus openbaar wordt. Geschreven door Claude; de
            romanisering is machinaal en op 190 teksten met de hand
            nagelopen. Bewuste keuzes: overal *āp*; Engelse leenwoorden waar
            ze gewoon zijn (*frī*, *plīz*, *sṭeśan*); *dāyeṁ/bāyeṁ* met *y*.
            Twijfels uit fase 1: vrouwen in het meervoud met **हम … घूमे /
            बैठे** (spreektaal) tegenover **हम करती हैं** in de grammatica;
            **बैग** mannelijk; **हेलो**; afdingen met **… में दीजिए न**;
            **खाना बनाना आता है**; **मैं कल नहीं आ पाया**. Uit fase 2:
            **दीदी** tegen Eva; **जूस दो न**; **मैंने अभी खाना खा लिया**
            (vóór de voltooide tijd); **पीनी चाहिए** tegenover **पीना
            चाहिए**; **इसकी क्या ज़रूरत थी!**; **हम आगरा गए थे** voor 'zijn
            geweest'; **दिवाली पर बारिश नहीं होती**; **अगर** met toekomende
            tijd én aanvoegende wijs. Uit fase 3: Rahul met **वह**/**उसने**
            in plaats van beleefd **वे**/**उन्होंने** (les 35); **ठंड लग रही
            है**; **टिकट** mannelijk; **दवा लेने के बाद एक घंटे तक**; **जो
            मीठा खाता है, वह ख़ुश रहता है** (verzonnen spreuk); **जो मिठाई
            बची है, वह उसे दे दूँ?**; **फ़ोटो** en **पैंट** vrouwelijk,
            **ब्लाउज़** mannelijk; **अगर आप … आतीं, तो … खातीं**. Uit fase 4:
            **बोलती रहिए** tegen een vrouw tegenover **बोलते रहिए**; **खेलने
            दो** van een kind tegen zijn moeder; **उसका मैच अभी शुरू हुआ था**;
            **उनसे मेरा नमस्ते कहिए** (of **प्रणाम**); Rahul vanaf les 47
            met **वे**, in les 35 nog **वह**; **तू आ जा, पक्का!**; **बस भूख
            लेकर आइए!**; **अब आप जयपुर की ही हैं**.
      - [x] ~~Hindi: fase 2~~ — lessen 21–30 (gebiedende wijs bij **तुम**,
            *chāhie* met infinitief, moeten, *-kar*, samengestelde
            werkwoorden, **वाला**, vergelijken, voltooide tijd, aanvoegende
            wijs, **अगर … तो**), met hun grammatica (11-12).
      - [x] ~~Hindi: fase 3~~ — lessen 31–40 (**लगना**, **मिलना**, vroeger,
            **के बाद**/**से पहले**, **कि**, **जो … वह**, **चुकना**, lijdende
            vorm, laten doen, onwerkelijk **अगर … होता**), met hun grammatica
            (11-12).
      - [x] ~~Hindi: fase 4~~ — lessen 41–50 (**करते हुए**, **बैठा हुआ**,
            **-ने लगना**, **-ने देना**, **करते रहना**, beleefd meervoud,
            **अपना**, **तू** en spreektaal, **चाहना कि**/**ताकि**,
            partikels), met hun grammatica (24-12).
      - [ ] Hindi: verder dan fase 4 (leesteksten, **-ने वाला** als bijzin,
            gezegden, getallen boven 100 en data), bijvoeglijke naamwoorden
            in de woordenlijst. **M**
      - [x] ~~Punjabi voor Nederlandstaligen, fase 0~~ — `/nl/punjabi`,
            ingang `/punjabi`: 10 lessen en 11 grammatica-onderwerpen in het
            Gurmukhi, romanisering met een tabel per schrift (24-12).
      - [ ] Punjabi: laten nalezen door iemand die Punjabi spreekt, vóór de
            cursus openbaar wordt. Geschreven door Claude, en minder zeker
            dan het Hindi. De romanisering toont de tonen niet. Twijfels uit fase 0:
            **ਭਾਜੀ** als aanspreekvorm (Amritsar; elders **ਵੀਰ ਜੀ**); **ਅੰਬ
            ਕਿੰਨੇ ਦਾ ਹੈ?**; **ਖੰਡ** tegenover **ਚੀਨੀ**; **ਦੁਬਾਰਾ ਬੋਲੋ ਜੀ**;
            **ਇਹ ਲਓ** (spreektaal **ਆਹ ਲਓ**); geschreven **ਹਨ** tegenover
            gesproken **ਨੇ**; **ਚਾਹ ਪੀਂਦੇ ਹਾਂ** als voorstel en **ਕੱਲ੍ਹ ਮਿਲਦੇ
            ਹਾਂ**; **ਖਾਣਾ ਬਹੁਤ ਸੁਆਦ ਹੈ**; **ਪਤਨੀ**; de spelling van 11–19;
            de beschrijving van de tonen in Nederlandse letters.
      - [x] ~~Punjabi: eigen hostnaam~~ — `boli.imprint-engine.nl`
            (A-record en Caddy-blok dat `/` naar `/punjabi` herschrijft).
      - [ ] Punjabi: opnamen (stem `pa-IN-VaaniNeural`, kost Azure-tegoed), fase 1,
            en een woordzoeker (Wiktionary heeft weinig Punjabi). **M**
      - [x] ~~Hindi: plaatjes bij de woorden~~ — 217 woorden, op de
            CLDR-naam in het Hindi plus ≈150 met de hand (10-12).
      - [ ] Poolse woordenlijst: Nederlandse betekenis in plaats van de
            Engelse van Wiktionary; bijvoeglijke naamwoorden erbij; de lijst
            laten nalopen (staartje met namen en straattaal uit de
            ondertitels; `sie` alleen met de hand). De pagina is ≈170 KB
            gecomprimeerd: eventueel de lijst apart laden. **M**
      - [ ] Pools: *zeg* testen met de Poolse spraakherkenning van de
            browser (pl-PL), en of *orden* niet te vaak een tweede goede
            volgorde heeft (Poolse woordvolgorde is vrij). **S**
      - [x] ~~Afbeeldingen bij *Zoek een woord*~~ — Fluent Emoji bij de
            concrete woorden, beide talen (20-11).
      - [ ] Plaatjes ook in de lessen: bij de brokken, en *kies* met
            plaatjes voor wie zonder vertaling leert. **M**
      - [ ] De ombouw-opdracht staat in het Nederlands, en in fase 0 ook de
            vraag bij *kies*; een beginner leest dat nog niet. Per steuntaal
            een vertaling in de les. **S**
      - [x] ~~Poolse vormen alleen mannelijk~~ — keuze *on/ona* in de
            browser, `Pracował{em|am}` in de les (13-11).
      - [x] ~~Optioneel aanmelden, deel 1~~ — voortgang en de on/ona-keuze
            per lid in het account (`member_values`), 13-11.
      - [x] ~~Optioneel aanmelden, deel 2~~ — account onder
            `/<ui>/account` (registreren, inloggen, wachtwoord vergeten,
            zelf verwijderen), privacypagina; uitloggen wist de lokale stand
            (13-11).
      - [ ] De Poolse teksten van de accountpagina's, de mails en de
            privacytekst laten nalezen.
      - [x] ~~Voorpagina~~ — store-pagina `home` met de widget `verder`;
            contactformulier en privacy in de voet (13-11).
      - [ ] De fasekaarten op de voorpagina zijn vaste tekst; als de fasen een
            naam krijgen, kan een widget ze uit de lessen halen.
      - [ ] Een eigen afzenderadres voor de taalsite (nu het postvak van
            Common Ground, als dat wordt hergebruikt).
      - [x] ~~Grammatica als naslagwerk, deel 1~~ — contenttype `grammatica`,
            `/<ui>/<pakket>/grammatica`, link vanuit de les, vet om te horen;
            de tegenwoordige tijd en de lidwoorden (15-11).
      - [x] ~~Grammatica, deel 2~~ — 19 onderwerpen erbij (21 in totaal),
            43 lessen gelinkt (16-11).
      - [ ] Grammatica: links tussen onderwerpen (nu noemt een onderwerp een
            ander alleen bij naam, cursief). **S**
      - [ ] De grammatica laten nalezen (Nederlands door Mark, Pools door
            iemand die Pools spreekt). Twijfelgevallen van de schrijvers:
            Poolse termen *czas przeszły prosty/złożony*, „przejdźmy na ty”
            voor *zeg maar je*, „Klucz leży na nim”, *w pracy* = *op het
            werk*; Nederlands: *dus* met gewone volgorde (ook *dus ben ik*
            kan), *er* + getal vereenvoudigd.
      - [x] ~~Woord opzoeken~~ — `/pl/nederlands/woorden`: lidwoord,
            meervoud, werkwoordsvormen met hebben/zijn; 2450 woorden tot
            ongeveer B1 (15-11).
      - [ ] Woord opzoeken: een steekproef van de lijst nakijken (Mark).
            Vooral het hulpwerkwoord: Wiktionary geeft niet altijd beide
            (*lopen*), de lijst `hulp` vult aan. De frequentie komt uit
            filmondertitels, dus misdaadwoorden staan hoger dan in het
            dagelijks leven.
      - [ ] Woord opzoeken in het Pools ("dom" → het huis): de Poolse
            Wiktionary heeft Nederlandse woorden met Poolse betekenis; nagaan
            of die als JSON te krijgen is. **M**
      - [ ] Brede tabellen op de telefoon: de eerste kolom ("wij / jullie /
            zij") breekt over drie regels. Kleiner lettertype of liggende
            scroll voor tabellen. **S**
      - [ ] Accounts die nooit bevestigd zijn na een tijd opruimen. **S**
      - [ ] Wie zonder uit te loggen op één browser van account wisselt,
            neemt de lokale voortgang van de vorige mee. **S**
      - [ ] Fasen een naam geven op het overzicht (nu "Etap 0" … "Etap 5"). **S**
      - [ ] Oefeningen zonder steuntaal (Nederlands leren in het Nederlands):
            nu blijven alleen *kies* en *orden* over. Varianten met plaatjes
            of een omschrijving. **M**
      - [ ] *Zeg* testen op iOS Safari en in Firefox (daar hoort de
            zelfbeoordeling te verschijnen).
      - [ ] Een formulier voor dialoog en oefeningen; nu zijn dat JSON-vakken
            in het lesformulier. **M**
      - [ ] De site slaat haar inhoud op als `en`. De basistaal per site
            bestaat sinds 20-11 ([meertaligheid.md](design/meertaligheid.md),
            stap A), maar de taaltraining gaat als laatste over (§5 en §7 E
            daar). `<html lang>` volgt de lezer al per adres (24-12): `nl`
            op bhasha en jezyk, `en` op `/en`, `pl` op `/`.
      - [ ] Eigen domeinen (langzaammaarzeker.nl, powolialedoprzodu.pl): per
            domein een standaardpakket. Nu kiest de siteconfig het pakket.
      - [ ] Voortgang per gebruiker in plaats van per browser; uitspraak met
            score per klank (Azure Pronunciation Assessment).

- [ ] **Common Ground-showcase afmaken** (`sites/commonground`, 30-09):
      - [x] ~~DNS + Caddy~~ — live op https://commonground.imprint-engine.nl
            (30-09, VPS-poort 3400).
      - [ ] Nieuws, agenda, blogs en termen meenemen (313/322/291/124 publiek);
            de overzichtsblokken zijn nu callouts met een knop naar Pleio.
      - [ ] Afbeeldingen en bestanden naar de beeldbibliotheek i.p.v. linken
            naar commonground.nl.
      - [ ] Rij-achtergrondkleur (Pleio `backgroundColor` per rij) als optie in
            `LayoutRowSchema`; nu wordt een gekleurd tekstblok een callout.
      - [ ] Lettertype: Rijksoverheid Sans is voorbehouden aan de Rijksoverheid;
            nu Source Sans 3. Navragen wat Common Ground mag.
      - [ ] Redirects van Pleio-URL's (`/page/view/<guid>/<slug>`) naar de slug.
      - [ ] Echte avatarfoto (ledenprofiel) en mededelingen (communities §4.4).
      - [x] ~~Wiki en termen~~ — geïmporteerd (30-09): wiki via plugin-wiki,
            termen via de nieuwe plugin-glossary; crosslinks omgezet.
      - [x] ~~Wiki-boom dubbel + niet inklapbaar~~ — een map met een gelijknamige
            pagina linkt daar nu zelf naar; de boom klapt in (30-09).
      - [ ] Kortere wiki-slugs (nu `wiki-<titel>` per niveau in de URL).
      - [x] ~~G0 groepen~~ — plugin-groups: 41 communities, 8 groepswiki's,
            groepspagina's, `/groups` (30-09).
      - [x] ~~G1 leden~~ — registreren met e-mail + wachtwoord en
            bevestigingsmail, lidmaatschap als tabel, open/op aanvraag,
            beheerpagina, uitnodigingslinks (01-10).
      - [x] ~~Wachtwoord vergeten~~ — `/account/forgot` + `/account/reset` (01-10).
      - [ ] G1b: **passkeys** (WebAuthn) naast het wachtwoord; sessies intrekbaar.
      - [ ] G1c: IdP (Zitadel) met LinkedIn/Google (communities §5).
      - [x] ~~Ledenlijst per groep zichtbaar voor leden; "Jouw
            communities" op het overzicht~~ (02-10).
      - [ ] Gebruikersnaam → weergavenaam en avatarfoto.
      - [ ] Matching op de Pleio-export bij het inwisselen van een
            uitnodiging (communities §4.1a, stap 3).
      - [x] ~~G2 drie niveaus~~ — `access: group:<slug>`, groepen in het
            subject, PDP-regel, keuzelijst in de admin, `/members` op de
            showcase (01-10).
      - [ ] G2b: groepsinhoud ook in de lijsten voor leden: de wiki-boom
            en de pagina-links op de groepspagina tonen op de statische
            pagina alleen het openbare (berichten, evenementen en de
            ledenlijst gaan al via een eiland). Speelt pas met niet-openbare
            wiki's en pagina's (de besloten test); media per groep; een
            widget "jouw communities" voor de startpagina.
      - [ ] De OpenFTV-sidecar (fase 3 §4) moet het `groups`-attribuut en
            `group:<slug>` ook kennen zodra die de in-process PDP vervangt.
      - [x] ~~Blogs~~ — plugin-blog, 254 publieke berichten geïmporteerd (01-10).
      - [x] ~~Agenda (a)~~ — plugin-events, 315 publieke evenementen (01-10).
      - [x] ~~Agenda (b)~~ — aanmelden (komt/misschien/komt niet), teller,
            maximum, organisatorlijst met mailto (01-10).
      - [ ] Agenda (c): aanmeldingen automatisch opruimen na afloop (de
            privacytekst belooft dat), welkomstmail bij aanmelden, aanmelden
            zonder account en QR-toegang (Pleio-opties), de organisatie als
            account i.p.v. tekst.
      - [ ] Agenda: dagelijkse herbouw (of ISR met tijd) zodat "komend" op
            statische pagina's niet veroudert; herhalingen uitrollen (nu is
            `repeat` tekst: na de eerste keer staat een reeks bij "Eerder";
            de demo-Tuindag heeft hetzelfde).
      - [x] ~~Statusupdates~~ — als `post` met `kind: update`, 135 publieke per
            groep geïmporteerd (01-10). Mark's export (172) is deels anders
            dan de API; de 6 groepsgebonden wachten op de besloten test.
      - [x] ~~Nieuws~~ — `post` met `kind: news`, 312 publieke geïmporteerd;
            "Uitgelicht nieuws" en de feeds zijn de posts-widget (01-10).
      - [x] ~~G3a: leden schrijven zelf~~ — update of blog vanaf de
            groepspagina, eigen verwijderen, beheerder verwijdert (01-10).
      - [x] ~~Eigen bericht bewerken~~ — "bewerken" op de groepspagina (01-10).
      - [x] ~~G3a+: bewerken op de berichtpagina, beeld bij een bericht,
            rijke editor~~ (02-10).
      - [x] ~~G3a+: leden plannen evenementen in hun groep~~ (02-10).
      - [ ] G3a+: beelden die nergens meer gebruikt worden opruimen
            (`assets:gc`); een beeld en de rijke editor ook bij een
            evenement.
      - [x] ~~G3b stap 1: reacties~~ — annotaties onder berichten,
            evenementen en wikipagina's (01-10, `plugin-annotations`).
      - [x] ~~G3b stap 2: de kantlijn~~ — ballonnen naast de passage,
            verankeren, wezen (02-10).
      - [ ] G3b stap 3 (`docs/design/annotaties.md` §5): de diff van een
            gewijzigde passage en "de versie van toen" openen; `discussion`
            als post-soort; melden (spam); resource-bodies uit de
            bibliotheek; export als W3C JSON-LD. Verbergen is nu een
            vlag op de reactie; zodra er een reden, beroep of
            moderatiewachtrij bij komt wordt het een annotatie met
            motivation `moderating` (W3C) óp de reactie.
      - [x] ~~G3c stap 1: mededelingen~~ — postvak, bel, de gebeurtenissen
            (02-10).
      - [x] ~~G3c stap 2: de maildigest~~ — dagelijks per lid, voorkeur,
            afmeldlink, `deploy.sh digest` uit cron (02-10).
      - [ ] G3c stap 3: `itemChanged` ook vanuit de generieke admin-save en
            de studio (nu alleen bij `editPost`); aanmelden voor een
            evenement → organisator; per soort mededeling aan/uit.
      - [ ] **G3 groepsinhoud** (§4.3–4.4): `group`-veld op wiki, pagina's,
            termen, planning, media; discussies, reacties, notificaties.
      - [x] ~~Bestanden en beelden waar de inhoud naar linkt~~ — 1.200 naar
            de bibliotheek, links naar `asset:` (02-10,
            `import:pleio-files`).
      - [ ] De overige publieke Pleio-bestanden (`file-export.csv`: 4.896,
            waarvan zo'n 3.700 nergens gelinkt) als bestandenmap per groep;
            groeps- en privébestanden met de besloten test. Wat de
            bibliotheek niet aannam (pptx, mp4; mp4 kan sinds 29-12-2026) linkt nog naar Pleio.
      - [x] ~~Zoeken naar de kern~~ — `ContentTypeDefinition.search`,
            `search()` in content-core, `SearchPage` in runtime-admin (01-10).
      - [ ] Zoeken: een index (Postgres full-text) zodra het volume vraagt;
            MusicBrain en de Imprint-site een `/search`-route geven (één
            bestand, de zoekknop in hun header ontbreekt nog).
      - [ ] Term-herkenning in lopende tekst (communities §4.7), op plugin-glossary.
      - [ ] Leden meenemen via een uitnodiging vanuit Pleio (communities §4.1a):
            uitnodigingsroute per groep, e-mailverificatie, rol herstellen door
            te matchen op de export (alleen als matchlijst, daarna weg). Na
            zelf registreren + groepen.
      - [ ] Portfolio als widget i.p.v. het iframe: tabel + detail uit een
            databron met een tabeldefinitie (de "Weergave" van Omnium als
            widget); zie het antwoord aan Mark van 30-09.
- [x] ~~Statistieken: zoekopdrachten en bezoek~~ (05-10, kern +
      GoAccess). Open: MusicBrain en de Imprint-site hebben nog geen
      zoekpagina, dus daar alleen bezoek; een export (CSV) van de
      zoektermen; Umami of Matomo als CG dashboards wil zoals in Pleio.
- [ ] **Patch-pool** (MusicBrain `doc/plans/patch-pool.md`): stap 1 en 3
      gebouwd (02-10). Open: stap 4 gesprek onder een patch — `patch` als
      annotatiedoel zodra MusicBrain leden heeft; "antwoord met patch";
      taglijsten klank/techniek/stemmen aanmaken; de take-widget op het
      bewerkscherm (nu: luisteren op de patchpagina); rol `contributor` →
      direct naar experimenteel (één PDP-regel); basisset-export voor de
      editor-build.
      - [x] ~~**Een patch bijwerken via de API**~~ (11-10): `PATCH
        /api/patches/<slug>` met de inhoudelijke velden, scope
        `patch:propose`, auteur blijft de eigenaar; dezelfde slug, dus een
        versie erbij en geen `naam-2`. Een inhoudelijke wijziging zet de
        patch terug op `voorstel` (ook vanuit `centraal`), een body die niets
        verandert schrijft niets, CC0 kan niet terug. Géén pool zetten via de
        API — dat bleef moderatie. Open: het basisset-script moet nu eerst
        `GET ?slug=` doen en dan bijwerken in plaats van opnieuw insturen
        (MusicBrain-kant).
      - [ ] **Versies in het moderatiescherm**: een oudere versie kunnen
        terugluisteren (elke versie wijst naar haar eigen asset), en als die
        de moeite blijkt: **afsplitsen** = kopiëren naar een eigen patch met
        eigen slug en `derivedFrom` (de stamboom staat er al), waarna het
        origineel met `restoreVersion` terug naar de staat vóór de wijziging
        gaat. Kopiëren en niet verplaatsen, want historie vervalsen we niet.
        Let op: een kopie erft de `mmb-<id>`-tag, dus het basisset-script moet
        dan op slug matchen in plaats van op tag. _(M)_
- [ ] **Communities, Imprint als alternatief voor Pleio?** Verkenning in
      [design/communities.md](design/communities.md): leden, groepen met drie
      zichtbaarheidsniveaus, discussies, mail, evenementen, bitemporele
      annotaties, term-herkenning en één login (eigen OIDC-IdP). Open vragen
      staan daar in §11.
- [ ] **`image` en `board` samenvoegen?** Beide zijn "afbeelding + punten"; je wilde
      ze voorlopig apart houden omdat de board-kant zich apart kan ontwikkelen
      (pinouts zijn SVG's op de render → beeld-op-beeld).
- [x] ~~**Echte WYSIWYG-markdown?**~~ — gedaan: TipTap (bibliotheek stap 6),
      markdown blijft de opslag, de Markdown-tab blijft.
- [ ] **Postgres of MariaDB?** S11 noemt PostgreSQL; we koersen bewust op MariaDB
      (Plesk). Prima keuze, maar het staat nog als afwijking in de requirements.
- [x] ~~**Relations aanzetten**~~ — gedaan: de default-regels staan aan in de
      dev-DB (op Plesk straks nogmaals via /admin/relations → Load defaults).
