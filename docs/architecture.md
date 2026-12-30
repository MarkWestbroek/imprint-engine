# Imprint — architectuur

Eén publicatie-motor, meerdere merk-sites ("imprints"). Dit document beschrijft
het ontwerp zoals het er staat; de requirements staan in
[website-requirements.md](website-requirements.md) (eisnummers W*/S*/§B/§C
worden in code-comments aangehaald).

De voorgestelde revisie waarin runtime, admin, widgets en plugins werkelijk
site-onafhankelijke engineonderdelen worden staat in
[Revisievoorstel — engine, instanties, widgets en plugins](design/engine-instance-plugin-architectuur.md).
Dat document is normatief voor de gewenste richting, maar nog niet volledig
geïmplementeerd; dit document blijft de beschrijving van de huidige werking.

## 0. Architectuurcontract: vier lagen

Vastgelegd in september 2026 (Fase 0 van het
[revisievoorstel](design/engine-instance-plugin-architectuur.md), volgens de
[opdrachtbrief](design/opdracht-engine-bibliotheek-backend-site.md)). Dit is
het contract waar de extractie in de volgende fasen aan getoetst wordt; de
rest van dit document beschrijft hoe de code er *nu* bij ligt, en die twee
lopen bewust nog uiteen.

| laag | inhoud | staat nu in | mag afhangen van |
|---|---|---|---|
| **Engine** | contentcontracten (zod-schema's, `ContentStore`/`WritableContentStore`, `ContentType`), widget-model, relatieregels, afgeleide domeinlogica, gebruikers/wachtwoordbeleid, renderer, publieke API, admin/studio ("editor-motor") | `packages/content-core` (contracten); `packages/runtime-admin` (renderer, `DefaultView`, `WidgetContext`, layouthelpers, `Markdown`, `WidgetFrame`; sinds Fase 3 stap 4 ook `/admin`: de generieke admin-clientcomponenten, `/forms`: formulierschema's, en `AdminContext`); `content-core/access.ts` (PEP/PDP); API, admin-routes en -actions, sessie, studio-ops en de widget-viewers nog in `sites/musicbrain/src` | niets in `sites/*`; geen concrete site-naam, geen concreet domein |
| **Bibliotheek** | herbruikbare onderdelen die een site *kiest*: widgets (schema + viewer + optioneel editor), plugins (nog geen package), mogelijk basisthema's/presets | `packages/widgets-standard` (39 standaardwidgets: schema's en viewers); MusicBrains domeinwidgets en alle editors nog in `sites/musicbrain/src/widgets/` | de engine-contracten (`WidgetTypeDef`, `ContentStore`), nooit een site |
| **Backend** | opslagimplementaties achter het `ContentStore`-contract: file, MariaDB, Postgres, later het bitemporele register | `file-store.ts`; `db-store-base.ts` (gedeelde semantiek) + `db-store.ts`/`db-schema.ts` (MariaDB) + `db-store.pg.ts`/`db-schema.pg.ts` (Postgres) + `memory-store.ts` (in geheugen, voor tests); keuze via `db.ts` | de engine-contracten (`store.ts`, `schemas.ts`, `widgets.ts`); niemand kent een backend behalve de composition root |
| **Site** ("imprint") | gekozen engineversie + bibliotheekkeuze + backendkeuze + eigen merk (SiteChrome, design-tokens), content, DB, assets, secrets, sessiecookie | `sites/musicbrain`, `sites/imprint`; de composition root is per site `imprint.config.ts` (`defineImprint()`), tot leven gebracht in `src/lib/content.ts` (`createImprint()`) | engine + bibliotheek + precies één backend |

```mermaid
flowchart TB
    subgraph site["Site (per imprint)"]
        ROOT["composition root<br/>imprint.config.ts → createImprint()"]
        CHROME["SiteChrome, globals.css, content/, secrets"]
    end
    subgraph lib["Bibliotheek"]
        WIDG["widgets: registry + viewers + editors"]
        PLUG["plugins (later)"]
    end
    subgraph engine["Engine"]
        EXT["extension-api:<br/>defineImprint / createImprint"]
        CONTRACT["contracten: schemas, ContentStore,<br/>WidgetTypeRegistry, RelationRules"]
        RT["runtime: renderer, publieke API"]
        ADM["admin/studio"]
    end
    subgraph backend["Backend"]
        FILE["FileContentStore"]
        MARIA["DbContentStore (MariaDB)"]
        PG["PgContentStore (Postgres)"]
        BT["bitemporeel register (later)"]
    end

    ROOT --> EXT
    EXT -- "kiest één" --> backend
    EXT --> CONTRACT
    ROOT --> RT
    ROOT --> ADM
    ROOT --> WIDG
    CHROME --> RT
    WIDG --> CONTRACT
    PLUG --> CONTRACT
    RT --> CONTRACT
    ADM --> CONTRACT
    FILE -. implementeert .-> CONTRACT
    MARIA -. implementeert .-> CONTRACT
    PG -. implementeert .-> CONTRACT
    BT -. implementeert .-> CONTRACT
```

Pijlen zijn de *enige* toegestane afhankelijkheden. Concreet:

1. **Site → engine, nooit andersom.** Enginecode bevat geen verwijzing naar
   `musicbrain`, `imprint` of een ander site-id; sitekeuzes komen binnen via
   de composition root (dependency injection), niet via `if (site === …)`.
2. **Engine-contracten kennen geen React of Next.js.** `content-core` blijft
   framework-vrij; renderer en admin (die wél React kennen) horen bij de
   engine maar zijn een aparte laag dáárboven (het toekomstige
   `@imprint/runtime-admin`-package, eerst één package — voorstel §18).
3. **Backend alleen via `ContentStore`.** Site-, admin- en widgetcode praten
   uitsluitend via `ContentStore`/`WritableContentStore` met content; nooit
   met drizzle, SQL of bestanden. Alleen de composition root instantieert een
   backend. Een nieuwe backend = één implementatie van het contract die de
   contractsuite (§8) doorstaat; hij raakt geen paginacode.
4. **Bibliotheek → engine-contracten, nooit een site.** Een widget importeert
   geen site-globaal storebestand en geen SiteChrome; hij krijgt zijn context
   (store, subject) aangereikt. Sinds Fase 2 is dat de `WidgetContext`,
   afgedwongen met een lintregel in de site. Een site kiest widgets **individueel** (de
   registry werkt al per widget); een "bundel" is niet meer dan een
   gemaks-export.
5. **Per site: eigen database, assets, secrets en sessiecookienaam.** Gedeelde
   code, aparte app en database per instantie; geen multitenant admin in deze
   fase (voorstel §18, bevestigd in de opdrachtbrief).
6. **Tijd is een leesparameter van het contract, niet van de backend.**
   `ReadOptions.asOf` is de materiële tijd ("gold op"). Het contract moet
   later ook een formele tijd ("beweerden wij op") als aparte leesparameter
   kunnen dragen zonder site-code te raken, zodat een `BitempContentStore` op
   het bitemporele register inplugbaar blijft. Nu vullen de backends dat
   verschillend in: de DB-store legt `asOf` op **beide** assen, de file-store
   kent alleen valid time (vastgelegd in de karakterisatietests, §8).

### Besluiten (genomen zonder Mark, terug te draaien als hij anders wil)

- **Product/component/release blijven voorlopig in core.** `plugin-catalog`
  komt pas in Fase 5 aan bod, ná Planning en Wiki (de volgorde van het
  voorstel §12); vroeger extraheren geeft nu geen tweede gebruiker.
- **Standaardwidgets zijn individueel kiesbaar** (regel 4); de catalogus van
  MusicBrain is met een test vastgepind zodat verplaatsen niets verandert.
- **Onbekende of uitgeschakelde widget blijft een harde fout** bij lezen én
  opslaan (huidig principe, nu getest). Een placeholder voor beheerders is
  een Fase 6-verfijning, geen contractwijziging.
- **Pluginconfig is code-only** in de composition root. Bewerkbare
  beheerconfig als content (met eigen schema) mag een plugin later zélf
  toevoegen; het contract sluit dat niet uit.
- **Postgres als tweede databasebackend, MariaDB blijft** (opdracht B,
  gerealiseerd — zie §4); het argument "MariaDB omdat shared hosting dat
  biedt" is met de VPS vervallen.
- **Reikwijdte van de bibliotheek** (Mark, september 2026): de bibliotheek
  levert *basisthema's/presets* (design-tokens, een neutrale SiteChrome); de
  site blijft eigenaar van haar merk. Herbruikbaar = bibliotheek, identiteit
  = site.
- **"Bibliotheek" is voorlopig een verzamelnaam** voor `widgets-standard` +
  `plugin-*` (Mark, september 2026); een package-prefix (`packages/library-*`)
  pas als er meer dan twee bibliotheek-packages zijn.

### Composition root (Fase 1, september 2026)

Elke site beschrijft zichzelf één keer in `imprint.config.ts` met
`defineImprint()` uit [`@imprint/extension-api`](../packages/extension-api/src/index.ts):

```ts
export default defineImprint({
  id: "musicbrain",
  store: { databaseUrl: process.env.DATABASE_URL, contentDir: path.join(process.cwd(), "content") },
  widgets: widgetRegistry,                       // de catalogus (configschema's)
  contentTypes: ["page", "menu", "theme"],       // optioneel: welke typen actief zijn (default alle)
  session: { cookie: "imprint_session", hours: 12 },
  assets: { root: process.env.ASSET_ROOT, baseUrl: process.env.ASSET_BASE_URL },
  secrets: { session: process.env.SESSION_SECRET, ingestToken: process.env.INGEST_TOKEN /* … */ },
});
```

`createImprint(config)` in `src/lib/content.ts` maakt daar de levende
instantie van (`ImprintInstance`): `store`, `writableStore` (null in
file-modus), `users` (null in file-modus), `widgets`, `contentTypes`,
`assets`, `session` en `secrets`. Eén instantie per proces per id (cache op `globalThis`, dezelfde
truc als vroeger voor de connection pool). De backend volgt het URL-schema
via `openContentDatabase()`; geen URL = file-store op `contentDir`.

Wat daarmee verschoven is: `auth.ts` haalt cookienaam, sessieduur en de
`UserStore` uit de instantie; `assets.ts` de `FileAssetStore`; `content.ts`
de stores. De 36 modules die `@/lib/content` importeren merken niets — dat
was de eis van Fase 1 ("zonder zichtbaar gedrag te veranderen"). Het package
is bewust framework-vrij: SiteChrome, viewers en editors blijven in de site
tot de renderer- en admin-extractie (Fase 2 en 4) ze een getypeerd slot
geeft.

**Secrets** (`SESSION_SECRET`, `INGEST_TOKEN`, `GITHUB_WEBHOOK_SECRET`,
`PUBLISH_*`) staan in de omgeving, maar alleen `imprint.config.ts` leest ze
(`secrets`); de rest van de site, en straks de gedeelde admin, krijgt ze van
de instantie en kent geen `process.env`. De config valideert ze bewust niet:
een kale checkout moet bouwen, en een ontbrekend secret faalt of schakelt uit
op de plek waar het nodig is (geen sessiesecret = niemand logt in; geen
ingest-token = de schrijf-API staat uit).

**Contenttypen als definities** (ontwerp Fase 5 §3.1). Eén
`ContentTypeDefinition` per type in
[content-types.ts](../packages/content-core/src/content-types.ts): schema,
label, vlaggen (`listable`, `editable`, `ingestable`, `overview`,
`viewable`), menuplek, domein, relatieregels, startwaarden, sleutel en
optioneel het formulierschema. De kern levert zijn typen in
[core-content-types.ts](../packages/content-core/src/core-content-types.ts);
plugins en site voegen de hunne toe. *Beschikbaar* is het
`ContentTypeRegistry` (kern + plugins + site) — de store valideert
schrijfacties ermee, een niet-geregistreerd type wordt geweigerd, bestaande
rijen blijven leesbaar. *Actief*: `contentTypes` in `imprint.config.ts` (de
keuze uit de kerntypen), aangevuld met de typen van elke aangezette plugin en
de eigen definities van de site — wie een plugin aanzet, wil zijn typen —
als `ContentTypeCatalog` over dat register op de instantie. `ContentType` is een
open string (besluit Mark, Fase 5): de compiler kent de lijst niet meer, het
register bewaakt op runtime, zoals bij widgets. Admin-routes, server actions, dashboard, relatie-editor en
`/api/content` vragen `contentTypes.has(type, "editable")` in plaats van elk
een eigen lijst te houden. De store zelf filtert niet: die bewaart elk type.
"Actief" is configuratie en hoort op termijn in de tijdlijn (§8 van het
ontwerp); nu is het code.

### Nog open

- **Vierde backend** (bitemporeel register, Omnium): niet bouwen; wel de
  formele-tijd-parameter uit regel 6 meenemen zodra het contract wordt
  aangeraakt (Bitemporal_2026 `docs/BACKLOG.md` §27.2).

## 1. Overzicht

npm-workspaces-monorepo. De kern (`@imprint/content-core`) kent schema's,
opslag en het widget-model, maar geen React en geen concrete widgets; elke
site levert zijn eigen gezicht én zijn eigen widget-catalogus.

```mermaid
flowchart LR
    subgraph core["packages/content-core"]
        SCH["schemas.ts<br/>zod-schema's per contenttype"]
        WID["widgets.ts<br/>PageLayout, WidgetTypeRegistry"]
        ST["store.ts<br/>ContentStore + WritableContentStore"]
        FS["file-store.ts"]
        DBS["db-store.ts"]
    end

    subgraph runtime["packages/runtime-admin"]
        REN["PageRenderer + layoutRows<br/>kent geen concrete widgets"]
    end

    subgraph lib["packages/widgets-standard"]
        STD["standaardwidgets<br/>schema's + viewers"]
    end

    subgraph site["sites/musicbrain (Next.js 16)"]
        PUB["(site)/ publieke pagina's"]
        ADM["admin/ editor-UI"]
        CAT["src/widgets/<br/>catalogus: standaard + domein"]
        BIND["components/page-renderer.tsx<br/>renderer + eigen viewers"]
    end

    FILES[("content/ bestanden<br/>(v0 + seed-bron)")]
    DB[("MariaDB<br/>content_items + users")]

    PUB --> ST
    ADM --> ST
    PUB --> BIND
    BIND --> REN
    BIND -. viewers .-> CAT
    CAT -. kiest .-> STD
    ST --> FS --> FILES
    ST --> DBS --> DB
    CAT -. "valideert configs" .-> WID
```

De site praat **uitsluitend** via de `ContentStore`-interface met content
(S1/§B3). Met `DATABASE_URL` gezet kiest [content.ts](../sites/musicbrain/src/lib/content.ts)
de database-store; zonder valt hij terug op de file-store, zodat een kale
checkout (en CI) altijd bouwt.

## 2. Contentmodel

Implementatie van het UML-contentmodel. Elk type heeft een zod-schema in
[schemas.ts](../packages/content-core/src/schemas.ts) — dat ene schema
valideert de content bij het lezen én genereert de admin-formulieren.

```mermaid
classDiagram
    class Site { name, tagline, baseUrl, links }
    class Page { slug, lang, title, draft, publishedAt, body, layout? }
    class Product { slug, name, status, specs[] }
    class Release { project, version, date, channel }
    class Menu { name }
    class MenuItem { label, url? }
    class PageLayout
    class LayoutRow
    class LayoutCell { span }
    class Widget { type, config, note? }
    class WidgetType { name, configSchema }
    class User { name, hashedPassword, role }

    Site *-- Page
    Site *-- Product
    Site *-- Release
    Site *-- Menu
    Menu *-- MenuItem
    MenuItem o-- MenuItem : children
    MenuItem --> Page : points to 0..1
    Page *-- PageLayout
    PageLayout *-- LayoutRow : rows
    LayoutRow *-- LayoutCell : cells (vakken)
    LayoutCell o-- Widget : 0..*
    Widget --> WidgetType : /type
    User --> Page : ContentUser (v2, nog niet afgedwongen)
```

`Widget.note` is een notitie voor de redactie (markdown): de studio bewerkt hem
met de op `widget-note`, de pagina en haar historie bewaren hem, en de renderer
toont hem nooit.

Verschillen met het oorspronkelijke UML:

- `ContentItem`-subklassen zijn aparte zod-schema's; het `/type`-kenmerk is
  de `type`-kolom in de database. `NewsItem` is een pagina onder `posts/`.
- `PageLayout` is het Pleio-achtige vakkenmodel: **rijen → cellen → widgets**.
  Een cel heeft een relatieve breedte (`span` in fractie-eenheden: cellen
  1|2 renderen als ⅓ + ⅔). Een ouder formaat (template + regio's) parseert
  nog en wordt bij renderen/bewerken naar rijen omgezet.
- `User`/`RoleType` zijn actief (admin-login); de rol per content-item
  (`ContentUser`) staat in het schema maar wordt nog niet gehandhaafd.
  Gebruikers lopen **niet** via de `ContentStore`: ze zijn geen content en
  krijgen bewust géén historie — een bitemporale tabel bewaart elke rij voor
  altijd, en dat is precies wat je met wachtwoordhashes niet wilt. Ze hebben
  een eigen `UserStore` (met daarin ook de *member values*: tabel
  `member_values`, waarin een plugin per lid iets kleins bewaart, zoals een
  voorkeur of een stand; `memberValues` / `setMemberValue`, JSON tot 2000
  tekens, sleutel lid + scope + naam), opgezet als de contentstores: de regels in
  [user-store-base.ts](../packages/content-core/src/user-store-base.ts), per
  dialect vijf rij-operaties (`DbUserStore` voor MariaDB, `PgUserStore` voor
  Postgres), gedeeld door
  **/admin/users**, de seed en de `npm run user`-CLI, zodat de regels
  (wachtwoordlengte, "laatste admin blijft admin") overal gelden. Hashing en
  wachtwoordbeleid staan apart in
  [passwords.ts](../packages/content-core/src/passwords.ts).
- **Sessies** zijn stateless: een HMAC-ondertekend cookie met naam, rol en
  vervaltijd (12u), zonder tabel. Dat betekent dat een wachtwoordreset of
  rolwijziging een al openstaande sessie niet intrekt — die loopt gewoon af.
  Acceptabel bij deze handvol vertrouwde gebruikers; een `session_epoch`-kolom
  zou het dichtzetten (backlog).

## 3. Widgets: kern kent het model, de site de catalogus

Een widgettype bestaat uit drie stukken; alleen het eerste is verplicht
handwerk, de editor heeft een schema-gedreven default:

| stuk | bestand | draait | rol |
|---|---|---|---|
| **configschema** | `@imprint/widgets-standard/schemas` of `src/widgets/registry.ts` | overal (geen React/store) | valideert de config; bron voor het default-editorformulier |
| **viewer** | `@imprint/widgets-standard/viewers` of `src/widgets/components.tsx` | server | rendert de widget op de site; leest content via de aangereikte `ctx`, mag externe API's aanroepen |
| **editor** | `src/widgets/editors.tsx` | client | bewerkt de config in de studio; default = formulier uit het schema, alleen overriden voor rijkere bewerking |

```mermaid
flowchart LR
    JSON["page-layout in DB/bestand<br/>{ type: 'api', config: {...} }"]
    REG["WidgetTypeRegistry<br/>(kern, generiek)"]
    RTS["registry.ts<br/>configschema per widgettype"]
    CTS["components.tsx<br/>viewer (server component)"]
    ETS["editors.tsx<br/>editor (client, default: SchemaForm)"]
    REN["PageRenderer<br/>rijen → cellen → widgets"]
    STU["Studio<br/>(pagina-editor)"]
    HTML["HTML"]

    JSON -->|"store valideert bij lezen"| REG
    RTS -->|registreert| REG
    REG --> REN
    CTS --> REN
    REN --> HTML
    CTS -->|previews| STU
    ETS -->|sidebar| STU
```

- De **renderer** zelf (`PageRenderer`, `Widget`, `DefaultView`,
  `layoutRows`, `Markdown`) staat sinds Fase 2 in `@imprint/runtime-admin` en
  kent geen concrete widgets. De site bindt hem in
  `src/components/page-renderer.tsx` en `src/components/default-view.tsx` aan
  haar eigen viewers; de rest van de site importeert die bindingen.
- Viewers krijgen een **`WidgetContext`** (`ctx`) mee: `store`,
  `writableStore` (null in file-modus) en de `readOptions` van het verzoek.
  De site bouwt die per verzoek in `src/lib/widget-context.ts`, waar ook de
  as-of-preview (`readOpts()`) wordt uitgelezen. Viewers importeren dus geen
  store-singleton en geen request-API meer; een `no-restricted-imports`-regel
  in `eslint.config.mjs` houdt dat zo. Precies dat maakt ze verplaatsbaar naar
  een package. De handgeschreven productpagina gebruikt dezelfde context voor
  de gedeelde productsecties.
- **Een databestand lezen** (niet alleen ernaar linken) gaat via
  `readMediaText(ctx, waarde)` (`runtime-admin/src/media/read.ts`) en
  `ctx.assets`, dat de site in `widget-context.ts` meegeeft. Alleen openbare
  bibliotheekbestanden, paden binnen `public/` en `data:`; een webadres wordt
  geweigerd (SSRF). Een beperkt bestand gaat ook voor een redacteur niet, want
  wat een viewer tekent komt in voorgerenderde HTML. De image-build op de VPS
  heeft de database wel, maar het volume met bestanden niet; staat een
  bibliotheekbestand niet op schijf, dan komt het van de draaiende site zelf
  (`baseUrl` + het openbare adres uit het record). Lukt ook dat niet, dan mist
  de tekening tot de pagina opnieuw wordt gemaakt (een save in de admin).
  De viewer schrijft dan `[imprint] WARNING` met de reden in het log, en
  `deploy.sh` herhaalt die regels onderaan de uitrol.
- **De `score`-widget** (`widgets-standard/src/score*.ts(x)`) leest zo een
  partituur:

  ```mermaid
  flowchart LR
    J["partituur.json<br/>(mediabibliotheek)"] -- "readMediaText" --> P["parseScore<br/>(score.ts, zod)"]
    P --> S["ScoreSvg (server)<br/>strook + hoge versie"]
    S -- "als prop" --> I["ScorePlayer (client)<br/>film of geluid"]
    I -- "currentTime" --> L["afspeellijn, tijdsbalk"]
    P -- "patch, midi, song" --> E["links naar de MusicBrain-editor"]
  ```

  Het bestand: `{ type: "imprint-score", version: 1, duration, sections: [{ t,
  name, song? }], accent?: { t, name }, voices: [{ name, patch?, set?, midi?,
  notes: [[t, d, n, v]] }] }`. Tijden in seconden vanaf het begin van de film of
  opname, `n` is de MIDI-noot, `v` de aanslag (0 tot 127). Een naam is een
  tekst of een tekst per taal (`{ "nl": …, "en": … }`), dus één bestand volstaat
  voor alle talen. `midi` en `song` zijn `asset:<slug>`, een pad op de site of
  een volledig adres; de widget maakt er met `baseUrl` een volledig adres van,
  want de editor haalt ze zelf op. Bibliotheekbestanden geven daarvoor al CORS;
  bestanden die Caddy rechtstreeks serveert hebben een eigen CORS-regel nodig.
  De noten van een stem zijn hooguit vier paden (één per aanslagniveau), geen
  element per noot. De client verplaatst alleen de lijn en de sliderwaarde.
- De **store** valideert elke widget-config tegen het geregistreerde schema:
  een kapotte widget breekt de build/save met een duidelijke fout, in plaats
  van stil verkeerd te renderen.
- Config moet **JSON-serialiseerbaar** zijn (opslag als JSON); coördinaten
  e.d. relatief opslaan (0..1) zodat ze meeschalen met de vakbreedte.
- Interactieve viewers (hover/klik) zijn een dun server-component met een
  `"use client"`-eiland erin; `treeview`/`api` hebben dat niet nodig, een
  geannoteerde-afbeelding-widget wel.
- **Catalogus van MusicBrain**, samengesteld in `src/widgets/registry.ts` en
  `src/widgets/components.tsx`, in de volgorde die de studio toont (vastgepind
  in `test/catalog.test.ts`):
  - *standaard*, uit `@imprint/widgets-standard`: `text`, `table`, `image`,
    `gallery`, `carousel`, `album`, `map`, `kanban`, `hero`, `video`,
    `accordion`, `divider`, `specs`, `posts`, `template`, `list`, `callout`,
    `embed`, `treeview`, `api`. Ze kennen alleen generieke contracten
    (pagina's, content-items). Elke link in een standaardwidget heeft een
    optioneel `newTab`/`buttonNewTab` (helper `newTab()` in `schemas.ts`;
    in de viewers `tabProps` + `NewTabNote` voor `target`, `rel="noopener"`
    en de sr-only-melding). `callout` kan een `image` achter de tekst tonen
    (`imagePosition`, `imageOpacity`); zonder `image` is de markup ongewijzigd.
  - *domein*, in de site: `planning`, `itinerary`, `downloads`, `board`,
    `boardspec`, `releases`, `products`, `subjectheader`, `spectable`,
    `components`. Ze kennen producten, componenten, releases, board-specs of
    planning, en worden in Fase 5 plugins.
- **Diagrammen uit Omnium** (`v3model`): de viewer tekent niet zelf maar
  vraagt Omnium om een SVG
  ([opdracht](design/opdracht-omnium-render-api.md), contract in de
  bitemporal-repo `docs/RENDER_API.md`). Met `OMNIUM_URL` (server-env) gaat
  een model-link als `GET /api/models/{naam}/diagram.svg?versie=&asOf=&…` en
  modelcode als `POST /api/render/svg`; `omnium.ts` bouwt het verzoek en leest
  de problem+json-fouten, `svg-sanitize.ts` laat alleen tekenelementen en
  lokale referenties door (allow-list, faalt dicht) en de SVG gaat **inline**.
  Kleuren komen als `var(--diagram-*, <licht>)`; bij `kleuren: site` koppelt
  de wrapper die aan de widget-tokens (`--theme(--color-surface)` enz.).
  Zonder `OMNIUM_URL` blijft de tijdelijke tekenaar `v3-diagram.tsx` voor
  modelcode; die vervalt zodra Omnium in productie draait.
  De studio-editor (`V3ModelEditor` in `editors.tsx`) vult de keuzelijst
  diagram/domein uit `views.json` via de server action `omnium-actions.ts`
  (alleen die vaste route op de eigen `OMNIUM_URL`, geen vrije fetch), en bij
  geplakte code uit de JSON zelf (`viewsOfModel`, dezelfde regel als Omniums
  `v3Views`).

  ```mermaid
  flowchart LR
      CFG["v3model-config<br/>model+versie+asOf | json | url<br/>diagram | domein"] --> V["V3ModelWidget<br/>(server)"]
      V -->|"OMNIUM_URL gezet"| O["omnium.ts<br/>GET diagram.svg / POST render/svg"]
      O --> OM["Omnium<br/>Go-API → render-svc"]
      OM -->|"SVG of problem+json"| O
      O --> S["svg-sanitize.ts<br/>allow-list"]
      S -->|inline| HTML["pagina"]
      V -->|"geen OMNIUM_URL"| T["v3-diagram.tsx<br/>(tijdelijk)"]
  ```
- **Wat een site levert voor de standaardwidgets**: de design-tokens
  `background`, `surface`, `line`, `foreground`, `muted`, `accent`,
  `accent-strong` en `accent-2` als Tailwind-kleuren (`@theme`), de classes
  `eyebrow` en `markdown`, en per engine-package een `@source`-regel in
  `globals.css`. De bibliotheek levert geen merk; dat blijft van de site
  (besluit in §0).
- **`assembly` (MusicBrain-domeinwidget, 1 okt 2026)**: de hardware-unit
  die zichzelf in 3D in elkaar zet. Schema in `registry.ts`
  (`AssemblyConfig`: onderdelen = board-spec-slug + positie/normaal/spin/
  flip + `from`/`start`/`duration`; paneel-SVG; rails; tijdlijn; audio). De
  server-viewer (`AssemblyWidget`) lost per onderdeel `assets.model3d` op via
  `ctx.store.getBoardSpec` — dezelfde GLB als de "3D"-tab — en geeft kale
  URL's aan het client-eiland `components/assembly-scene.tsx`. Dat eiland
  importeert three.js + GLTFLoader/SVGLoader/OrbitControls pas bij mount
  (zoals `Model3D`), schaalt de GLB's van meter naar mm, draait de
  KiCad-conventie (bord in XZ, normaal = +Y, componenten van de
  voorkoperlaag naar +Y) naar de geconfigureerde normaal — níet uit de
  bounding box afleiden: bij een jack8 maken de jacks het bord "dikker" dan
  breed — en zet het *bordvlak* (de mesh met de grootste footprint) op `at`,
  zodat uitstekende jacks of headers het bord niet uit zijn vlak duwen. Het
  paneel wordt uit de SVG geëxtrudeerd (plate = class `panel`, overige
  vormen = gaten) en alles beweegt op één tijdlijn (`home + from·(1−ease)`).
  Gemeten (1 okt 2026, `glb-measure`): fronten 20–30 × 110 mm met jacks
  14,5 mm vóór het bord op een **13,75 mm**-steek (2 mm links van het
  bordmidden); kaarten 40–65 × 45 mm met 6 mm header-overstek aan beide
  Z-kanten (dubbele rij → busboard, enkele haakse rij → front; KiCad tekent
  ze andersom, vandaar `spin: 180`); busboard-slots op 48,3 + 20,32·i mm
  vanaf de linker bordrand (gecentreerd), terwijl paneelconcept v1 de
  kolommen rechts had (84–184) en 12,6 mm-rijen. **Besluit Mark 1 okt 2026
  (optie 2)**: 48 HP-paneel (243,84 mm) breder dan de print — busboard vanaf
  x = 35,7, kolommen boven de slots (84,0 … 185,6), console links zonder
  PCB erachter, codec-audio als paneelbussen rechts over het hub-gebied;
  `public/boards/frontpanel-v3.svg` (gegenereerd; kopie in de MusicBrain-
  repo `doc/mechanics/`). Alternatief bewaard: `frontpanel-sketch-40hp-
  portrait.svg` (40 HP, display staand, MIDI rechts gestapeld).
  **Accessoires** (`panel.accessories`): uit de SVG-elementen `disp`, `din`,
  `usb`, `btn`, `enc`, `pot` maakt het eiland eenvoudige solids (bezel +
  glas, DIN-cilinders, USB-C-plaatje met pil, knopkappen, knoppen, en voor
  class `audio` een paneelbus: moer + huls) op de tekenposities, als kinderen van de paneelgroep (ze reizen mee; los
  zwevend stonden ze in het pad van het busboard). **Hold**: na t = 1 blijft
  de unit `hold` seconden staan (alleen de camera draait), dan spoelt t in
  1,5 s terug naar 0 (de unit trekt uit elkaar) en begint de lus opnieuw.
  **Route A** (`scripts/assembly-render/render_assembly.py`): Blender leest
  dezelfde page-config (bestand of `/api/content/pages/<slug>`), haalt per
  part `assets.model3d` via `/api/content/board-specs/<spec>` en de paneel-
  SVG van de site, en past dezelfde plaatsingsregels toe (three x,y,z →
  Blender x,−z,y); de paneelplaat is een 2D-curve met gaten, geëxtrudeerd.
  Eén bron voor web en video. Coördinaten zijn de millimeters van
  `doc/mechanics/MusicBrainAssembly.FCMacro` in de MusicBrain-repo (x rechts,
  y diepte, z omhoog → three: x, y=z, z=−y), zodat een Blender-render dezelfde
  page-config kan lezen. `three` staat expliciet in de site (zelfde versie
  als model-viewer meebrengt, één kopie).

  ```mermaid
  flowchart LR
      CFG["assembly-config<br/>parts: spec@versie + at/normal/spin/from/start"] --> W["AssemblyWidget<br/>(server)"]
      W -->|"ctx.store.getBoardSpec"| BS["board-spec<br/>assets.model3d"]
      W -->|"URL's + choreografie"| C["assembly-scene.tsx<br/>(client, lazy three.js)"]
      C -->|GLTFLoader| GLB["/api/assets/…/model.glb"]
      C -->|SVGLoader + Extrude| SVG["/boards/frontpanel-v1.svg"]
  ```

## 3b. Product / component / release

Naast de website-content is er een productdomein: producten zijn opgebouwd
uit **componenten**, en worden in genummerde **releases** uitgebracht. Een
product-project (bijv. de MusicBrain-hardwarerepo) kan dit zelf **posten**
via de write-API; het landt in dezelfde bitemporal-store als alle content.

```mermaid
classDiagram
    class Product { slug, name, status, icon?, components[] }
    class Component { slug, name, children[], versions[] }
    class ComponentVersion { number, date, notes, spec? }
    class BoardSpec { slug, component, version, connectors[], assets, sections[] }
    class Release { project, version, date, product, components[] }
    class ReleaseComponent { component, version }
    class ComponentItinerary { start, end, versions[] }

    Product o-- Component : components[] (refs)
    Component o-- Component : children (nesting)
    Component *-- ComponentVersion : versions
    ComponentVersion ..> BoardSpec : spec (per versie)
    BoardSpec --> Component : component (ref)
    Product *-- Release : product
    Release *-- ReleaseComponent : components[]
    ReleaseComponent --> Component : component (ref)
    ComponentItinerary ..> Release : afgeleid
```

Modelleerkeuzes (naar het UML van Mark):

- **Component is een eigen contenttype**, niet genest in een product — omdat
  hetzelfde component in meerdere producten kan zitten. Componenten kunnen
  wél nesten (`children`), bijv. een busboard met modules.
- **Een release bevat componenten met genoteerde versie** (`components: [{
  component, version }]`) — de `ReleaseComponent`-associatie draagt het
  versienummer. Bewust géén directe relatie naar een `ComponentVersion`-
  entiteit: een versie ís geen component.
- **ProductComponentItinerary is afgeleid**, niet opgeslagen:
  [`computeItinerary()`](../packages/content-core/src/itinerary.ts) leest per
  component de eerste→laatste release af (`end: null` = zit nog in de nieuwste
  release).
- **Documentatie** hangt (voorlopig simpel) als optioneel `docs`-veld aan
  product/component: een pagina-slug of inline markdown. Differentiëren kan
  later.
- **Icoon**: optioneel `icon` (`assetSrc(["svg", "image"])`: een
  bibliotheek-asset, een pad onder public/ of een URL), dus het
  schemaformulier geeft er vanzelf de bibliotheekkiezer bij. MusicBrain toont
  het via één server-component (`components/product-icon.tsx`, `resolveMedia`
  via de `WidgetContext`) op de homekaarten, in `ProductHeader` (de
  productpagina én de subjectheader-widget, zodat een studio-view gelijk
  blijft aan de fallback) en in de products-widget. Decoratief: `alt=""`,
  want de naam staat ernaast. De drie MusicBrain-iconen staan in
  `sites/musicbrain/public/icons/products/`, getekend voor het standaard
  donkere amber-thema. Optioneel `iconLight` is dezelfde tekening voor een
  lichte ondergrond: `ProductIcon` rendert dan beide (`.icon-for-dark` /
  `.icon-for-light` in globals.css) en `ThemeStyles` zet per thema twee
  CSS-variabelen om als `isLight(background)` (WCAG-luminantie van een
  hex-kleur > 0,5; een andere notatie telt als donker, de standaard). Zo
  beslist de kleur van het thema en niet zijn naam, werkt een nieuw thema
  vanzelf mee, en wisselt het zonder script of flits.

**board-spec** (hardware-documentatie, D1–D10) is de eerste gedifferentieerde
documentatievorm: een eigen contenttype voor de machinaal gegenereerde
bord-info (connectors, nets, gerenderde SVG's/PNG's, proza-secties, fab-info,
hotspot-punten). Eén board-spec **per ComponentVersion** (slug
`<component>@<versie>`); de `ComponentVersion` verwijst er optioneel naar via
`spec`, en de board-spec verwijst terug naar zijn component (RelationRule
`board-spec.component → component`). De technische kern is taalneutraal, alleen
de `sections` zijn vertaalbaar (S9).

### 3d. Planning (kanban als content)

Een **planning** is een bord dat bij een product hoort en zijn **fasen**
(kolommen) declareert; de kaarten zijn een eigen contenttype **planning-item**
— want een kaart heeft een eigen eigenaar, een eigen rich-text-body en een
eigen levensloop. Een kaart verschuiven ís een `status`-wijziging, geen nieuwe
kaart, en dus **een nieuwe bitemporale versie**: de versiegeschiedenis van een
planning-item *is* het verhaal van hoe het werk door de fasen liep, en
`asOf`-preview toont het bord op elke datum. Relatieregels:
`planning → product`, `planning-item → planning`, `planning-item → component`.
De eigenaar is een gebruikersnaam (zachte verwijzing naar de users-tabel; geen
contenttype, dus geen RelationRule).

Bewerken gebeurt in de admin (`/admin/planning/<slug>`): een client-bord met
HTML5-drag&drop tussen kolommen en een edit-paneel per kaart; de mutatielogica
is puur ([`lib/planning.ts`](../sites/musicbrain/src/lib/planning.ts):
`computeMove` renummert de bron- en doelkolom), de serveracties doen de
bitemporale puts.

De **`planning`-widget** rendert een bord op de site, in twee modi: *board*
(een planning + zijn planning-items) of *generiek* — een read-only view over
elk contenttype met een aanwijsbaar fase-, eigenaar- en titelveld en de fasen
op de widget geconfigureerd. Zo toont hij bv. componenten gegroepeerd op hun
optionele `phase`-veld (dat een project via de API bijwerkt) zonder aparte
planning-items. Dit is Marks "widget = configureerbare view op data":
hoofditem + subitems + aanwijsbaar fase-veld + optionele eigenaar.

- **Assets** (renders, pinout-SVG's) gaan via de **AssetStore** (D7,
  `content-core/asset-store.ts`): `put(path,bytes) → url`, file-backend nu,
  MinIO/S3 later als config-wissel. Upload via multipart
  `POST /api/ingest/board-spec` (D5/D6): de backend slaat de bestanden op,
  herschrijft asset-namen in de doc naar URL's en doet `putItem`. Serveren via
  `GET /api/assets/...`.
- **Opslag van bestanden** (stap 7): `AssetStore` (`put`, `putExact`, `stat`,
  `read` met bereik, `list`, `delete`) heeft twee backends: `FileAssetStore`
  (schijf) en `S3AssetStore` (`content-core/asset-store.s3`, MinIO/Garage/S3,
  path-style). `createImprint` kiest de bucket als `assets.s3` compleet is
  (`ASSET_S3_*`), anders schijf. Sleutels zijn in beide gelijk
  (`<pad>.<sha8>.<ext>`), dus content-URL's (`/api/assets/<sleutel>`) blijven
  geldig; de route leest via `stat`/`read`, ook voor Range. Eén bucket per
  site, met een gebruiker die alleen die bucket mag. `scripts/assets-to-s3.ts`
  verhuist schijf → bucket (idempotent). Contract voor beide backends in
  `content-core/test/asset-store.test.ts` (bucket via `TEST_S3_*`,
  `npm run test:db`).
- **Beeldbibliotheek** (ontwerp: `docs/design/beeldbibliotheek.md`): kern-
  contenttype `asset` (`AssetRecordSchema`; bewerkbaar deel `AssetMetaSchema`),
  scherm `MediaLibraryScreen` op `/admin/asset` (`AdminTypeScreen` routeert
  erheen). Bestanden staan onder `library/<slug>/` in de AssetStore.

  ```mermaid
  flowchart LR
    U[browser: Upload] -->|multipart| R["/admin/upload<br/>uploadAssets()"]
    R --> P["processUpload()<br/>sniff · EXIF · sharp → WebP"]
    P -->|original + varianten| AS[(AssetStore<br/>library/slug/…)]
    R -->|putItem asset| DB[(content store)]
    V[bezoeker / redacteur] -->|GET /api/assets/…| S["serveAsset()"]
    S -->|record| DB
    S -->|"fileAccess(): public · reader · editor"| PDP{PDP}
    S --> AS
  ```

  - **Eén upload-kern** (ontwerp §12.1): `ingestFiles(admin, subject, files,
    { folder, tags, group, exif })` kent geen HTTP en geen inlogmanier; de PDP
    beslist (`create` op `asset`). `uploadAssets` (admin, sessiecookie) is er
    een dunne laag op; de externe API (stap 4) en scripts worden dat ook.
    Per bestand een eigen resultaat met status (413 te groot, 415 onbekend
    type), zodat één slecht bestand de rest niet tegenhoudt.
  - **Soorten als handlers** (§12.2): `processUpload` loopt `coreKindHandlers`
    af (`svg`, `document`, `audio` = RIFF/WAVE of MP3 (ID3-tag of MPEG-frame), `video` = MP4 of WebM (`media/video.ts` leest alleen de tabellen; in MP4 alleen H.264), `html`, `data` = SysEx (F0 … F7), MIDI `MThd`, zip (`PK`) of JSON,
    `image` via sharp); de eerste die de bytes herkent wint. Elke soort heeft
    een limiet (`DEFAULT_MEDIA_MAX_BYTES`, per site `media.maxBytes` in
    `imprint.config.ts` → `imprint.media`). Beelden: EXIF (`exifr`) en
    WebP-varianten (400/800/1600/2400, nooit ≥ origineel) met het EXIF-beleid
    `keepExif()`, een herbouwde EXIF zonder GPS-blok, of niets. Audio: duur,
    samplerate, kanalen, bitdiepte uit de wav-header. Het origineel blijft
    byte-gelijk. **HTML** bevat script: alleen de rol `admin` mag het toevoegen of
    vervangen (`ingestFiles`, `replaceAssetFile`, `/api/media`), en `serveAsset`
    geeft het altijd met `Content-Security-Policy: sandbox allow-scripts …` zonder
    `allow-same-origin`, dus met een eigen, lege herkomst. De `embed`-widget laat
    `allow-same-origin` ook weg voor elk adres van de site zelf
    (`widgets-standard/src/embed.ts`): samen met `allow-scripts` zou de pagina
    haar sandbox kunnen opheffen. `file.kind` is een open string, zodat een plugin een soort
    kan toevoegen.
  - **Groepen en tags** (§4, §12.3): `group` (slug) bindt bestanden tot één
    geheel; `saveAsset` verplaatst bij een mapwijziging de hele groep,
    `deleteAsset(…, { group })` verwijdert hem. Tags zijn `lijst/tag` uit een
    kern-contenttype `taglist` (`TaglistSchema`, beheerd vanuit de
    bibliotheek via `saveTaglist`) of een vrij woord. `editTag` hernoemt
    (de slug volgt het label; bestaat hij al, dan samenvoegen) of verwijdert
    een tag, `deleteTaglist` een lijst; beide schrijven de tags van de
    betrokken assets bij (nieuwe versies, dus in History).
  - `fileAccess` (`media/access.ts`) beslist per bestand: variant ≤
    `publicMaxWidth` van een publiek asset = `public` (immutable cache);
    van een beperkt asset = `reader` (PDP `read`); grotere varianten en het
    origineel = `editor` (PDP `update`; straks ook een aankoop). SVG krijgt
    een sandbox-CSP. Serveren gaat gestreamd met **HTTP Range** (206 /
    416), zodat een speler kan spoelen; de sites geven de `Range`-header door.
  - **Verwijzen** (§3): een beeld- of bestandsveld blijft een string: een
    URL of `asset:<slug>` (`ASSET_REF_PREFIX`, `assetRefSlug`). `assetSrc(kinds)`
    in content-core markeert zo'n veld (`x-imprint.asset` in de JSON Schema);
    `SchemaForm` maakt er de kiezer van (`AssetField`, lijsten
    `AssetListField`), gevoed door `GET /admin/upload` (`libraryIndex`).
    Viewers zetten de waarde om met `resolveMedia(ctx, value)` (runtime-admin):
    grootste publieke versie, alt/bijschrift/afmetingen/`srcSet` uit de
    bibliotheek; een verdwenen of voor deze lezer onzichtbaar asset geeft
    `null` (de store in `ctx` is de bewaakte). `imgProps(media, sizes)` geeft
    de `<img>`-attributen: `srcSet` (publieke varianten, dus nooit boven
    *public up to*), `sizes` naar de plek, `width`/`height` tegen verspringen;
    `objectPosition` komt uit het focuspunt (`focus` {x,y} 0..1) en wordt
    gebruikt waar `object-cover` bijsnijdt (hero, galerijtegels, avatars). "Used in" is een scan van alle
    actuele items op `asset:<slug>` en `…/library/<slug>/`;
    `scripts/media-refs.ts` zet hele veldwaarden die bibliotheek-URL's zijn om.
  - **Markdown** (stap 6): `![alt](asset:<slug>)` en `[tekst](asset:<slug>)`
    in markdown. Markdown wordt synchroon gerenderd, dus `Markdown` zet de
    verwijzing met `urlTransform` om naar de ref-route
    `/api/assets/_ref/<slug>` (`media/ref.ts`); `assetsRoute` verwijst daar door
    (302) naar de grootste publieke versie, met dezelfde toegangsregels (404
    als het niet zichtbaar is). De editor (`MarkdownEditor`) is TipTap
    (StarterKit + een Image-extensie met `data-asset`); markdown blijft de
    opslag: in via marked, uit via turndown, met een regel die een
    `data-asset`-beeld terugschrijft als `asset:<slug>`.
  - **Externe API** (§12.4): `mediaApi` op `/api/media` — `POST` (multipart
    `file[]`, `folder`, `tags[]`, `group`, `exif` → 201 `{ assets }`) en `GET`
    (`?folder=&tag=&group=`). Authenticatie met een persoonlijke token
    (`Authorization: Bearer imp_…`); scopes `media:upload` / `media:read`
    bovenop de rechten van de gebruiker (PDP). Alles-of-niets: `checkUpload`
    toetst eerst elk bestand (413/415/400), pas dan `ingestFiles`. CORS volgens
    één policy voor `/api/media`, `/api/patches` en `/api/assets`
    (`media/cors.ts`, `corsHeadersFor`): de origins in `media.cors`
    (`imprint.config.ts`) krijgen het volledige aanbod (schrijven, token);
    elke andere origin mag **lezen zonder token** (`GET` zonder
    `Authorization` → `Access-Control-Allow-Origin: *`), zodat de patch-editor
    op `localhost` of een telefoon op een LAN-adres de publieke pools en
    bestanden kan ophalen. Nooit met credentials: de sessiecookie komt
    cross-origin niet in het spel, en wat de anonieme lezer niet mag zien
    blijft 403. `assetsRoute` (de route `/api/assets/…`) zet dezelfde policy
    op `serveAsset` (GET en preflight, `Range` toegestaan, `Content-Range`
    zichtbaar, `Vary: Origin`).
  - **Vervangen** (`PUT /api/media/<slug>`, `replaceAssetFile`): één bestand
    vervangt dat van een bestaand asset — nieuwe sleutel (cache blijft
    juist), nieuwe versie van het record (historie), groep/tags/`created`
    blijven. Zelfde soort én mime (MIDI alleen door MIDI), anders 415;
    404/403 zoals verwacht. `GET` geeft `created` (bij ingest gezet) en
    `updated` (de versie).
  - **Take-widget** (MusicBrain, `sites/musicbrain/src/widgets/take/` —
    gekopieerd uit `MusicBrain/editor/src/take-player/`, zie de README daar):
    config `src: assetSrc(["audio"])`; de viewer zoekt de .mid in dezelfde
    `group` via de bewaakte store en geeft alleen URL's aan `TakePlayer`
    (client); die haalt de .mid zelf op en tekent de pianorol, die de audio
    bedient. Kleuren uit de design-tokens.
  - **Tokens**: tabel `api_tokens` naast `users` (migratie `0001` in
    `drizzle/` en `drizzle-pg/`): gebruiker, naam, prefix, **SHA-256** van de
    token (lang en willekeurig, dus geen trage hash nodig), scopes, aangemaakt,
    verloopt, laatst gebruikt, ingetrokken. Logica in `UserStore`
    (`createToken`, `tokens`, `authenticate`, `revokeToken`), rij-operaties per
    dialect; een token handelt met de rol die de gebruiker *nu* heeft en
    verdwijnt met de gebruiker. Beheer op het accountscherm (`TokenManager`).
  - Sites: `app/admin/upload/route.ts`, `app/api/assets/[...path]/route.ts` en
    `app/api/media/route.ts` zijn één regel; `saveAsset`/`deleteAsset` als `"use server"`-wrappers
    (`AdminActions.media`). `assets:gc` vindt library-bestanden via de URL's
    in de asset-records, dus historie houdt ze vast.
- **Weergave** met lage auteurlast: `BoardSpecView` (D9) rendert een board-spec
  (interactief board of overzicht + connectors-tabel + pinouts + secties). De
  `boardspec`-widget zet dat op elke pagina met alleen een spec-slug. De
  `board`-widget-config is bovendien **afleidbaar** uit een board-spec
  (`boardSpecToBoardConfig`, D4): de punten komen uit `spec.points`, hun detail
  uit de per-connector pinout-SVG (`svgRef`, D10) — geen JSON-plak meer.
- **Navigatie (per-type pagina's, "optie B"):** elk contenttype heeft een
  eigen route — `/products/<slug>`, `/components/<slug>`, `/releases/<slug>` —
  die het item als *subject* rendert. De keten is klikbaar: productpagina →
  releases van dat product → release → zijn componenten → component → board
  (en terug: de componentpagina toont in welke producten/releases hij zit).
- **Studio-bewerkbare default-views:** een route gebruikt de layout van de
  pagina `_view/<type>` (in de studio samengesteld) met het item als subject;
  bestaat die niet, dan valt hij terug op de hand-gecodeerde weergave. In de
  studio kies je "preview als <voorbeeld-item>" zodat de widgets zich vullen
  terwijl je de template ontwerpt. `_view/*`-pagina's zijn niet publiek
  bereikbaar. Beheer via **/admin → Default views**.
- **`list`-widget** volgt de content-graaf voor die navigatie: modus `query`
  (items van een type waar `veld == waarde`, bijv. releases van dit product)
  of `refs` (een slug-array op de subject, bijv. `release.components[]`), met
  een `linkPattern` naar de doelpagina. De `template`- en `list`-widgets
  krijgen de subject van de pagina mee (PageRenderer geeft `subject` door),
  zodat dezelfde default-view zich vult voor elk item.

Omdat de `content_items`-tabel generiek is (§4), kostte dit **geen
DB-migratie**: `component` is gewoon een nieuwe waarde in de `type`-kolom,
met een eigen zod-schema.

### Relaties tussen contenttypen

Referenties tussen types (`release → product`, `product → components`,
`component → children`, …) zijn **zachte slug-verwijzingen** in de JSON,
maar hun integriteit is bewaakbaar. Een set **RelationRules** verklaart welk
veld van welk type naar welk ander type wijst; de store controleert dat bij
elke schrijfactie ([relations.ts](../packages/content-core/src/relations.ts),
`validateReferences`). De regels zijn zélf content (`type: "relations"`),
bewerkbaar in **/admin/relations** — dus configureerbaar, niet hardgecodeerd.

- Veldpaden: `product` (slug), `components[]` (array van slugs),
  `components[].component` (array van objecten met een slug-veld).
- Per regel een `enforce`-vlag: aan = een verwijzing naar niet-bestaande
  content weigert de write (422); uit = advies.
- Machine-ingest post daarom in volgorde: eerst componenten, dan het product,
  dan de releases (de bundle-POST doet dit al).

## 3c. Theming

Een **thema is content**: een set design-tokens (kleuren, fonts) als
`type: "theme"`-item, bewerkbaar in de admin met kleurpickers en bitemporeel
geversioneerd zoals alles. De aanpak volgt de standaardpraktijk:

- **Tokens als CSS custom properties** — componenten gebruiken uitsluitend
  token-klassen (`bg-background`, `text-accent`, …; afgedwongen door de
  werkafspraak "geen losse hexkleuren"). `globals.css` houdt de
  default-waarden op `:root` (tevens de no-JS-fallback); die default is het
  **Amber-thema** (het "open brain"-palet). Fonts gaan via een indirectie
  (`--sans`/`--mono` op `:root`, door `@theme inline` gemapt naar Tailwinds
  `--font-*`): zou `@theme inline` direct naar de next/font-variabelen
  wijzen, dan bakt Tailwind die ín de `font-mono`-utilities en raken
  thema-overrides ze niet meer.
- **`[data-theme="<naam>"]`-switching** — de site rendert per thema een
  CSS-blok dat de variabelen overschrijft (`ThemeStyles`). Omdat Tailwind v4
  de tokens via `@theme inline` aan de variabelen bindt, restylet één
  attribuutwissel de hele site, direct.
- **Gebruikers-switcher** (IDE-stijl) in de header: zet `data-theme` op
  `<html>` en bewaart de keuze in localStorage; een klein inline-script
  bovenin `<body>` past de keuze vóór de eerste paint toe (geen flash).
- **Formaat**: het zod-`ThemeSchema` is bewust plat (7 kleurtokens + een
  optioneel achtste, `accent2`, voor sierelementen zoals de scope-divider —
  leeg valt het serverside terug op `accent` — plus optionele font-stacks en
  één layouttoken, `layout.width`: de breedte van de inhoudskolom, als CSS;
  leeg = de standaard van de site, die hem als `--content-width` gebruikt) —
  in de geest van het W3C **Design Tokens (DTCG)**-formaat (tokens als
  data), maar zonder de volle diepte daarvan. Import/export naar DTCG-JSON
  kan later een dunne mapping zijn.
- **Afgeleide textuur**: de achtergrond (dot-grid + accentgloed bovenin,
  uit het "open brain"-ontwerp) staat in `globals.css` en is met
  `color-mix()` afgeleid van de tokens `--muted`/`--accent`; hij kleurt dus
  automatisch mee met elk thema zonder eigen tokens nodig te hebben.
- **Afbakening**: tokens (kleur/typografie) zijn client-side wisselbaar; de
  **grove pagina-indeling** (logo-positie, header-variant) is een
  server-concern en hoort bij een aparte chrome-variant per site — bewust
  níet in het thema gestopt (staat op de backlog).

## 3d. Autorisatie: PEP en PDP in AuthZEN-vorm

Ontwerp en besluiten: [design/fase-3 §4](design/fase-3-admin-toegang-tijdreizen.md).
Het contract tussen poortje (PEP) en beslisser (PDP) is de OpenID **AuthZEN
Authorization API 1.0**: `{ subject, action, resource, context }` in,
`{ decision, context? }` uit, plus een batchvorm (`evaluations`). Imprint
standaardiseert op dat contract, niet op een policytaal; de beslisser is
daarmee verwisselbaar zonder dat een aanroep verandert. De shapes, de
beslisser in het proces en de twee poortjes staan in
[access.ts](../packages/content-core/src/access.ts):

- **`inProcessPdp`** — de vaste regelset (admin alles; editor schrijft;
  ingelogd leest alles; bezoeker leest alleen `access: "public"`), voor dev,
  test en CI. De instantie kiest de PDP (`ImprintConfig.pdp`); productie
  krijgt daar de HTTP-adapter naar de OpenFTV-sidecar (backlog).
- **`permit()`** — het poortje aan de voorkant, asynchroon. Twee
  invarianten: een publieke leesvraag bereikt de PDP nooit (geen
  afhankelijkheid, mag voorgerenderd), en een PDP die niet antwoordt is een
  "nee" voor beperkte content en voor schrijven. De site wikkelt het in
  `authorize(session, action, resource)`
  ([authorize.ts](../sites/musicbrain/src/lib/authorize.ts)); `canEdit()` en
  `editingSession()` in auth.ts zijn dunne wrappers, waar elke server action
  mee begint.
- **`guardReads()`** — het poortje aan de achterkant: de leeskant van een
  store zoals één subject hem mag zien. Beperkte items vallen uit elke lijst
  en zijn `null` bij elke get, tenzij de PDP ze toestaat (batchvraag);
  `listItems`/`getItem` van een writable store worden meegenomen, zodat ook
  widgets die rauwe items lezen (planning, list) niets lekken. Schrijven
  wordt niet gewikkeld. `imprint.store` is deze bewaakte kijk voor de
  bezoeker; `imprint.storeFor(subject)` voor een ingelogde; `imprint.readStore`
  de onbewaakte leeskant (alleen serverside, "wat bestaat er").

**Publiek en beperkt.** Elk inhoudstype (page, product, component,
board-spec, release, planning, planning-item, wiki, wiki-page) heeft
`access: "public" | "restricted"` (`Access` in schemas.ts, default public);
configuratietypen niet. Oude wiki's met `visibility: members` blijven
parseren: `WikiSchema` beeldt dat bij het lezen af op `restricted`, zodat de
historie leesbaar blijft zonder migratie. Beperkte content staat nooit in
voorgerenderde HTML: de statische catch-all leest via de bezoekersstore en
stuurt een bestaand-maar-beperkt slug door naar **`/members/<slug>`**, een
`force-dynamic`-route die per verzoek de sessie leest, de PDP vraagt en
anders 404 geeft (de URL bevestigt niet dat er iets is). Datzelfde geldt voor
een beperkte wiki en voor een beperkte pagina in een publieke wiki. De
`/api/content`-leeskant antwoordt met de kijk van de sessie (of van de
bezoeker) en is met een sessie niet cachebaar. Dit loste ook de 500 op de
members-wiki in productie op: die route las cookies in een statische render.

```mermaid
sequenceDiagram
    autonumber
    participant V as bezoeker
    participant S as statische route<br/>(site)/[...slug]
    participant M as /members/[...slug]<br/>(force-dynamic)
    participant PEP as permit() / guardReads()
    participant PDP as PDP<br/>inProcessPdp | sidecar

    V->>S: GET /help
    S->>PEP: store.getPage (bezoeker)
    Note over PEP: access = restricted → géén PDP-vraag, item weg
    S-->>V: 307 → /members/help
    V->>M: GET /members/help (cookie)
    M->>PEP: storeFor(subject).getPage
    PEP->>PDP: evaluate({subject, read, resource{access}})
    PDP-->>PEP: { decision }
    PEP-->>M: pagina of null
    M-->>V: 200, of 404
```

Nog niet: toegang per widget op een publieke pagina (besluit: eigen stap,
§4.3 van het ontwerp), een ledenweergave van beperkte producten, componenten
en releases (die verdwijnen nu uit de publieke site), en een inlogpagina
voor leden — een reader logt nu in via `/admin` en ziet daar het formulier
opnieuw, maar heeft wel een sessie.

## 4. Opslag: bitemporal-light (§B3)

Eén generieke tabel `content_items`; de payload per type blijft een
zod-gevalideerd JSON-document. Twee tijdassen:

| as | kolommen | betekenis | levert |
|---|---|---|---|
| valid time | `valid_from` / `valid_to` | wanneer de content *geldt* | geplande publicatie (S6), "site zoals op datum X" (S5) |
| transaction time | `tx_from` / `tx_to` | wanneer wij het *beweerd* hebben | versiegeschiedenis + rollback (S4) |

Elke save is een nieuwe rij; `tx_to IS NULL` markeert de huidige versie.

```mermaid
sequenceDiagram
    participant E as Editor (/admin)
    participant W as WritableContentStore
    participant DB as MariaDB

    E->>W: putItem("page", "about", data)
    W->>W: valideer data (zod + widget-registry)
    W->>DB: UPDATE ... SET tx_to = now()<br/>WHERE slug='about' AND tx_to IS NULL
    W->>DB: INSERT nieuwe rij (tx_from = now(), tx_to = NULL)
    Note over DB: oude versie blijft bestaan → History/restore
    E->>E: revalidatePath: site-cache leeg
```

Lezen voor de site is volledig bitemporeel op één moment: `tx_from ≤ asOf <
tx_to` (wat we op dat moment beweerden) én `valid_from ≤ asOf < valid_to`
(wat op dat moment gold). Zonder `asOf` is dat moment "nu", en is de
tx-clausule gelijkwaardig aan `tx_to IS NULL` — maar met een `asOf` in het
verleden komen de tóen actuele (inmiddels gesuperseerde of getombstonede)
rijen terug: echt tijdreizen. Terugrollen = een oude payload opnieuw
asserteren; de geschiedenis zelf wordt nooit herschreven. Let op het
verschil met de file-store: die kent alleen valid time (`publishedAt`,
releasedatum), dus een `asOf` vóór de eerste assertie geeft in de DB-store
níets en in de file-store gewoon de content van toen (§0 regel 6; getest
in §8).

**As-of-preview** (S6) maakt dat tijdreizen zichtbaar: het admin-dashboard
("Time travel") opent de publieke site met een gekozen moment. Technisch:
Next **draft mode** (de bypass-cookie laat de prerendered pagina's dynamisch
renderen voor déze browser) plus een `imprint_asof`-cookie met het moment;
[preview.ts](../sites/musicbrain/src/lib/preview.ts) vertaalt dat per request
naar `ReadOptions` en elke publieke pagina geeft die door aan de store.
In-/uitstappen via `/api/preview?asOf=…&to=…` (editors only) en
`/api/preview/exit`; een banner in de site-layout markeert de preview.
Wat meereist: inhoud, menu, thema's (ook de thema-CSS in de root-layout),
default views (`_view/<type>`) en de siteconfiguratie — `getSiteConfig(opts)`
valt vóór de eerste assertie terug op de huidige config, omdat zonder
siteconfig geen pagina rendert. `readOpts()` is `{}` voor bezoekers, dus de
root-layout blijft statisch.
Beperking: widgets die zelf content ophalen (posts, list, releases…) kijken
nog naar "nu" — de kernpagina's reizen mee. Dit model migreert later naadloos naar het echte
bitemporal-register (bitemporal2026) — de site merkt daar niets van, want
alles loopt via de `ContentStore`-interface.

```mermaid
classDiagram
    class ContentStore {
        <<interface>>
        getSiteConfig()
        listProducts(opts) / getProduct(slug)
        listReleases(opts)
        listPages(opts) / getPage(slug)
        getMenu(name)
    }
    class WritableContentStore {
        <<interface>>
        listItems(type)
        getItem(type, slug, lang)
        putItem(type, slug, data, opts)
        deleteItem(type, slug, lang)
        listVersions(type, slug, lang)
    }
    class FileContentStore { v0: bestanden in git }
    class DbContentStoreBase {
        <<abstract>>
        alle lees-/schrijfsemantiek
        selectValidAt() / selectCurrent() / …
        supersede()
    }
    class DbContentStore { MariaDB: drizzle/mysql2 }
    class PgContentStore { Postgres: drizzle/node-postgres }
    class MemoryContentStore { in geheugen: tests, demo }

    ContentStore <|-- WritableContentStore
    ContentStore <|.. FileContentStore
    WritableContentStore <|.. DbContentStoreBase
    DbContentStoreBase <|-- DbContentStore
    DbContentStoreBase <|-- PgContentStore
    DbContentStoreBase <|-- MemoryContentStore
```

### Twee databasedialecten, één semantiek

Sinds september 2026 zijn er twee databasebackends achter hetzelfde contract
(§0 regel 3): **MariaDB** (MusicBrain, ongewijzigd) en **Postgres** (de
Imprint-productsite). De opzet is bewust *geen* kopie van de store:

- [db-store-base.ts](../packages/content-core/src/db-store-base.ts) bevat
  álles wat een site kan waarnemen — taal-overlay, drafts, `asOf` op beide
  tijdassen, validatie, referentiecontrole, supersede-in-plaats-van-overschrijven
  — en declareert zes abstracte rij-operaties (`selectValidAt`,
  `selectCurrent`, `selectCurrentOne`, `selectVersions`, `supersede`).
- [db-store.ts](../packages/content-core/src/db-store.ts) (`DbContentStore`)
  en [db-store.pg.ts](../packages/content-core/src/db-store.pg.ts)
  (`PgContentStore`) implementeren alleen die zes in hun dialect; elk ~100
  regels drizzle. De MariaDB-variant houdt de "JSON is LONGTEXT"-thaw, de
  Postgres-variant krijgt `jsonb` al geparsed terug.
- Het schema is per dialect een eigen bestand met **dezelfde kolomnamen**
  ([db-schema.ts](../packages/content-core/src/db-schema.ts) `mysqlTable`,
  [db-schema.pg.ts](../packages/content-core/src/db-schema.pg.ts) `pgTable`:
  `bigserial`, `jsonb`, `timestamptz(3)`), met een eigen migratiejournal
  (`drizzle/` resp. `drizzle-pg/`, `drizzle.config.ts` resp.
  `drizzle.config.pg.ts`; `npm run db:generate:pg` / `db:migrate:pg`).
- [db.ts](../packages/content-core/src/db.ts) (`openContentDatabase(url)`)
  kiest de backend op het URL-schema (`mysql://` → MariaDB, `postgres://` →
  Postgres). Dat is de enige plek in de kern die weet dat er twee dialecten
  zijn; de composition root van een site en de seed roepen alleen dít aan.
- Beide draaien **dezelfde contract- en schrijfsuite** (§8) — dat is het
  bewijs dat ze gelijk zijn, niet de code-review.
- Een derde implementatie op dezelfde basis, `MemoryContentStore`
  ([memory-store.ts](../packages/content-core/src/memory-store.ts)), houdt de
  rijen in een array. Hij haalt dezelfde lees- en schrijfsuites en is daarmee
  een bewezen stand-in voor een database: de renderer-karakterisatie (§8)
  draait erop. Niet persistent, nooit een productiebackend.

Gebruikers werken op beide databases (`DbUserStore`, `PgUserStore`), en
daarmee ook `npm run user` en de seed. Wat nog MariaDB-only is:
`npm run backup` en `npm run assets:gc`; dat staat in de backlog. Waarom Postgres
wenselijk is voor de bitemporele route: `jsonb` i.p.v. tekst, en
`tstzrange` + exclusion constraints maken de stap van bitemporal-light naar
echt bitemporeel klein.

Alle reads nemen `ReadOptions` mee: `asOf` (tijdreizen), `lang`
(taal, S9) en `includeDrafts` (previews).

**Basistaal per site** (W5/S9, [design/meertaligheid.md](design/meertaligheid.md)
laag 1). Een site zet in `imprint.config.ts` haar talen (`locales`) en haar
basistaal (`defaultLocale`; zonder: `en`). De composition root geeft de
basistaal aan de store mee en biedt beide aan als `imprint.locales` en
`imprint.defaultLocale`. Eén regel voor file-store, database-stores en admin,
in `content-core/src/lang.ts`:

```mermaid
flowchart LR
    C["imprint.config.ts<br/>locales, defaultLocale"] --> R["resolveImprint"]
    R -- "defaultLocale" --> S["store<br/>(file, MariaDB, Postgres, memory)"]
    R -- "locales, defaultLocale" --> A["admin en studio"]
    S --> P["pickByLang<br/>gevraagd → basistaal → en"]
    S --> W["itemLang(type)<br/>schrijven zonder taal"]
    A --> F["withLocaleOptions<br/>lang als keuzelijst"]
    A --> X["waarschuwing in de studio<br/>taal buiten locales"]
```

- **Lezen**: per slug de gevraagde taal, anders de basistaal, anders `en`. De
  laatste stap vindt rijen van vóór de basistaal.
- **Schrijven zonder taal**: de basistaal, voor de typen die de store per taal
  leest (`LANGUAGE_TYPES`: pagina, product, component, board-spec). Andere
  typen hebben geen eigen taal en houden het etiket `en`.
- **`Locale`** is een taalcode van twee letters, geen vaste lijst; welke talen
  een site heeft is een instelling.
- **Omzetten** van een bestaande site: `relabelLanguage` (script
  `npm run db:relabel-lang -- --to=nl`) legt elk `en`-item opnieuw vast in de
  basistaal, met dezelfde geldigheid, en beëindigt de `en`-versie. Via de
  store, dus met historie.
- Een file zonder `lang` in de content-map is in de basistaal; de seed neemt
  dat over met `--lang=nl`.

**Vaste teksten in de taal van de site** (laag 2). Knoppen, lege-lijstteksten
en datums staan niet meer in één taal in de code, maar in een catalogus per
package: `src/messages.ts`, één object per taal met dezelfde sleutels. Geen
i18n-bibliotheek; de helpers staan in `content-core/src/messages.ts`.

```mermaid
flowchart LR
    C["imprint.config.ts<br/>uiLocale (standaard: defaultLocale)"] --> I["imprint.uiLocale"]
    I --> W["WidgetContext.locale<br/>(site: widget-context.ts)"]
    I --> S["SearchPage locale=…"]
    I --> H["kop en voet van de site"]
    W --> V["viewer: messagesFor(messages, ctx.locale)"]
    V -- "teksten als props" --> E["client-eiland<br/>(carrousel, inhoudsopgave)"]
    M1["widgets-standard/src/messages.ts<br/>en · nl · pl"] --> V
    M2["runtime-admin/src/messages.ts<br/>en · nl · pl"] --> S
    M3["sites/imprint/src/messages.ts<br/>en · nl"] --> H
```

- `Catalog<T>`: Engels is verplicht en de terugval; het type van de Engelse
  teksten is het contract, dus een taal die een sleutel mist compileert niet.
  Een test per package controleert bovendien dat geen tekst leeg is.
- `messagesFor(catalogus, taal)` geeft het object; `formatDate(taal, datum,
  stijl)` schrijft een datum via `Intl`. Een kale dag (`2026-11-20`) verschuift
  niet door een tijdzone.
- `uiLocale` staat los van `defaultLocale`: de eerste is de taal van de
  knoppen, de tweede het etiket van de inhoud. Zonder `uiLocale` zijn ze
  gelijk.
- Een viewer leest de taal uit `ctx.locale`; een client-eiland krijgt zijn
  teksten als props en importeert geen catalogus.
- Een nieuwe taal is één object erbij in elke catalogus.

**Meer talen naast elkaar** (laag 4, de site-kant). Een vertaling is dezelfde
slug met een andere `lang`. De basistaal heeft geen prefix in het adres, elke
andere taal haar code als eerste segment.

```mermaid
flowchart TD
    U["/en/over-ons"] --> SP["splitLocalePath<br/>taal en · slug over-ons"]
    SP --> RO["localeReadOptions<br/>lang en, exactLang"]
    RO --> GP["store.getPage"]
    GP -- "vertaling bestaat" --> R["pagina, ctx.locale en,<br/>ctx.pathPrefix /en"]
    GP -- "geen vertaling" --> RD["redirect naar /over-ons<br/>of 404"]
    R --> PT["pageTranslations"]
    PT --> LL["languageLinks → LanguageSwitch"]
    PT --> HA["hreflangAlternates → Metadata.alternates"]
    R --> M["getMenu(main, lang en)"]
    R --> LS["localizedSite(site, en)"]
```

- Een site met meer dan één taal heeft geen terugval op `en` meer
  (`legacyFallback`): een `en`-rij is daar een vertaling. Lezen in de basistaal
  valt dus nooit op een Engelse pagina.
- `exactLang` in `ReadOptions`: alleen wat in die taal bestaat. Zonder valt
  lezen terug op de basistaal, zoals voor een widget die een gedeeld item
  toont.
- Een menu is een type met een taal (`LANGUAGE_TYPES`); de siteconfig houdt
  haar vertaalde teksten in `translations`.
- Zonder taal in de aanroep kiest de store de taal die het item al heeft
  (`langOf`): op een site die haar `en`-etiketten nog niet heeft omgezet vindt
  `getItem("menu", "main")` het menu dus nog, en een wijziging maakt geen
  tweede rij.
- Het generieke formulier onthoudt de taal waaronder een item staat
  (`originalLang`); een andere taal kiezen en opslaan verhuist het item.
- **De admin** (`runtime-admin/src/admin-server/translations.tsx`, alleen op
  een site met meer talen): `translationState` leest de versie per taal,
  `LanguageTabs` toont ze boven het formulier en in de studio. De tabs
  wisselen alleen `?lang=`, dus dezelfde route: `StudioProvider` en
  `ItemEditor` krijgen daarom een `key` met slug en taal, anders houdt hun
  clientstate de velden van de vorige taal vast. Een item
  openen in een taal die het nog niet heeft begint met `translationStart`:
  een kopie van de basistaal, als concept; pas Save schrijft. `isOutdated`
  vergelijkt de `txFrom` van vertaling en bron. Er komt geen server action
  bij, dus de routebestanden van de sites veranderen niet.
- **De lijst** (`ListScreen` → `admin/item-list.tsx`, client): de server
  geeft alle huidige versies mee met per versie of ze achterloopt; de client
  leest de gekozen taal uit `?lang=` (`useSearchParams`, dus ook hier geen
  wijziging in de routebestanden) en `listRows` (`admin/list-rows.ts`, puur)
  maakt er één rij per slug van, of met `lang=all` één rij per versie. De
  seed schrijft de basistaal eerst, anders lijkt een vertaling die vóór haar
  bron is geschreven verouderd.

Dezelfde store is ook als **JSON-API** ontsloten (`/api/content/...`, zie de
README): één catch-all route handler die de `ContentStore` aanroept, met
dezelfde query-parameters. API, site en admin kunnen daardoor per definitie
niet van elkaar afwijken.

- **GET** is read-only en publiek (alleen gepubliceerde content; `?drafts=1`
  met admin-sessie). Endpoints o.a. `products`, `components`, `board-specs`
  (`?component=`), `releases` (`?product=`), en de afgeleide
  `itinerary/<product>`.
- **POST** is de schrijfkant voor product-projecten: `Authorization: Bearer
  <INGEST_TOKEN>` (constant-time check; leeg token = schrijven uit). Eén item
  via `POST /api/content/<type>/<slug>`, een bundle via `POST /api/content`
  met `{ product?, components?, releases? }`, of assets+doc via multipart
  `POST /api/ingest/board-spec`. Elke put loopt door de zod-validatie + de
  referentiecheck en wordt een nieuwe bitemporale versie — dus ook machine-
  posts hebben volledige historie en rollback. Schrijven revalideert de
  site-cache. Een handleiding voor de consument staat in
  [mmb-ingest-guide.md](mmb-ingest-guide.md).
- **Webhook**: `POST /api/webhooks/github` (W2/S7) maakt van GitHub-releases
  release-items — HMAC-signed (`GITHUB_WEBHOOK_SECRET`), mapping
  repo→project/product in de site-config (`releaseSources`), onbekende repos
  genegeerd.
- **Metamodel**: `GET /api/meta` publiceert het contentmodel als JSON Schema
  (2020-12) per type — gegenereerd uit dezelfde zod-schema's, dus per
  definitie synchroon — plus de actieve relatieregels als referentietypen.
  Bedoeld voor externe form-builders (het bitemporal/Omnium-formulierspoor);
  een V3-vertaling kan er later naast onder `?format=v3`.
- **Feed**: `GET /feed.xml` — RSS 2.0 van de devlog (`posts/`-pagina's).

## 5. Admin (/admin)

**Momenten in een formulier:** een schemaveld met `x-imprint.datetime`
(start en end van een evenement) wordt in `SchemaForm` een
`datetime-local`; de waarde blijft de kloktijd zonder offset. Een zod-fout bij
opslaan wordt door `errorText` (`admin-server/actions.ts`) één regel per veld.

**Tijd in de admin** (`runtime-admin/src/admin/local-time.tsx`): de server
kent de tijdzone van de redacteur niet en draait zelf op UTC. `LocalTime`
rendert op de server daarom `… UTC` en na hydratie de tijd van de browser
(`useSyncExternalStore`, dus zonder hydratiefout). De velden *valid from/to*
zijn `datetime-local` in de zone van de browser; de client zet ze met
`localInputToIso` om naar een ISO-moment en alleen dat gaat naar de server
(`saveItem`, `savePageDraft`). Pluginschermen gebruiken dezelfde component
uit `@imprint/runtime-admin/admin`.

- **Auth:** scrypt-wachtwoordhashes in de `users`-tabel, HMAC-signed
  session-cookie ([auth.ts](../sites/musicbrain/src/lib/auth.ts)). Rollen:
  `admin`/`editor` mogen schrijven, `reader` niet; elke server action begint
  met `editingSession()` (§3d).
- **Formulieren uit schema's:** `contentFormSchema`
  ([forms.ts](../packages/runtime-admin/src/forms.ts)) zet het zod-schema om
  naar JSON Schema; `SchemaForm` rendert scalars als echte controls en
  complexe/recursieve velden als gevalideerde JSON-boxen. Een nieuw veld
  hoort dus in het schema, niet als los formulierveld.
- **Generieke clientcomponenten in het package** (Fase 3 stap 4):
  [runtime-admin/src/admin/](../packages/runtime-admin/src/admin/) — dialoog,
  `SchemaForm`, `MarkdownEditor`, `LoginForm`, `MenuEditor`, `ThemeEditor`,
  gebruikersbeheer, `RelationsEditor`, `ItemEditor`. Ze importeren geen
  site-module en geen server action: de action komt als prop (`action`,
  `actions`), getypeerd als `FormAction` (`useActionState`-vorm). Studio,
  planning en wiki blijven in de site (Fase 4 en 5).
- **Schermen en actions in het package** (Fase 3 stap 5, eerste helft):
  [runtime-admin/src/admin-server/](../packages/runtime-admin/src/admin-server/)
  bevat de servercomponenten `AdminGate` (geen database / login / shell),
  `DashboardScreen`, `ListScreen`, `ItemEditScreen` en `HistoryScreen`, en
  de action-implementaties (`signIn`, `signOut`, `saveItem`, `deleteItem`,
  `restoreVersion`). Alles neemt de `AdminContext` als eerste argument. De
  site houdt dunne routebestanden (`app/admin/**/page.tsx` rendert een
  scherm met `admin` en `adminActions`) en een `"use server"`-module met
  één-regel-wrappers (`loginAction = (prev, fd) => signIn(admin, prev, fd)`).
  Waarom niet gesloten over de context: een `"use server"`-bestand mag alleen
  kale async functies exporteren, dus Next registreert alleen top-level
  functies als action; en een proces-singleton zou onzichtbaar zijn. Aparte
  entry `/admin-server` naast `/admin` (client), zodat een clientbundel nooit
  `next/cache` meetrekt. Het menu komt uit `adminMenu(admin)`: de
  catalogus zegt per type waar zijn lijst hoort (`CONTENT_TYPES[type].menu`:
  groep en kopje), de site voegt haar eigen schermen toe via
  `contributions`; `AdminShell` (client) tekent wat hij krijgt. Tweede
  helft: `UsersScreen` (+ `users.ts`: aanmaken, reset, rol, verwijderen,
  eigen wachtwoord), `RelationsScreen` (+ `saveRelations`), `ViewsScreen`
  (typen met de catalogusvlag `viewable`) en `ModelScreen`. Nog in de site:
  studio (Fase 4), planning en wiki (Fase 5).
- **Sessie en preview in het package** (stap 6/7):
  [session.ts](../packages/runtime-admin/src/admin-server/session.ts) —
  `createSessionAuth(imprint)` geeft de `AdminAuth` (HMAC-cookie, naam, uren
  en secret uit de instantie, `canEdit` via de PDP); de site zet hem in zijn
  context en exporteert wat zijn eigen routes nodig hebben.
  [preview.ts](../packages/runtime-admin/src/preview.ts) — `readOpts()`,
  `getPreview()`; `previewEnter`/`previewExit` in admin-server voor de twee
  routebestanden. **Een tweede site krijgt de admin met** `lib/admin.ts`
  (context), `lib/admin-actions.ts`, `app/admin/actions.ts` en
  `users/actions.ts` (wrappers), zes routebestanden en twee preview-routes —
  zie `sites/imprint`, dat precies zo is aangesloten (Postgres).
- **Plugins** (ontwerp Fase 5): een sitebrede capability, aangezet met
  `plugins: [planningPlugin()]` in `imprint.config.ts`. De React-vrije helft
  (`ImprintPluginCore` in extension-api: contenttypedefinities,
  widgetschema's, relatieregels, menu-items) voegt `createImprint` samen —
  de typen in het register, de menu-items in het admin-menu. De React-helft
  (`ImprintPlugin` in runtime-admin: `screen`, `actions`) leest de admin uit
  dezelfde objecten (`AdminContext.plugins`). Drie vaste haken per site:
  `app/admin/[type]/page.tsx` en `[type]/[...path]/page.tsx` renderen
  `PluginScreen` als het segment geen contenttype is (URL's blijven
  `/admin/planning/<slug>`); één `pluginAction(plugin, action, ...args)` in
  `actions.ts` roept `runPluginAction`; de publieke catch-all en `/members`
  vragen eerst de plugins (`pluginPublicRoute`: in de statische route een
  redirect voor beperkte inhoud, onder /members een PDP-besluit voor de
  sessie). `AdminTypeScreen` laat een plugin die het segment claimt winnen
  van de generieke lijst. Clientonderdelen van een plugin krijgen de
  dispatcher als `call`-prop. Plugins: [plugin-planning](../packages/plugin-planning/src/index.ts)
  (twee typen met regels, bordadmin, acties, widget, pure bordlogica met
  tests; de site componeert de widget in zijn catalogus en viewers) en
  [plugin-wiki](../packages/plugin-wiki/src/index.ts) (drie typen, boomstudio,
  acties incl. publiceren, publieke route, `WikiView`; `/<wiki>/print` is de
  hele wiki als één afdrukdocument en `/<wiki>/print/<map>` één map met wat
  eronder hangt (`bookOrder(folders, pages, from)`); `Wiki.print` (all, short,
  page, off) bepaalt welke links er boven een pagina staan (`printLinks`) en of
  er een afdrukversie is. `Wiki.printAnnotations` zet `data-print-annotations`
  op de pagina; `print.css` toont dan wat `data-print="annotations"` draagt (de
  draad van plugin-annotations). In de afdrukversie hangt de wiki onder elke
  pagina `PublicRouteContext.itemExtra(item)`: de site verbindt daar de plugins
  (commonground geeft een alleen-lezen draad, `printOnly`), de wiki kent de
  annotaties niet. `bookOrder` in `book.ts` zet de boom in
  leesvolgorde) en
  [plugin-glossary](../packages/plugin-glossary/src/index.ts) (type `term`
  met samenvatting, tekst en tags; de widget `glossary` — kaarten met een
  zoekveld dat in de browser filtert, optioneel één tag — die de site in zijn
  catalogus componeert; publieke route `/terms/<slug>`) en
  [plugin-groups](../packages/plugin-groups/src/index.ts) (type `group` met
  relatie naar zijn wiki; widget `groups`; publieke routes `/groups` en
  `/groups/<slug>`, de pagina's van een groep zijn gewone pagina's onder
  `groups/<slug>/…` — G0 van design/communities.md; G1: de acties
  `status/join/leave/members/decide/setRole/createInvite/revokeInvite/redeem`
  via de dispatcher van de site, `JoinButton` als client-eiland op de
  vooraf gerenderde groepspagina — `PublicRouteContext.call` is de
  dispatcher van de site, een server-action-referentie is statisch — en
  `GroupManageScreen` voor de dynamische beheerpagina van de site; G3a: de
  acties `writePost`/`removePost` vragen de PDP met een resource
  `{type, group, author, access}` — `inProcessPdp` laat een `reader` in een
  groep uit `subject.groups` iets maken als zichzelf (`author` = het
  subject), eigen werk wijzigen en verwijderen, en als beheerder
  (`subject.manages`) alles in de groep verwijderen — typeonafhankelijk; welk
  type leden een formulier krijgen bepaalt de plugin (nu posts via
  `writePost`/`editPost`/`removePost`); `GroupPosts` is het client-eiland met formulier en knoppen —
  de statische groepspagina toont de publieke berichten, een ingelogde
  bezoeker haalt via de actie `posts` de tijdlijn op zoals híj die mag zien,
  dus met de berichten voor leden; `revalidatePath` ververst de statische
  pagina's) en
  [plugin-blog](../packages/plugin-blog/src/index.ts) (type `post` met
  datum, schrijver, tags en groep; widget `posts`; routes `/blog` en
  `/blog/<slug>`; de groepspagina leest de berichten van haar groep alleen
  op typenaam, zonder import van de plugin) en
  [plugin-events](../packages/plugin-events/src/index.ts) (type `event` met
  ISO-tijden, getoond in de `timeZone` van het evenement (standaard
  `Europe/Amsterdam`), `repeat` als tekst; widgets `events` en
  `events-map` (`placesOf` maakt per plek één punt uit `coordinates`, het
  tekenen doet `MapIsland` uit `@imprint/widgets-standard/map`); vaste
  teksten in zeven talen in `src/messages.ts`: de site geeft `locale` en
  `pathPrefix` mee aan `pluginPublicRoute`, anders geldt `uiLocale`; routes `/events` en `/events/<slug>`; "komend" wordt bij het
  renderen bepaald, dus een vooraf gerenderde pagina toont de stand van zijn
  laatste build — backlog: dagelijkse herbouw; stap b: de acties
  `status/attend/withdraw/attendees`, `AttendButton` als client-eiland op de
  statische evenementpagina, `EventAttendeesScreen` voor de dynamische
  organisatorpagina van de site; de aanmelding zelf is persoonsgegeven in
  de tabel `attendances` van de user store, met `consentAt`) en
  [plugin-annotations](../packages/plugin-annotations/src/index.ts) (type
  `annotation` naar het W3C Web Annotation-model, kernschema's in
  [annotation-model.ts](../packages/content-core/src/annotation-model.ts):
  `target[]` = `{source, field, selector[], state}` waarbij `state.sourceDate`
  de transactietijd is van de versie waarop geannoteerd werd, `body[]` =
  `TextualBody | Resource(asset)`, `motivation`; ontwerp in
  [design/annotaties.md](design/annotaties.md). Een antwoord is een
  annotatie met een annotatie als doel; de plugin loopt de keten af naar
  het wortel-item en leidt daar de leesrechten van af — een annotatie slaat
  geen `access` op. De acties `status/list/add/edit/remove/hide/history`
  lopen door de plugin-dispatcher; `AnnotationThread` is een client-eiland
  dat de site onder een item hangt; de tekst van een annotatie gaat door
  `AnnotationText` (react-markdown zonder rauwe HTML, een vaste lijst
  elementen, links met `rel="ugc nofollow"`). Daarvoor zegt een plugin-route in
  `PublicRouteResult.item` welk item ze toonde. **Beleid**: de plugin is de
  PIP — hij lost per item (`annotations`-veld) dan wel per type (config
  `targets`) op of annoteren mag en geeft dat als `on: {access,
  annotations}` aan de PDP; de generieke regel in `access.ts` ("create óp
  een leesbaar item dat het toelaat, als jezelf") beslist, en zowel het
  scherm (`status.canAnnotate`) als de schrijfactie (`add`) vragen het via
  `permit`. Verbergen en bewerken zijn versies; "gewijzigd sindsdien" is
  `state.sourceDate < txFrom` van de huidige versie van het doel, berekend
  bij het tonen — er wordt bij een wijziging van het doel niets
  overgeschreven. **De kantlijn** (stap 2): de config zegt per type
  `inline: true`, de viewer markeert zijn tekstveld met
  `data-annotation-field="body"`; `margin.tsx` indexeert de tekst van dat
  element (`dom-text.ts`: tekstknopen → één string en terug naar een
  `Range`), verankert elke segment-annotatie met `anchor.ts` (puur: citaat
  letterlijk, context en positie als scheidsrechter, anders wees), schildert
  de passages met de CSS Custom Highlight API (`::highlight(imprint-annotation)`
  in de globals van de site; geen DOM-mutaties in Reacts boom) en zet
  ballonnen absoluut naast de passage, gestapeld als ze elkaar raken; onder
  1100px een lijst met citaten. Een selectie in het veld geeft "Annoteren";
  `add` krijgt dan `{ field, selector: [TextQuote, TextPosition] }` en de
  kern valideert ze). Node-scripts gebruiken de React-vrije entries
  (`/content-types`, `/schemas`).
- **Statistieken** (kern): `UserStore.logSearch/searchStats` op de tabel
  `search_log` (zoekterm, hits, `automated`, tijdstip; geen persoon), met
  `searchLooksAutomated` (content-core/search.ts, puur en getest op de
  echte Pleio-export) als botfilter bij het loggen. `SearchPage` logt als
  de site `log` meegeeft. Het scherm `StatsScreen` hangt aan de bestaande
  `[type]`-route van elke site (`/admin/stats`), dus geen route per site;
  het menu krijgt het onder Overzicht. Bezoek: Caddy schrijft per site een
  JSON-toegangslog met ingekorte IP's en zonder Cookie/Authorization/token
  (Caddyfile.snippet), `deploy/vps/stats.sh` maakt er elk uur met GoAccess
  een HTML-rapport van (eigen database per site, dus historie voorbij de
  logrotatie), en de site leest dat uit `stats.reportDir` (een read-only
  mount) en toont het gesandboxed in een iframe. Exporteren gaat via de
  asset-route die elke site al heeft: `/api/assets/_stats/visits` (het
  rapport los, met `Content-Security-Policy: sandbox`, zodat zijn scripts
  een eigen origin krijgen) en `/api/assets/_stats/searches.csv?days=N`
  (puntkomma's, BOM, formule-tekens onschadelijk gemaakt), beide alleen
  met een redactiesessie; afdrukken is de browser, met `print:`-klassen in
  de admin-shell.
- **Plugin-opslag** ([design/plugin-opslag.md](design/plugin-opslag.md)):
  een optionele haak voor gegevens die geen content zijn en echt weg moeten
  kunnen. Een plugin declareert `storage: { migrations: { postgres: "<map>" } }`
  en levert een eigen drizzle-schema en eigen migraties in zijn package.
  `npm run db:migrate:plugins -- --site=<naam>`
  ([scripts/migrate-plugins.ts](../scripts/migrate-plugins.ts)) draait ze na
  het kernschema, elk met een eigen journal (`plugin_<naam>_migrations`,
  `migratePluginStorage` in
  [plugin-storage.ts](../packages/content-core/src/plugin-storage.ts)). De
  plugin bereikt zijn tabellen via `imprint.pluginDatabase(naam)`: die geeft de
  verbinding alleen terug aan een aangezette plugin met `storage` voor dit
  dialect. Contenttypen van plugins blijven gewoon in de bitemporele store.
- **Betalingen** ([plugin-betalingen](../packages/plugin-betalingen/src/index.ts),
  ontwerp en volgordediagram [design/betalingen.md](design/betalingen.md)):
  tickets via Mollie, met eigen tabellen in Postgres (`betalingen_*`). Regels in
  `PaymentService` boven een `PaymentStore` en een `PaymentProvider`; alleen de
  status die de server zelf opvraagt telt. `plugin-events` levert het veld
  `tickets` en weet verder niets van betalen: de site hangt `TicketForm` erin met
  `itemAction` van de publieke route. Zonder `MOLLIE_API_KEY` is er niets te koop.
- **Locatie-aanmeldingen** ([plugin-locaties](../packages/plugin-locaties/src/index.ts),
  ontwerp [design/locatie-aanmeldingen.md](design/locatie-aanmeldingen.md)): een
  bezoeker biedt een plek aan voor een bijeenkomst; eigen tabel
  `locaties_offers` (persoonsgegevens: verwijderbaar, na een jaar vanzelf weg).
  Regels in `service.ts`, drempels tegen machines in `actions.ts`. De site zet
  `VenueOfferForm` in een eigen widget en geeft de dispatcher mee via
  `WidgetContext.call`; de kaart van `widgets-standard` kreeg `onPick`. Het
  overzicht met kaart staat onder `/admin/locaties`, één aanmelding onder
  `/admin/locaties/<id>` (bewerken, status, prioriteit, notities; actie
  `update`, alleen voor redacteuren).
- **Adres en land** ([content-core/address](../packages/content-core/src/address.ts)):
  één adresvorm voor elk land, `PostalAddress` = twee vrije regels, postcode,
  plaats en een land als ISO 3166-1-code. Landnamen worden niet opgeslagen: de
  runtime kent ze in elke taal (`Intl.DisplayNames`), dus `countryName` en
  `countryOptions` leveren ze in de taal van de lezer. `addressFromOsm` zet
  een zoekresultaat van Nominatim om in die velden. De formuliervelden staan in
  `@imprint/widgets-standard/address` (`AddressFields`, gecontroleerd, de
  landnamen pas na het mounten zodat server en browser niet verschillen). In
  gebruik bij de locatie-aanmeldingen; de agenda heeft nog een vrij adresveld.
- **Prikker** ([plugin-prikker](../packages/plugin-prikker/src/index.ts), plan
  [design/prikker-en-agenda-delen.md](design/prikker-en-agenda-delen.md)): de
  eerste plugin met eigen opslag en zonder contenttypen. Vier tabellen
  (`prikker_polls`, `_options`, `_participants`, `_answers`, met cascade),
  regels in `PrikkerService` boven een `PrikkerStore` (geheugen voor tests en
  proeven zonder database, Postgres in bedrijf). Er worden geen geheimen
  bewaard, alleen hun SHA-256: de beheerlink, de deelnemerslink (afgeleid van
  de beheerlink) en per deelnemer een wijziglink. Die staan achter de `#`.
  *Vul in vanuit mijn agenda* (`busy.ts`, `from-calendar.tsx`) draait alleen
  in de browser: `ical.js` (pas geladen bij de klik) leest een `.ics`-export
  binnen het venster rond de momenten (RRULE/EXDATE/RECURRENCE-ID, VTIMEZONE
  ook met Windows-namen, VFREEBUSY; tijden zonder bekende zone in de zone van
  de deelnemer) en `suggest()` zet per moment ja/misschien/nee klaar. Er gaat
  niets naar de server tot de deelnemer verstuurt; er is geen action voor.
  Met een gepubliceerd agenda-adres (niveau B) haalt de action
  `calendarFromUrl` de agenda één keer op (`fetch-calendar.ts`: alleen https,
  geen interne adressen, gecontroleerd in de DNS-lookup van de verbinding zelf
  en bij elke omleiding, max. 10 MB en 15 s, per IP begrensd), leest hem met
  dezelfde `busyFromIcs` binnen het venster van de agendaas en geeft alleen
  bezet-blokken zonder onderwerp terug. Adres en agenda worden niet bewaard of
  gelogd. Tijdzones uit een bestand leven alleen tijdens die ene parse (de
  registry van `ical.js` is globaal, op de server gedeeld door iedereen).
  De rangschikking van de momenten is puur en gedeeld door service en
  browser (`rank.ts`): meeste ja, dan meeste misschien, dan minste nee;
  `best` bevat alle momenten die gelijk zijn aan de beste (geen schijnwinnaar
  op invoervolgorde).
  Bewerken achteraf is `PrikkerService.edit` (action `edit`, eiland
  `edit-poll.tsx`): tekst, sluitdatum en momenten erbij; momenten gaan er
  nooit af. De volgorde van momenten is die in de tijd (`optionsInTime`), niet
  de invoervolgorde, zodat een later toegevoegd moment op zijn plek staat.
  **Afspraakpagina's** (fase 4, stap 3) zitten in dezelfde plugin met eigen
  tabellen (`prikker_booking_pages`, `_requests`; migratie `0001_booking`):
  `BookingService` boven een `BookingStore`, acties `booking*` in
  `booking-actions.ts`, eilanden in `booking.tsx` op `/afspraakpagina`,
  `/afspraak#…` en `/afspraakbeheer#…`. De vrije plekken zijn puur
  (`slots.ts`: werktijden in de zone van de eigenaar, min bezet uit de agenda,
  min aangevraagde plekken, met buffer; `zone.ts` rekent wandkloktijd om
  zonder `ical.js`). De server leest de agenda van de eigenaar met dezelfde
  `fetchCalendar` + `busyFromIcs`, vijf minuten onthouden per hash van het
  adres. Het agenda-adres staat versleuteld in de database (AES-256-GCM, de
  sleutel komt uit de publieke link, die alleen als hash is opgeslagen): een
  kopie van de database geeft geen agenda-adressen. Een verzoek wordt eerst
  opgeslagen (uniek per pagina en begintijd, dus twee gelijktijdige klikken
  krijgen niet dezelfde plek) en gaat dan als iCalendar `METHOD:REQUEST`
  (`invite.ts`; `MailMessage.icalEvent`) naar de eigenaar: de aanvrager is
  ORGANIZER, de eigenaar ATTENDEE met RSVP, zodat accepteren in het
  mailprogramma de afspraak in de agenda zet en het antwoord naar de aanvrager
  gaat. Lukt de mail niet, dan wordt het verzoek teruggenomen. Er wordt nooit
  in een agenda geschreven.
  **De klok** (`tick.ts`): `prikkerTickApi` achter `POST /api/prikker` van de
  site, met het `INGEST_TOKEN` van de instance (zoals de dagelijkse
  mededelingen-mail). Cron op de VPS roept hem elk uur aan
  (`deploy.sh prikker <site>`); hij verwijdert wat over zijn bewaartermijn is
  en mailt de organisator één keer, een dag voor een agendaas sluit
  (`dueReminders`, kolom `reminded_at`).
  **De uitnodiging na het kiezen** (fase 2): action `sendInvite` →
  `beginInvite` / `beginCancel` in de service, die teruggeven wat er gemaild
  moet worden en de teller ophogen (`invite_sequence`, `invited_at`,
  `invited_option_id`; migratie `0002_invite`). Eén UID per agendaas
  (`agendaas-<deel van de hash>@<host>`) met een oplopende SEQUENCE: opnieuw
  versturen na een andere keuze verplaatst de afspraak, `METHOD:CANCEL` haalt
  hem weg. Elke deelnemer krijgt een eigen bericht met alleen zichzelf als
  ATTENDEE; de organisator is ORGANIZER en krijgt een kopie als
  `METHOD:PUBLISH`. Hele dagen gaan als `VALUE=DATE`.
  De vier pagina's onder `/prik` zijn daardoor statisch en gelijk voor
  iedereen. De eilanden lezen de code in de browser en geven hem als argument
  aan de dispatcher, zodat hij niet in logbestanden of de paginacache komt.
  Zonder geverifieerd account wacht een prikking (`pending`) tot de gemailde
  beheerlink geopend wordt. Elke prikking heeft een `delete_after` (dertig
  dagen na het laatste moment) en wordt daarna hard verwijderd.

```mermaid
sequenceDiagram
  participant O as Organisator
  participant B as Browser (eiland)
  participant D as pluginAction (dispatcher)
  participant S as PrikkerService
  O->>B: formulier /prik
  B->>D: create(input)
  D->>S: create → pending
  D-->>O: mail met /prik/beheer#<beheercode>
  O->>B: opent beheerlink
  B->>D: manage(code uit #)
  D->>S: manage → open (bevestigd)
  Note over B: deelnemerslink /prik/meedoen#<code>
  B->>D: respond(code, antwoorden) → wijzigcode
```
- **Patch-pool** ([plugin-patches](../packages/plugin-patches/src/index.ts),
  MusicBrain `doc/plans/patch-pool.md`): type `patch` met `file`/`syx` als
  `asset:`-verwijzingen (de library bewaart de bestanden, de gc ziet de
  verwijzing), `front` als optionele SVG-asset (de speelkant van de patch,
  MusicBrain `doc/plans/patch-front.md` §7), `takes` als take-groepen, `requires` (semver), `derivedFrom`
  als RelationRule; `access` is afgeleid van `pool` in een `z.preprocess`
  (voorstel → `private`, anders `public`), zodat admin en API het niet uit
  elkaar kunnen trekken. `patchesApi` is een dunne PEP voor `POST/GET
  /api/patches` (token-scope `patch:propose`; CORS: lezen zonder token vanaf
  elke origin, schrijven alleen vanaf `media.cors`): het
  lichaam (`PatchInput`) kent geen pool en geen auteur; de route zet
  `author` uit het token, `pool` uit `kind`, en vraagt `permit(create,
  {access, author, proposal: true})`. De kern kreeg daarvoor twee generieke
  dingen: toegangsniveau `private` (lezen: `author === subject.id`, of
  redactie; `contentResource` geeft `author` mee) en de regel "een voorstel
  (`proposal: true`) maak je als jezelf; eigen werk is bewerkbaar zolang
  `proposal !== false`" — zo kan een inzender zijn voorstel nooit zelf
  promoveren. De pagina's zijn een `publicRoute` (lijsten uit de
  guarded store van de bezoeker, een privé-patch via /members) met
  `PublicRouteResult.item`, zodat annotaties eronder kunnen; de demo rendert
  de site via `demo` (MusicBrain: `TakeDemo` → de take-widget), lazy
  geïmporteerd zodat `imprint.config.ts` React-vrij blijft voor scripts.
  Beoordelen: de plugin claimt `/admin/patches` met `screen`
  (moderation.tsx, kaarten met de `Demo` van de publieke pagina) en
  `actions` `moderate/answered/reject` (moderation-actions.ts): alleen met
  een redactiesessie, `permit(update)` als bij elke schrijfactie, het schema
  bewaakt "centraal = CC0"; een CC BY-patch van een ander wordt niet
  stilzwijgend CC0.
  Bijwerken (11-10): `PATCH /api/patches/<slug>` neemt óf `kind` (promoveren
  van `prive`) óf `PatchUpdate` (de inhoudelijke velden) — beide in één call
  is een 400, want welke pool zou winnen? Eén patch is één slug, dus
  bijwerken raakt identiteit, URL noch historie; het is een versie erbij.
  De regel die dat veilig maakt: **een inhoudelijke wijziging zet de patch
  terug op `voorstel`** (`JUDGED_POOLS` = experimenteel, centraal), zodat één
  goedkeuring nooit inhoud blijft dekken die daarna stil veranderde; `prive`
  en `vraag` houden hun pool. `PatchUpdate` staat voluit in schemas.ts in
  plaats van `PatchInput.partial()`: zod past een default óók onder
  `optional()` toe, dus een partial zou `tags` legen bij een body met alleen
  een titel — een test houdt de velden van de twee gelijk. Afwezig is
  "ongewijzigd", een body die niets verandert schrijft niets (een
  seed-script mag twee keer draaien), CC0 kan niet terug naar CC BY en een
  patch kan niet van zichzelf afgeleid zijn. De PEP vraagt `permit(update,
  {proposal: true})`: de schrijfactie eindigt in `voorstel`, dus het ís een
  voorstel — de auteur mag, een ander niet (een privé-patch van een ander
  geeft 404, niet 403). Verversen gaat voor alle paden tegelijk
  (`revalidate.ts`, gedeeld met de moderatie-acties), want een poolwisseling
  haalt de patch uit de ene lijst en zet hem in de andere.
  Eén uitzondering op het terugzetten (30-12): raakt de wijziging alleen
  `DESCRIPTIVE` (`title`, `description`, `tags`, `folder`) én heeft de aanvrager rol
  admin of editor, dan blijft de pool staan (`requeued: false`). Het oordeel
  ging over wat de patch doet, en wie dat oordeel geeft kon hem in het
  admin-formulier al hernoemen. Bewust niet breder ("redactie zet nooit
  terug"): het basisset-script draait met een admin-token, en een gewijzigd
  bestand, andere `requires` of een andere licentie moet langs de moderatie
  blijven gaan — één zo'n veld in dezelfde body zet de patch terug.
  Mappen en zoeken (30-12): `folder` is een vrij tekstveld op de patch (één
  map per patch, `""` = niet ingedeeld), in `PatchInput`, `PatchUpdate` en
  `GET /api/patches?folder=`; mappen zijn de indeling, tags (`as/woord`)
  de zoektermen. De volgorde van de mappen is van de site
  (`PatchesOptions.folders`), niet van de plugin. De lijsten (`/patches`,
  lab, vragen, `/admin/patches`) gaan door één client-component
  `PatchFilter` (patch-filter.tsx): de kaarten komen als gerenderde nodes
  binnen, dus de openbare lijsten blijven prerendered en de kaarten van de
  moderator houden hun serverside demo; het component beslist alleen welke
  er staan. De logica is puur en getest in filter.ts: `tagAxes`, `matches`
  ("of" binnen een as, "en" tussen assen, elk zoekwoord moet voorkomen) en
  `groupByFolder` (volgorde van de site, dan alfabet, niet-ingedeeld
  laatst) en `tagCounts`: per tag het aantal items dat overblijft gegeven
  de zoektekst en de keuzes in de *andere* assen (de eigen as telt niet
  mee, want een tweede tag daar verbreedt); 0 = grijs en uitgeschakeld. De
  hele lijst staat al in de pagina, dus dat is rekenwerk in de browser.
  `PatchesOptions.hideTag` houdt boekhoudtags van een script (MusicBrain:
  `basisset`, `mmb-…`) uit de labels en de filterknoppen; ze blijven op
  de patch, in de API en in de zoektekst.
  Doorverwijzen (30-12): `rejection.replacedBy` is de slug van de patch
  waarvan een afgewezen patch een dubbele is. `replacementOf()` volgt die
  verwijzing (ook een dubbele van een dubbele, hooguit vijf stappen, nooit
  in een kring) tot een patch die niet zelf is afgewezen. De publieke route
  antwoordt op het oude adres met een redirect; `GET /api/patches?slug=`
  geeft voor een vervangen slug de vervanger terug met `replaces: <oude
  slug>`, mits de lezer die mag zien (de auteur van de afgewezen patch
  krijgt gewoon zijn eigen patch met de reden). Het doel wordt bij het
  afwijzen gecontroleerd (`replacementRefused`: bestaat, is openbaar, is
  niet de patch zelf); het staat in `rejection` en niet als RelationRule,
  omdat het alleen betekenis heeft zolang de patch afgewezen is en met
  "Terug naar voorstel" vanzelf verdwijnt.
- **Berichten van leden** (plugin-groups): `PostForm` (client, gedeeld door
  de tijdlijn en de berichtpagina) laadt de Markdown-editor van de engine
  lui (`next/dynamic`), zodat publieke pagina's licht blijven; de editor
  krijgt `pickImage` en gebruikt dan niet de bibliotheekkiezer van de admin.
  `uploadImage` is een plugin-actie die een `FormData` aanneemt (de site
  zet `serverActions.bodySizeLimit`) en `ingestFiles` aanroept met
  `policy: { group, author }` en `kinds: ["image"]`: de upload-kern vraagt
  de PDP met die eigenschappen, en de generieke ledenregel ("maak in je
  eigen groep, als jezelf") beslist — geen aparte regel voor beelden. Een
  lid kan in `image` alleen een `asset:`-verwijzing zetten, geen externe
  URL. `PostTools` vraagt `mine(postSlug)` (dezelfde `permit`-vragen als
  `editPost`/`removePost`) en toont de knoppen; de site hangt het boven een
  item van type `post` (`ItemTools`), want de blog-plugin kent geen groepen.
- **Leden zien elkaar** (plugin-groups, `members-island.tsx`): `roster`
  geeft namen en rollen van de actieve leden als `permit(read, {type:
  "group-members", access: group:<slug>})` ja zegt — de bestaande leesregel
  voor groepsinhoud, geen nieuwe; `myGroups` de eigen groepen. Eilanden op
  de groepspagina (`GroupMembers`) en het overzicht (`MyGroups`); ze
  luisteren naar `imprint:membership`.
- **Evenementen van leden** (plugin-events,
  [member-actions.ts](../packages/plugin-events/src/member-actions.ts)):
  `agenda/writeEvent/eventInput/editEvent/removeEvent/rights`, alle met
  dezelfde `permit`-vraag als bij berichten (resource `{access, group,
  author}`); het formulier levert lokale tijden, `withZone` zet er de
  Nederlandse offset van die dag bij. De groep leest de plugin op typenaam
  (`group`), zonder import. Omgekeerd kent plugin-groups de evenementen
  niet: `groupsPlugin({ agendaTools })` laat de site een eiland in de
  agendasectie zetten (`GroupAgendaTools`), en `ItemTools` van de site hangt
  `EventTools` boven een evenement.
- **Bestanden uit Pleio** (showcase,
  [import-pleio-files.ts](../sites/commonground/scripts/import-pleio-files.ts)):
  het script leest alle inhoud, vindt de links naar Pleio-bestanden
  (`fileRefs`), haalt ze op zoals een bezoeker dat doet en geeft ze aan
  dezelfde `ingestFiles` als de admin en `/api/media` (via de Node-ingang
  `@imprint/runtime-admin/media-ingest`; een `IngestFile` mag `slug`,
  `title` en `source` meegeven). De herkomst staat in `asset.source`; de
  tabel guid → asset wordt daar bij elke run uit opgebouwd (`assetMap`),
  dus er is geen staat buiten de bibliotheek. `rewriteFiles` vervangt de
  links door `asset:<slug>`; `import-pleio` past dezelfde tabel toe vóór
  het vergelijken, zodat een herimport ze niet terugzet. Een beeldveld is
  een string: viewers tonen het via `mediaSrc` (`asset:` → de ref-route,
  framework-vrij in `@imprint/runtime-admin/media-ref`, dus ook voor
  client-componenten).
- **Mededelingen** (design/communities.md §4.4, G3c): tabel `notifications`
  in de user store (persoonsgegeven, geen content; gaat met de gebruiker
  mee) met `kind`, `title`, `href` (altijd een pad op deze site), `actor`,
  `readAt`, `mailedAt`. `UserStore.notify/notificationsOf/
  unreadNotifications/markRead` en voor de digest
  `unmailedNotifications/markMailedNotifications`.
  [notifications.ts](../packages/runtime-admin/src/admin-server/notifications.ts)
  in de engine: `notify(admin, to, input)` (slaat de actor zelf en onbekende
  namen stil over), `notifyGroup` (actieve leden), `notifyManagers`;
  `myNotifications/unreadNotifications/markNotificationsRead` voor de
  schermen. Plugins zenden waar hun acties al zijn (groups: verzoek,
  beslissing, nieuw bericht; annotations: reactie, antwoord). Voor "het
  item waar je bij schreef is gewijzigd" heeft het plugincontract de haak
  `onItemChanged(admin, {type, slug, by})`; wie een item schrijft roept
  `itemChanged(admin, …)` aan (nu: `editPost` in plugin-groups), en de
  annotatieplugin waarschuwt de annotatoren via de pagina die de annotatie
  bij het maken onthield (`target.source.href`). De site toont de teller
  via `/api/me` (per bezoeker, de pagina's blijven statisch) en de lijst op
  `/account/notifications`; openen markeert gelezen. **De digest**
  ([digest.ts](../packages/runtime-admin/src/admin-server/digest.ts)):
  `sendDigests` groepeert `unmailedNotifications()` per lid, slaat wie geen
  bevestigd adres heeft of `digest: off` koos over (wel markeren, zodat er
  geen stapel ontstaat), stelt per lid één tekstmail samen (`composeDigest`,
  puur en getest) met een afmeldlink (`createEmailToken(…, "digest-off",
  30 dagen)` → `/account/digest?token=` → `setDigest(off)`), verstuurt via
  `imprint.mail` en markeert `mailedAt`. De wekker is `POST /api/digest`
  met het ingest-token van de site; `deploy.sh digest <site>` doet die
  aanroep vanuit cron. De site houdt de SMTP-instellingen, de VPS alleen
  het schema.
- **Zoeken** ([search.ts](../packages/content-core/src/search.ts)): een
  contenttype dat gevonden wil worden geeft `search: { kinds, docs(store) }`
  mee — `kinds` zijn de soorten met hun label en voorvoegsels (`community:`,
  `groep:`, `group:`), `docs` levert per item `{kind, href, title, summary,
  text}`; één type kan meerdere soorten leveren (posts: blog, nieuws,
  update). `search(definitions, store, q)` parseert het voorvoegsel, haalt de
  documenten door de meegegeven store (de bezoeker ziet alleen wat die mag),
  eist elke term in titel of tekst en rangschikt titeltreffers eerst.
  `SearchPage` (runtime-admin) is de standaardpagina; de site mount hem op
  `/search` in zijn eigen chrome. In het geheugen, zonder index: bij meer
  dan enkele duizenden items komt Postgres full-text search (backlog).
- **Leden** (design/communities.md §4.1, G1): `UserStore` kent naast de
  redactie-accounts ook geregistreerde leden — `register(name, email,
  password)` maakt een `reader` met een onbevestigd adres, `verify()` accepteert
  naam of e-mailadres, `createEmailToken/consumeEmailToken` zijn de
  eenmalige maillinks (alleen de hash opgeslagen, met doel en vervaltijd).
  Lidmaatschap is persoonsgegeven, geen content: de tabel `memberships`
  (groep, gebruiker, rol owner|manager|member, status requested|active,
  wie besliste) en `invites` (uitnodigingslinks, alleen de hash), met
  `join/setMembership/leave/createInvite/redeemInvite` op dezelfde store —
  in beide dialecten, bewaakt door de contractsuite. Mail: `mail` in
  `imprint.config.ts` → `imprint.mail` (nodemailer, design/mail.md); zonder
  relay toont de ontwikkelomgeving de link en zegt productie dat mail niet
  is ingesteld. De ledenlogica (registreren met honeypot en snelheidsgrens
  per IP en per doel, bevestigen, wachtwoord vergeten met een `reset`-token
  van twee uur, inloggen op de site, profiel) staat in
  [members.ts](../packages/runtime-admin/src/admin-server/members.ts); de
  site wikkelt haar in "use server"-acties en routes onder `/account`.
  Een site in een andere taal (de taaltraining: `/<ui>/account`) geeft een
  eigen pad en eigen mailteksten mee (`MemberOptions`) en toont bij een
  mislukte actie haar eigen zin voor de `code` die terugkomt
  (`MemberErrorCode`; bij `rejected` zegt `error` in het Engels wat de user
  store weigerde). `deleteOwnAccount` laat een lid zichzelf verwijderen na het
  wachtwoord; voor redactie-accounts blijft dat `/admin/users`.
- **Drie niveaus** (design/communities.md §4.2, G2): `Access` is een string
  `public | restricted | group:<slug>` (regex, met `x-imprint.access` als
  hint voor de formulieren); `userSubject(name, role, groups)` geeft de PDP
  de actieve groepen van de gebruiker, `inProcessPdp` laat `group:x` alleen
  toe aan leden van x en aan admin/editor, `restricted` aan elke ingelogde.
  `permit`/`permitted`/`guardReads` behandelen alles wat niet `public` is
  als te beslissen. `withAccessOptions(schema, groups)` (forms.ts) maakt van
  het veld een keuzelijst met de groepen (`accessGroups(admin)`); de wiki-
  studio krijgt dezelfde lijst. `subjectFor(admin, session)` bouwt het
  subject met groepen; de site geeft het via `PublicRouteContext.subject`
  aan de plugins onder `/members`. De showcase-route `/members/[...slug]`
  rendert per verzoek: plugins eerst (met het subject), dan
  `storeFor(subject).getPage`; de publieke catch-all stuurt een bestaand
  niet-publiek item ernaartoe (`readStore`), zonder sessie naar de login.
- **AdminContext** ([admin-context.ts](../packages/runtime-admin/src/admin-context.ts)):
  wat de gedeelde admin van de site krijgt, in één object — de instantie
  (stores, users, PDP, catalogus, assets, sessie-instellingen, secrets), de
  sessie (`auth.getSession`/`editingSession`, door de site geleverd omdat die
  het request leest), de formulieren per contenttype en per widget
  (`forms.content`, `forms.widgets`) en de admin-bijdragen van site en
  plugins (`contributions`, nog leeg). De site bouwt hem in
  [lib/admin.ts](../sites/musicbrain/src/lib/admin.ts); de itemeditor en de
  studio lezen hun formulieren er nu uit. Stap 5 verhuist de routes en
  actions en geeft ze alleen nog dit object.
- **Studio in het package** (Fase 4): `PageStudioScreen`
  ([studio-screen.tsx](../packages/runtime-admin/src/admin-server/studio-screen.tsx))
  met de actions in `studio-actions.ts` en de draftopslag in `drafts.ts`
  (sleutel per instantie, gebruiker en pagina); de clientonderdelen in
  [admin/studio-parts.tsx](../packages/runtime-admin/src/admin/studio-parts.tsx),
  de pure layoutoperaties in `@imprint/runtime-admin/studio`. Wat een site
  levert (`AdminContext.studio`): `viewers` (zijn widgetcomponenten),
  `chrome` (één component om het canvas — MusicBrain zijn `SiteChrome` in de
  inert-stand, de Imprint-site header en footer; besluit in het
  revisievoorstel, Fase 4) en optioneel `editor` (zijn widget-editorkeuze,
  default de schemaform). Het package bouwt de `WidgetContext` voor het
  canvas zelf, als de ingelogde redacteur: `storeFor(subject)`,
  `guardReads(writableStore)` en de leesopties van de preview plus drafts.
  De studio-actions komen als props binnen (`AdminActions.studio`), net als
  de andere actions. De rijke editors van de standaardwidgets (table,
  gallery/carousel, map) staan in
  [widgets-standard/src/editors.tsx](../packages/widgets-standard/src/editors.tsx)
  (`standardEditors`); een site spreidt ze in zijn eigen editor-map
  (MusicBrain: plus board en kanban) en geeft die als `WidgetEditorFor` mee.
- **Studio (pagina-editor):** WYSIWYG-achtig, Pleio/Gutenberg-stijl. Het
  canvas ís de pagina: de echte widget-viewers, met echte data, binnen de
  echte site-omlijsting (`SiteChrome`, gedeeld met de publieke layout).
  Klik op een widget → links een sidebar met zíjn editor; een wijziging
  gaat (gedebounced) naar een **serverside draft** en het canvas rendert
  opnieuw — direct effect, zonder dat er iets is gepubliceerd. "+"-balken
  voegen rijen toe, "+"-stroken vakken links/rechts; pas "Save" assereert
  de draft als nieuwe versie in de store.
- **Menu-editor:** genest lijstje; een item wijst naar een pagina (dropdown
  met echte pagina's), een URL, of niets (groepslabel).
- **History:** alle versies per item, met restore.

```mermaid
sequenceDiagram
    participant S as Sidebar (client)
    participant A as draftOpAction
    participant D as Draft (server, per gebruiker+pagina)
    participant C as Canvas (server components)

    S->>A: op (bijv. widget-config, rij toevoegen)
    A->>D: applyOp(draft, op)
    S->>C: router.refresh()
    C->>D: lees draft
    C-->>S: canvas opnieuw gerenderd (echte viewers)
    Note over S,C: pas "Save" → putItem(draft) = nieuwe versie
```

Bij het opslaan laat `dropUnfilled()` (`studio/layout-ops.ts`) de blokken weg die zijn toegevoegd en nooit
ingevuld: een lege config die het schema van de widget weigert. Zo'n blok toont niets en mag een pagina niet
tegenhouden. Een blok met inhoud die niet klopt blijft staan en geeft de fout van `WidgetTypeRegistry.parse()`,
als "veld: melding".

## 6. Omgevingen & deploy

```mermaid
flowchart LR
    subgraph dev["Lokaal (dev)"]
        NX["next dev :3000 (musicbrain)"] --> MDBL[("MariaDB 10.11<br/>docker compose, :3306")]
        NXI["next dev :3100 (imprint)"] --> PGL[("Postgres 17<br/>docker compose, :5434")]
    end
    subgraph vps["VPS (prod) — Caddy ervoor"]
        CMB["container musicbrain<br/>127.0.0.1:3000"] --> PGP[("Postgres 17<br/>database per site")]
        CIM["container imprint<br/>127.0.0.1:3100"] --> PGP
    end
    GH["GitHub (git)"]
    dev -- "push<br/>code + drizzle-migraties" --> GH
    GH -- "deploy.sh: pull → db:migrate:pg<br/>→ docker build → up" --> vps
```

- **Productie** is de VPS: git levert de bron, per site één container-image
  (standalone Next-server), één Postgres met een database per imprint, uploads
  op een volume, Caddy voor TLS. De compositie van een imprint is buildtime
  (widgets, CSS), dus een deploy is een nieuwe image; content zit in de
  database. De build leest die database (SSG) en draait daarom op de VPS.
  Runbook en afwegingen: [deploy-vps.md](deploy-vps.md). Tot september 2026
  was productie Plesk (Passenger → `server.js`, MariaDB); die host heeft
  Node.js uitgezet.
- **Fundament** (Kubernetes, cg-test): een tweede doel voor sites die per
  verzoek renderen (eerst de inrichtings-UI). Kustomize in `deploy/k8s/`
  (`base/` per site gelijk, een overlay per site): HTTPRoute op de gedeelde
  gateway, database in het CloudNativePG-cluster `pg-main`, uploads in een
  Ceph-bucket, migraties als Job met het tools-image. Runbook:
  [deploy-fundament.md](deploy-fundament.md).

- **Code en schema** reizen via git: `db:generate` maakt van een wijziging
  in [db-schema.ts](../packages/content-core/src/db-schema.ts) een
  SQL-migratie in `drizzle/`; elke omgeving haalt zichzelf bij met
  `db:migrate`. Voor Postgres: `db-schema.pg.ts` → `db:generate:pg` →
  `drizzle-pg/` → `db:migrate:pg`. Een schemawijziging hoort dus in **beide**
  schemabestanden (zelfde kolomnamen), met een migratie per journal.
- **Lokale databases**: `npm run db:up` start MariaDB (poort 3306) én
  Postgres (poort **5434**, omdat 5432 en 5433 lokaal vaak al bezet zijn door Omnium); de
  Postgres-container maakt bij de eerste start ook `imprint_test` aan
  (`docker/pg-init.sql`).
- **Content** wordt níet gesynct: de productie-database is de bron van
  waarheid; `db:seed` importeert de bestanden éénmalig (idempotent — draait
  hij nogmaals, dan wordt dat een nieuwe versie in de historie).
- Publieke pagina's zijn prerendered (SSG); admin-saves legen de cache en
  nieuwe pagina's renderen on demand — geen rebuild nodig.
- **CI**: GitHub Actions ([ci.yml](../.github/workflows/ci.yml)) draait
  typecheck + lint + tests + build bij elke push/PR, alleen voor wat er
  veranderd is: [scripts/verify.mjs](../scripts/verify.mjs) bepaalt dat
  (een wijziging in `packages/` of de package-bestanden van de root raakt
  elke site, een wijziging in `sites/<naam>/` alleen die site, docs en
  deploybestanden geen). De packages zijn één job, de sites een matrix die
  naast elkaar draait, met de Next-cache van de vorige run. De browsertests
  (de admin via MusicBrain) draaien alleen als de engine of MusicBrain
  verandert, met Chromium uit de cache. Lokaal maakt `npm run verify`
  dezelfde keuze. De build draait zonder `DATABASE_URL` en valt dus terug op
  de file-store — precies de v0-belofte "een checkout bouwt zonder database".
  `gh pr checks <nr>` toont per site een eigen check (`site (paratmos)`).
- **Backups**: `npm run backup` (Node-only; hele bitemporale historie +
  users + assets, retentie) — zie [backups.md](backups.md); asset-wezen
  opruimen met `npm run assets:gc` (houdt alles wat óóit gerefereerd is).

## 7. Nieuwe site ("imprint") toevoegen

De repository bevat naast MusicBrain een tweede site onder `sites/imprint`:
de publieke productsite van Imprint zelf. Ze draait op een eigen
**Postgres**-database (`DATABASE_URL`, §4), zonder URL op de eigen
`content/`-map, en deelt met MusicBrain alleen de engine-packages. De vaste
routes (`/`, `/mogelijkheden`, `/over`, `/voor-opdrachtgevers`) zijn code; alle andere
pagina's komen uit de contentstore en lopen door dezelfde engine-renderer als
MusicBrain, met een eigen selectie van acht standaardwidgets. Dat was het
exitcriterium van Fase 2. Een admin heeft de site nog niet (Fase 3).

Welke bronversie een vertaling volgt, staat in een eigen kerntype `translation`
(`content-core` `TranslationSchema`, sleutel `translationKey(type, slug, taal)`).
De admin schrijft het bij een nieuwe vertaling (`saveItem`, `savePageDraft`) en
bij *Checked* (`markTranslationCurrent`, een optionele actie die alleen een
meertalige site aansluit); `isOutdated(vertaling, bron, record)` vergelijkt
met die versie. `CompareScreen` (`/admin/<type>/compare/<slug>`, een dun
routebestand per meertalige site) zet origineel en vertaling naast elkaar: een
pagina twee keer door de viewers, rij naast rij als de opbouw gelijk is, met
de sinds de gevolgde versie gewijzigde rijen gemarkeerd (`compare-state.ts`).
De studio kan hetzelfde tijdens het bewerken: `PageStudioScreen` krijgt
`beside` (queryparameter `?lang=nl&beside=en`, doorgegeven door het
edit-routebestand van de site) en zet de opgeslagen versie van die taal
alleen-lezen naast het canvas, met een eigen `WidgetContext` in die taal en
dezelfde uitlijning en markering uit `compare-state.ts`. `BesideTabs` biedt
elke andere taal met een versie aan; `LanguageTabs` houdt de keuze vast bij
een taalwissel en wisselt de twee om als je de taal ernaast kiest.

**Alleen de wijzigingen vertalen.** `translate/changes.ts` (puur) bepaalt
uit drie versies — de bron zoals de vertaling haar kent (de gevolgde versie),
de bron nu en de vertaling — welke teksten blijven en welke opnieuw moeten:
dezelfde brontekst op dezelfde plek houdt haar vertaling, een verplaatst blok
vindt haar terug op de brontekst, de rest is een wijziging. Elke tekst heeft
daarvoor een plek (`pageSegments` geeft `paths`). De vertaaldienst krijgt
bij een gewijzigde tekst de oude brontekst en de bestaande vertaling mee
(`TranslationHint`), zodat Claude bijwerkt in plaats van opnieuw schrijft.
`proposeTranslations` maakt per achterlopende taal een voorstel in de tabel
`translation_proposals` van de user-store (één per pagina en taal; de hele
pagina als JSON, de gewijzigde teksten, en de bron- en vertaalversie waarvan
het gemaakt is). `acceptProposal` bewaart het als nieuwe versie en schrijft
het `translation`-record, maar alleen zolang beide versies nog de huidige
zijn; `editProposal` zet het in het studioconcept. Het reviewscherm is
`TranslationChangesScreen` (`/admin/page/changes/<slug>`), met
`wordDiff` voor de markering. Een site zet het aan met
`AdminActions.translations` en een routebestand naast `compare`.

```mermaid
flowchart LR
  S[Bron opgeslagen] --> B{vertaling achter?}
  B -->|ja| P[planChanges: gevolgde bron, bron nu, vertaling]
  P -->|gewijzigde teksten + hints| T[Claude of DeepL]
  T --> V[(translation_proposals)]
  V --> R[Reviewscherm]
  R -->|Accept| N[nieuwe versie + translation-record]
  R -->|Edit| D[studioconcept]
  R -->|Discard| X[weg]
```

**Vertalen op verzoek.** `translateDraft` (studio-action, optioneel in
`StudioActions`: een site die het aanbiedt zet de wrapper erbij) vult het
concept met een vertaling van een opgeslagen versie. `translate/segments.ts`
(puur) verzamelt de lezersteksten van een pagina — titel, beschrijving, body
en de tekstvelden van widgetconfigs, gelezen met hun schema zodat enums,
afbeeldingen, tags en adressen blijven staan — en zet de vertalingen terug;
interne links krijgen het taalprefix. `translate/providers.ts` kent twee
diensten, elk alleen aangeboden als de sleutel in de omgeving staat:
Claude (`TRANSLATE_ANTHROPIC_API_KEY`, officiële SDK, JSON-uitvoer volgens
schema) en DeepL (`TRANSLATE_DEEPL_API_KEY`). Foutmeldingen bevatten nooit de
sleutel. Op de VPS komen de sleutels per site uit `.env`
(`VEDATOUR_ANTHROPIC_API_KEY`, `VEDATOUR_DEEPL_API_KEY`). De aanroep van Claude
zelf staat in `src/claude.ts` en wordt gedeeld met de controle hieronder.

**Controle van HTML-pagina's.** `media/html-check.ts` (puur, parser `parse5`)
leest een HTML-bestand bij het uploaden en geeft bevindingen op drie niveaus:
`look`, `stopped` (volgt uit `HTML_CSP`; verandert die, dan ook de regels) en
`note`. Ze staan in `AssetRecord.html.findings` en houden niets tegen: de
bescherming is de sandbox, niet deze controle. Op verzoek van een beheerder
beoordeelt Claude de pagina (`media/html-review.ts`) via
`POST /admin/upload?review=<slug>`, dus zonder nieuwe route per site. De pagina
gaat mee als materiaal, zonder data-URI's; het antwoord volgt een schema, wordt
alleen als tekst getoond en staat in `html.review`. Een vervangen bestand krijgt
nieuwe bevindingen en verliest de beoordeling. De kosten staan bij de
beoordeling, niet in `translation_log`.

**Wat een vertaling kost.** `translateWithUsage` geeft naast de teksten het
verbruik terug. Bij Claude zijn dat de tokens uit `response.usage` (alle
pogingen uit `usage.iterations` als een ander model het overnam), maal de
catalogusprijs van het model dat antwoordde (`CLAUDE_PRICES`, dollars per
miljoen tokens); een model zonder bekende prijs geeft tokens en geen bedrag.
Bij DeepL is het het aantal verstuurde tekens. `translateDraft` schrijft dat
met `UserStore.logTranslation` in de tabel `translation_log` (wie, pagina,
van/naar, dienst, model, tokens, tekens, kosten in miljoensten van een
dollar; geen teksten, 400 dagen bewaard) en geeft één regel terug die de
studio na de herlaadbeurt toont (`sessionStorage`). `StatsScreen` telt het
per periode op met `translationStats`.

De site is tweetalig (design/meertaligheid.md laag 4): Nederlands zonder
prefix, Engels onder `/en` met dezelfde slugs. Elke vaste route is een dun
routebestand per taal (`app/over/page.tsx`, `app/en/over/page.tsx`) dat
dezelfde view uit `src/views/` rendert met een `locale`; de tekst staat per
taal in `src/texts/` (een `Catalog`, dus een ontbrekende sleutel compileert
niet). De pagina's uit de store zijn vertaalde items en lopen door
`app/[...slug]` en `app/en/[...slug]`; een Engels adres zonder vertaling
stuurt door naar het Nederlandse. `src/lib/locale.ts` bundelt de adressen,
de taalkeuze en de `hreflang`-alternates. `app/en/layout.tsx` zet alles in
`<div lang="en">`; er is één root-layout.

```mermaid
flowchart LR
    R1["app/over/page.tsx<br/>locale nl"] --> V["views/over.tsx"]
    R2["app/en/over/page.tsx<br/>locale en"] --> V
    V --> T["texts/over.ts<br/>nl · en"]
    V --> C["SiteHeader<br/>taalkeuze + menu per taal"]
    S1["app/[...slug]"] --> P["views/content-page.tsx"]
    S2["app/en/[...slug]"] --> P
    P --> ST[("store: page nl / en")]
    P --> W["widgets<br/>ctx.locale, ctx.pathPrefix"]
```

Sinds december 2026 zijn `/praktijk` en `/merk` opgegaan in andere pagina's:
`next.config.ts` stuurt `/praktijk` permanent door naar `/gemaakt-met` en `/merk`
naar `/over#merk`. De ontwerpprincipes van de praktijkpagina staan op
`/mogelijkheden`.

De site heeft drie eigen domeinwidgets. De eerste is **`showcase`** (schema `ShowcaseConfig` in
`src/widgets/registry.ts`, viewer `src/widgets/showcase.tsx`), de galerij op
`/gemaakt-met`. De sites staan als items in de widgetconfig (naam, omschrijving,
adres, schermafbeelding, plugins, thema, status), dus een site erbij is een
bewerking in de studio en geen code. De schermafbeeldingen staan in
`public/showcase/`; een item zonder adres (een besloten site) krijgt geen link.
De pagina zelf staat in `content/pages/gemaakt-met.json` en komt met de seed in
de database.

De tweede is **`plugins`** (schema `PluginCatalogConfig`, viewer
`src/widgets/plugin-catalog.tsx`), de plugincatalogus op `/plugins`
(`content/pages/plugins.json`): een kaart per plugin met wat hij meebrengt en
de sites die hem gebruiken. Het `id` van een kaart is de pluginnaam, en de
plugintags in de galerij linken daarheen (`/plugins#<naam>`). Een kaart kan
een beeld hebben (`public/plugins/`) en linkt per site naar de plek waar de
plugin daar te zien is. De catalogus is
content en leest de packages niet uit: de test van de site bewaakt dat er
twaalf kaarten zijn, dat elke plugin die de galerij noemt een kaart heeft, en
dat een kaart precies de sites noemt die hem in de galerij gebruiken.

De derde is **`widgets`** (schema `WidgetCatalogConfig`, viewer
`src/widgets/widget-catalog.tsx`), de widgetcatalogus op `/widgets`. Die is
niet uit content opgebouwd maar uit de bibliotheek zelf: de viewer loopt bij
het bouwen over `standardWidgets` en toont per widget `label`, `name`,
`version`, `help`, de velden (uit `z.toJSONSchema` van het configschema) en
het **voorbeeld**, getekend door de echte viewer uit `standardViewers`.

Daarvoor kent het widgetcontract een optioneel veld:
`WidgetTypeDef.example` (`content-core/src/widgets.ts`), een geldige config
die de widget laat zien zonder site-inhoud of netwerk. De voorbeelden van de
standaardwidgets staan in `widgets-standard/src/examples.ts` (afbeeldingen
als inline SVG, dus op elke site gelijk); een widget die zo niet te tonen is
staat met de reden in `standardWidgetsWithoutExample`. De test
`widgets-standard/test/examples.test.ts` eist dat elke standaardwidget in
precies één van de twee staat, haalt elk voorbeeld door `configSchema.parse`
en laat de viewer het tekenen. De studio gebruikt `example` nog niet.

```mermaid
flowchart LR
    subgraph shared["engine + bibliotheek"]
        REN["@imprint/runtime-admin<br/>PageRenderer"]
        STD["@imprint/widgets-standard"]
    end
    subgraph mb["sites/musicbrain"]
        MBC["catalogus<br/>20 standaard + 10 domein"]
        MBDB[("MariaDB")]
    end
    subgraph imp["sites/imprint"]
        IMC["catalogus<br/>8 standaard"]
        IMDB[("Postgres")]
    end
    MBC -. kiest .-> STD
    IMC -. kiest .-> STD
    MBC --> REN
    IMC --> REN
    MBDB -- ContentStore --> REN
    IMDB -- ContentStore --> REN
```

Een derde site, `sites/commonground`, is de **Common Ground-showcase**
([design/communities.md](design/communities.md)): géén vaste routes, alles
uit de store. Drie patronen die ook voor andere sites bruikbaar zijn:

- **Chrome als content**: het menu is de `menu` `main` (met `children` als
  uitklapmenu), de footer is de pagina `_footer`, door dezelfde
  `PageRenderer` getekend; slugs met `_` zijn bouwstenen, geen pagina's.
- **Wie kijkt, zonder dynamische pagina's**: de header vraagt in de browser
  `/api/me` (sessie + `canEdit`) en toont dan avatar, bel en het potlood
  naar de studio; de pagina's zelf blijven SSG.
- **Stijl per widgettype zonder engine-wijziging**: de site verpakt elke
  viewer in `<div data-widget="<type>">` (`src/widgets/components.tsx`), zodat
  `globals.css` bv. het kaartkader van tekstwidgets kan weghalen.

De inhoud komt uit Pleio: `scripts/import-pleio.ts` leest de GraphQL-API,
zet TipTap-JSON om naar Markdown en Pleio-rijen (12 kolommen) naar
`PageLayout`-rijen, en schrijft via de `WritableContentStore`.

```mermaid
flowchart LR
    P["Pleio GraphQL<br/>site + pages"] --> I["import-pleio.ts<br/>TipTap → Markdown<br/>rows → cells"]
    I -- putItem --> DB[("Postgres<br/>commonground")]
    DB -- ContentStore --> R["PageRenderer<br/>+ data-widget-viewers"]
    R --> S["commonground.imprint-engine.nl"]
```

Een vierde site, `sites/omnium`, is een **informatiesite over Omnium**
(Nederlands): dezelfde opzet als de showcase in klein, zonder plugins. De
startpagina is de pagina `home`, het menu de `menu` `main`, alle andere
pagina's lopen via `src/app/(site)/[...slug]`; de chrome (`(site)/layout.tsx`)
en de studio-chrome lezen hetzelfde menu. De beginteksten staan in
`content/` en gaan met `db:seed --site=omnium --only=site,page,menu` de
database in; Studio-schermafbeeldingen staan als `public/shots/*.png` en
worden met een gewoon pad in de image-widget gebruikt.

**Presentaties** (`@imprint/plugin-presentations`): het contenttype
`presentation` bewaart per slide de html (één `<section>` op een vast canvas
van 1920×1080, alleen inline stijlen) en apart de notities. De widget leest
het deck server-side en geeft alleen de html door aan de speler
(`deck-player.tsx`, client: schalen met een ResizeObserver, hash, toetsen,
volledig scherm); de notities verlaten de server dus nooit. `sanitizeSlide`
(allow-list van elementen en attributen, geen scripts/handlers/`javascript:`/
`data:`/`url()`) draait bij de import en bij elke weergave. `importDeck`
vertaalt het Slides-formaat (Claude-artifact) en wordt per site aangeroepen
(Omnium: `scripts/import-deck.ts`, maakt desgewenst een pagina en een
menulink als die nog niet bestaan).

**Het Omnium-register** (`@imprint/plugin-omnium`, alleen lezen; ontwerp in
[design/omnium-inrichting.md](design/omnium-inrichting.md)): de enige plugin
met een **externe bron**. Imprint bewaart geen kopie; de site leest bij elk
verzoek het register.

```mermaid
flowchart LR
    R["route /inrichting/[...path]<br/>(site)"] --> P["omniumPage()"]
    P --> I["Inrichting<br/>(per verzoek, React cache)"]
    I --> C["OmniumRegister<br/>GET /full/&lt;pad&gt;, Bearer omt_…"]
    P --> D["DefaultView _view/omnium-&lt;pad&gt;<br/>of de ingebouwde weergave"]
    D --> W["omnium-lijst · omnium-detail"]
    W --> I
```

- `client.ts`:
  - haalt alle pagina's op en neemt de enige array uit het antwoord, want het
    meervoud kan een spatie hebben;
  - geeft `peiltijdstip` en `geldigOp` mee;
  - zet elke fout om in een `OmniumRegisterError` met de status. Een 401 wordt
    een zichtbare melding, nooit een lege lijst.
- `register.ts`: de vorm van een `/full`-record. Elk gegevenselement en elke
  relatie is een array van hubs, met de versies onder `data`. Geldig is wat
  niet is afgevoerd, en bij meerdere versies telt de laatste `opvoer`. Het doel
  van een relatie is de `_id`-kolom die niet van de eigenaar is (`doel_…` gaat
  voor).
- `inrichting.ts`: de typen en hun **stabiele sleutels**. Id's overleven een
  nieuwe vulling van het register niet, dus URL's bevatten nooit een id.
  Sleutels worden exact vergeleken over de hele lijst, in de client, want het
  filter van het register is een ILIKE op id-kolommen. Een sleutel die niet
  uniek is, geeft een fout (`AmbiguousKey`).
- De route staat in de **site**, omdat de site de viewers samenstelt:
  `omniumPage({ path, viewers, ctx })` geeft de render, of null voor een 404.
- Tests (`npm test --workspace=@imprint/plugin-omnium`) draaien tegen een
  synthetische fixture in `/full`-vorm.
- **Dienstenmodule** (Fundament `docs/ai-modelvoorstel-uit-pdc.md`). Twee
  schermen in de site onder `/diensten`, achter de login; de logica staat in
  de plugin.
  - `diensten-bronnen.ts` leest de open bronnen. De UPL is één CSV, een dag
    gecachet; per product alle grondslagen, met het BWB-nummer en het artikel
    alleen als ze in de jci-link staan. De Samenwerkende Catalogi (SRU,
    `overheid.authority="<gemeente>"`) worden per gemeente in één verzoek
    opgehaald en een dag bewaard. Combineren met de productnaam kan die
    zoekdienst niet, dus filtert de plugin zelf op de UPL-URI of de titel.
  - `voorstel.ts` (`StudioLezer`) leest een branch: `views.json`,
    `diagram.svg`, `vergelijk` en `model/<profiel>` van de Studio-API.
    Dat gaat met het leesaccount van de site (`inrichting.imprint`:
    `OMNIUM_STUDIO_TOKEN`, anders `OMNIUM_REGISTER_TOKEN`), nooit met het
    schrijfaccount. Het model wordt op de server nagespeeld en is dus actueel.
    Daaruit komen de namen ("A → B" voor een pijl), de beschrijvingen en de
    beslistabellen (`fromBron`).
  - Een diagram wordt getekend uit dat nagespeelde model, via
    `POST /api/render/svg`. Die route is openbaar, tekent alleen wat je
    meestuurt en krijgt dus geen token. `diagram.svg` en `views.json`
    lezen de snapshot, die kan achterlopen; een nieuw diagram geeft daar 404.
    De diagramlijst neemt daarom ook de diagrammen van de nagespeelde
    profielen mee (`alleWeergaven`). Alleen als naspelen mislukt, valt de
    route terug op `diagram.svg` (header `x-omnium-bron: snapshot`) en
    meldt de pagina dat. `verschilGroepen`
    deelt de verschillen in zoals de MCP-tool; sinds studio 0.68 geeft
    `vergelijk` ook `van`/`naar` (pijlen, kruisverbanden) en per
    beslistabel `regels {nieuw, gewijzigd, weg}` (`verschilNaam`,
    `regelsTekst`).
  - Herkomst van een regel: een kruisverband (`soort` "komt voort uit") van
    een regel (`deel.soort = "regel"`) naar bijvoorbeeld een wetsartikel met
    `data.url`. De nagespeelde profielen hebben geen kruisverbanden. Daarom
    neemt `huidigeVerbanden` die van de opgeslagen snapshot
    (`GET /projecten/:id`, `inhoud.kruisverbanden`), plus de wijzigingen van
    de branch uit `vergelijk` (id `<profiel>::<element>#regel:<id>##…`).
    `herkomstPerRegel` maakt daar per beslissing en regel een lijst van.
    In het plaatje van een beslissingsdiagram tekent `metVerwijzingen` ze
    als DMN-kennisbronnen (`knowledgeSource`) met een authority requirement
    (`authReq`) naar de beslissing, één per beslissing en artikel, in een
    kolom rechts. Dat gebeurt op een kopie van het nagespeelde profiel die
    alleen naar `POST /api/render/svg` gaat; het model blijft ongemoeid.
    Lukt het lezen van de verwijzingen niet, dan komt het diagram zonder. `studioLink` maakt de deep
    link; de host is `OMNIUM_STUDIO_URL`.
  - `diensten-view.tsx` bevat de twee pagina's.
  - Een diagram komt via de site-route `/diensten/voorstel/diagram` als
    `<img>`, met een sandbox-CSP. Het token blijft op de server en externe
    SVG komt nooit in de DOM.
- **Materiële tijd**: `/full` geeft van een materieel gegevenselement alle
  voorkomens terug, elk met `aanvang` en `einde`. Een uitrol heeft zo een hub
  "bezig" met een einde en een hub "geslaagd" die daar begint. `Inrichting`
  houdt bij het laden alleen de hubs die nu gelden, of op `geldigOp`.
  - Een record kan zelf ook `aanvang`/`einde` hebben (een beëindigde
    tekening). `Inrichting.list()` laat zo'n record dan weg buiten die
    periode. Beëindigd is niet afgevoerd: op een eerdere `geldigOp` is het er
    nog.
  - `aanvang`/`einde` kan een lijst of één object zijn. Een gecorrigeerd
    einde is een nieuw voorkomen en het oude krijgt een afvoer. Van de
    levende voorkomens telt de laatste `opvoer`, daarna de hoogste `versie`.
- **Bronnen** (model v3): de richting staat op de artefactsoort (`bron`,
  `gegenereerd` of `weergave`; leeg telt als gegenereerd).
  - `artefact_bronnen` wijst van een resultaat naar zijn bron (rol `bron`) en
    van een tekening naar haar bron (rol `weergave-van`). De weg terug, van
    bron naar tekening, zoekt `weergavenVan()` op.
  - Bronnen en tekeningen hebben geen doelcomponent en krijgen een adres onder
    hun versie.
  - Een tekening is SVG van de render-service. De widget `omnium-tekening`
    zet die inline na `sanitizeSvg` (allow-list, uit `widgets-standard`).
- **Datums van materiële tijd**: een `aanvang` of `einde` zonder tijd is een
  kalenderdag. De vergelijking gebeurt per Nederlandse dag
  (`Europe/Amsterdam`), en de einddag telt mee. Met een tijd erbij vergelijkt
  `validAt()` instanten, en is het einde exclusief.
- **Live adres**: `liveUrl()` geeft voor een formulier
  `<host van de laatste uitrol-doelUrl>/<slug>/`. De slug komt uit
  `forms.json` in de payload, anders uit de identifier.
- **Formulieren** toont `formulier.tsx` (`OpenFormulier`): de
  Form.io-components per stap, met de traceregels erbij.
  - Elke traceregel heeft als `doelPad` een JSON-pointer in de payload. De
    weergave rekent voor elk veld zijn pointer uit, en zo vindt hij de regel.
  - `variables_mapping` koppelt de sleutel van een veld aan het pad in het
    objecttype.
  - Er bestaat geen Studio-bron voor het formulier (OMNIUM-UI, 6-11). De
    export komt uit het e-dienstmodel plus het logisch model; in de traceregel
    is `bronElementId` het element-id in het logisch model.
- **Beslistabel** (`beslistabel.tsx`): `fromBron()` zoekt in de Omnium-JSON
  `profielen.*.elements.*.data.beslistabel`, `fromXml()` leest `decision` →
  `decisionTable` uit DMN-XML (met regexen op lokale namen, entiteiten
  gedecodeerd; geen XML-parser nodig). Beide geven dezelfde vorm, die
  `BeslistabelView` toont; op cg-test geven bron en resultaat dezelfde regels.
- **Componentversies**: `component_versies` (type `ComponentVersie`) met
  `componentversie_componenten` naar de component; een omgeving koppelt de
  versies die er draaien via `omgeving_componentversies` (materieel: een
  upgrade zet een einde op de oude koppeling). `draaitVan(component)` en
  `omgevingenVan(versie)` lezen dat op het gekozen moment.
- **Werkplaats** (werkplaatsplan Fase A; `werkplaats.ts`, `werkplaats-view.tsx`).
  - Route onder de sleutelpaden: `locate()` herkent
    `ediensten/<code>/versies/<nr>/werkplaats[/<stap>]` en geeft de versie
    met `werkplaats: <stap>`; `omniumPage()` rendert dan `WerkplaatsView`
    in plaats van de template. De gekozen vraag is `?vraag=<key>`.
  - `werkplaatsData()` laadt alles één keer: de artefacten van de versie,
    het formulier, het e-dienstmodel, de tekeningen (logisch model apart van
    proces en beslissingen), de uitsnede (`bronElementId` uit alle
    traceregels, voor zover een tekening van het logisch model ze kent) en
    per modelveld welke artefacten eruit komen (`veldSleutel`: element plus
    laatste deel van `bronGE`).
  - Gekozen en weggelaten: het e-dienstmodel (bronartefact) heeft per
    modelveld en modelwaarde een traceregel met `actie` gekozen of
    weggelaten en het Studio-id. `keuzes` houdt dat per element bij; de
    uitsnede toont gekozen velden gewoon en weggelaten velden of elementen
    doorgestreept.
  - Generaties (registerschema 7): `ArtefactHerkomst` heeft `generatie`,
    `studioProjectId` en `totVolgnummer`. Stap 6 groepeert de resultaten per
    generatie (zonder label achteraan). Het verschil vergelijkt per artefact
    `payloadHash` van de huidige en de vorige inhoudsversie; heeft de vorige
    herkomst geen label, dan heet ze "vóór <label>".
  - De stappenbalk is afgeleid, niet opgeslagen: velden = formulier met
    traceregels, proces = BPMN of DMN, genereren = resultaten, uitrollen =
    een geslaagde uitrol. Stap 1 en 2 staan op "nog niet".
  - Formulieren gaan via een neutrale vorm (`neutral-form.ts`):
    `fromNeutraal()` leest het artefact `formulier-neutraal` (contract 0.1 van
    TRANSFORMATIES), `fromFormio()` een Open Formulieren-export of een gewoon
    Form.io-formulier (de GZAC-schermen). `FormPreview` (client) rendert die
    vorm met werkende voorwaarden, zonder versturen. Inbedden kan niet: OF
    stuurt `frame-ancestors 'none'`.
  - Het tekeningvenster kan een verzameling oplichten (`set`), voor *Toon in
    diagram*.
  - Bewerken (Fase B, laag 1; `formulier-acties.ts`, `form-editor.tsx`): elke
    wijziging is een `FormulierActie` (zod, een witte lijst van acht soorten),
    met adressering op sleutels (stap-slug, vraag-key, `na`) zoals
    TRANSFORMATIES ze vastlegde (werkplaatsplan §5.11). `pasToe()` past er één
    toe op een neutraal formulier (puur, ook bruikbaar op de server).
    `FormEditor` (client) houdt alleen de lijst acties bij: het formulier is
    start + acties, ongedaan maken is de laatste weghalen. Het type van een
    nieuwe vraag komt voorlopig uit het logisch model (`modelVelden()`:
    `profielen.diagram05.elements[id].data.bron.velden`). Laag 2 stuurt
    dezelfde acties naar server actions, die er één op per actie op de
    branch van de dienst van maken.
  - Opslaan (laag 2; `studio-formulier.ts`, `studio-client.ts`,
    `werkplaats-opslaan.ts`):
    - Het formulier staat in de Studio als FormulierDefinitie in profiel
      `formulierdiagram`. Containers (formulier, stap, conditioneel, lijst)
      zijn elementen, een vraag is een compartiment-rij, en een subcontainer
      hangt aan een `bevat`-connector. Rijen en connectoren delen één
      `volgorde` per ouder.
    - `fdNaarNeutraal` leest dat als neutraal formulier. `actieNaarOps`
      maakt van één actie één `patchElementen {zet, wis}` met hele elementen;
      een nieuwe container krijgt `addElementToDiagram`, een weggehaalde
      `deleteElement` (cascade). Een voorwaarde verwijst naar het veldpad
      (`Ent.rol.veld`), niet naar de key.
    - Het veldpad van een nieuwe vraag komt uit het logisch model
      (`modelVelden`): `<eigenaar>.<rol>.<veld>`, met de eigenaar via het
      compositie-element en de rol als `meervoud` (anders de naam in kleine
      letters plus "s"). Een geërfd gegevenselement houdt zijn eigen eigenaar.
      Aangeboden worden alleen velden van het doeltype en de typen waarvan het
      erft (`eigenEntiteiten`, via `generalisatie`); een veld van een andere
      entiteit hoort niet bij deze aanvraag.
    - Lezen: eerst gematerialiseerd, `GET …/model/formulierdiagram` (Omnium
      speelt zelf na; api 0.25, render 0.4.2). De plaatsing komt uit de blob
      plus de structuur-ops daarna (`plaatsPerMap {mapId: [sleutels]}`, `"null"`
      = uit de map; en `patchStructuur`), want de blob kan achterlopen.
      Antwoordt `/model` 404/502 ("sidecar"), dan speelt de werkplaats alles
      zelf na: blob plus ops na
      `tot_volgnummer`, alleen de element-ops van dat profiel (`speelNa`);
      elke andere op wordt geweigerd ("open de Studio").
    - Branch: één per dienstversie. Bij de eerste keer opslaan maakt de
      werkplaats er een met `POST …/afsplitsen {naam, mapId}`, met de map van
      het formulierdiagram uit `structuur.plaatsing`. Daarna vindt hij hem
      terug op ouder en map, ongeacht de naam (ook een branch die in de Studio
      is gemaakt); alleen zonder bekende map op naam. Omnium staat per ouder
      en map één open branch toe: antwoordt `afsplitsen` toch 409
      `branch_bestaat`, dan schrijft de werkplaats in die branch (`projectId`).
    - Een nieuwe vraag controleert de server vóór het schrijven
      (`controleerVeld`): het veld moet in het logisch model staan en bij het
      doeltype of wat het erft horen; het veldpad komt uit het model, niet
      uit de browser. Het project komt uit
      `ArtefactHerkomst.studioProjectId`.
    - Schrijven: per actie één batch met `verwachtLaatsteVolgnummer` en
      `namens` (de Imprint-gebruiker). Bij een 409 leest hij opnieuw en
      probeert het één keer. Het token is `OMNIUM_SCHRIJF_TOKEN` (Secret
      `omnium-schrijver`, optional) en wordt alleen server-side gelezen. De
      server action van de site controleert `auth.editingSession()`.
- **Venster bij het formulier** (`diagram-dialog.tsx`, client).
  - `OmniumFormulier` zet de tekeningen waar een veld naar wijst één keer in
    de pagina, gesaneerd, in een `<dialog>`.
  - `elementFinder()` geeft per traceregel de tekening, het element en het
    veld; elke vraag krijgt een `id`.
  - In de browser licht het venster op en zoomt het in op de echte box
    (`getBoundingClientRect` terug door `getScreenCTM`).
  - Een klik op `text[data-dc-veld]` zoekt `element|veld` in de rijkaart en
    springt naar die rij.
  - Zoomen en schuiven veranderen alleen de `viewBox`. `zoomBy()` zoomt rond
    een schermpunt via de inverse `getScreenCTM`. Het wiel loopt via een
    native listener, omdat die niet passief mag zijn. Slepen boven 4 px is
    schuiven en geldt dan niet als klik op een veld.
  - Het venster heeft `position: fixed` met `left`/`top` die bij het slepen
    aan de kop meeschuiven. De maat volgt `resize: both`. Een klik sluit
    alleen buiten de rechthoek van het venster, want de resize-hoek hoort
    ook bij de dialoog.
- **Oplichten**: `elementLink()` zoekt bij een traceregel het element in een
  tekening van de bronnen van het artefact, en daarmee
  `<tekening>?element=<id>`.
  - Als id dient `bronElementId`, anders `Entity_GE` of `Entity` uit
    `bronGE`. Zo noemt de render-service ze in `data-element-id`.
  - `bronElementId` is het Studio-id van het GE (`<entiteit-id>_<GE-id>`).
    Het blijft gelijk als een entiteit een andere naam krijgt; `bronGE`
    bevat de namen en verandert dan wel mee. Bij een treffer via
    `bronElementId` is het veld het laatste deel van `bronGE`, ook bij een
    pad over een relatie.
  - De tekening zet een `<style>` voor dat ene id; alleen ids die in de
    tekening voorkomen, met `[\w:.-]`, dus er komt geen injectie in de CSS.
  - `zoomTo()` zet de viewBox op het vak van het element, met ruimte eromheen.
  - Bij meer tekeningen kiest `elementLink()` de kleinste waarin het element
    staat.
  - Bij een gegevenselement gaat ook het veld mee (`&veld=`, het derde deel
    van `bronGE`). `markField()` zet een `<rect>` voor de `<text data-dc-veld>`
    met die naam, alleen binnen dat element.
  - De rest dimt via CSS: `:not(:has(…))`.
- **Omgevingswizard** (Fundament `docs/inrichtingstool-als-plugin.md` §4;
  `omgeving-scan.ts`, `omgeving-wizard.ts`, `omgeving-wizard-view.tsx`,
  `omgeving-wizard-client.tsx`). Route `/inrichting/omgevingswizard/<stap>`,
  `?ns=` herhaalbaar (`*` = alle); `omniumPage()` vangt het pad af vóór
  `locate()`. Alleen-lezen: niets schrijft naar register of cluster.
  - De site praat niet met de Kubernetes-API. De scan komt van het eindpunt
    van de plugin (`SCAN_URL`, Bearer `SCAN_TOKEN`; `GET /namespaces`,
    `GET /scan?namespace=…`; url en token uit Secret `inrichting-scan`, dat
    de plugin aanmaakt). Zonder dat eindpunt, of als het niet antwoordt (dan
    met de fout erboven): een opgenomen scan
    (`SCAN_OPNAME`, JSON van de plugin, als ConfigMap `scan-opname` alleen in
    het cluster, want hij bevat hostnamen), anders een voorbeeld uit
    `omgeving_componentversies`. Beide zijn als "voorbeeld" gelabeld.
  - Het gesplitste scherm (`KoppelingenScherm`, client) tekent lijnen als
    SVG over het raster: `lijnenVan()` (`omgeving-lijnen.ts`, zonder
    registercode) geeft per koppeling een `Lijn {van: modelelement, naar:
    component}`; het scherm zoekt per lijn het zichtbare anker (in een
    dichte `<details>` de dichtstbijzijnde open ouder, via
    `checkVisibility()`) en tekent opnieuw bij `toggle` en resize. De actieve
    versie (trekken, verleggen, wissen) bewerkt dezelfde lijst; het
    schrijfpad staat in Fundament `docs/inrichtingstool-als-plugin.md` §9.
  - Koppelingen in het register (schema v8, `koppeling-register.ts`):
    `vastgelegdeKoppelingen()` leest full/koppelingen en de relatie
    `edienstversie_koppelingen`; een koppeling telt alleen als ze zelf nog in
    full/koppelingen staat. `planKoppeling()` maakt van één handeling één
    registratie: nieuw = opvoer van de Koppeling met haar GE's genest plus
    `edienstversiekoppeling`; verleggen = afvoer + opvoer van de bron, of een
    opvolger van het doel met `aanvang` (het register geeft het oude voorkomen
    einde gisteren). Begon het oude doel vandaag (eigen aanvang, anders die van
    de Koppeling), dan in één gewone registratie afvoer van het oude voorkomen
    plus een nieuw, zonder einde vóór begin; geen correctie, want die slaat de
    opvoer van een nieuwe hub over en de doel-id staat op de hub. `rijen()` neemt
    de velden van de hub mee (daar staan `component_id` en `koppeling_id`); wissen = afvoer van de Koppeling plus, in dezelfde registratie,
    van elk relatievoorkomen op een e-dienstversie. Dubbelen weigert de site op
    de sleutel e-dienstversie + bronelement + doelcomponent.
  - `slaKoppelingOp()` (`koppeling-opslaan.ts`, alleen server) leest vlak
    vooraf de stand, laat alleen een registratie op de whitelist door
    (Koppeling en haar relatie op de e-dienstversie) en post met het token van
    het bouwer-account (`OMNIUM_KOPPELING_TOKEN`, Secret `omnium-koppelaar`).
    Na een time-out leest hij opnieuw en kijkt of de handeling er staat; hij
    verstuurt nooit blind opnieuw. De site geeft de action alleen door aan een
    redacteur en alleen als het token er is; anders blijft de wizard
    alleen-lezen.

    ```mermaid
    sequenceDiagram
      participant B as Browser (KoppelingenScherm)
      participant S as Site (server action)
      participant R as Register
      B->>S: handeling (nieuw / verleg / wis)
      S->>S: redacteur? token?
      S->>R: GET full/koppelingen, full/edienstversies
      S->>S: planKoppeling + whitelist + dubbelcheck
      S->>R: POST /registratie/ (bouwer-token)
      alt time-out
        S->>R: opnieuw lezen: staat het er?
      end
      S-->>B: opgeslagen / fout
    ```
  - Stap 1 (`inrichtingstool()` in `omgeving-scan.ts`): `GET /inrichtingstool`
    van de plugin (v0.9.0, zelfde Service en token als de scan): per onderdeel
    (register, ui, database) de keuze en wat er gevonden is, met fase en
    meldingen. Alleen lezen; een ontbrekend eindpunt (404) of een fout wordt
    gemeld, niet gegooid.
  - Een lijn begint bij een entiteit of gegevenselement (bronSoort = dat
    soort, bronElementId = het element); een veld telt als zijn ouder, met het
    veld in het naampad (de enum ModelelementSoort heeft geen waarde voor een
    veld).
  - Stap 6 (`transformatieOverzicht()`): full/transformaties met hun
    versies, de code als verwijzing, de componentgeldigheid naast wat de scan
    in de omgeving vond, en hoeveel koppelingen ze gebruiken.
  - `Inrichting.list` laat afgevoerde records weg: `/full` zonder
    peiltijdstip geeft de hele geschiedenis (BACKEND, 25-11); afgevoerde hubs
    en versies sloeg `register.ts` al over.
  - Herkennen doet de plugin; `herken()` neemt dat over als het register de
    component kent, en valt terug op naam, chart of image-naam.
  - Stap 3: kaarten per laag (`component_lagen`), met de versie uit het
    register ernaast als die afwijkt. Het vinkje "doel" bewaart de browser
    (localStorage) tot het register `isDoel` kent.
  - Niet-herkende onderdelen (stap 3): `component-opname.ts` (puur) maakt
    uit de scan een voorstel (`voorstel` van plugin v0.10.0, anders de image
    zonder tag als verankerde regex of de chart) en controleert het zoals
    het register het nodig heeft, want dat dwingt zelf niets af: naam
    (kleine letters, nog vrij, hoofdletterongevoelig), weergavenaam, een
    laag die in het register voorkomt (`opnameGegevens()`), een geldige
    regex; een patroon dat dit onderdeel zelf mist is "let op", geen fout.
    `OpnemenKaart` bewaart de keuze per namespace-set in localStorage.
  - Opnemen in het register: `slaComponentOp()` (`koppeling-opslaan.ts`,
    hetzelfde schrijfaccount als de lijnen) leest de componentnamen vers,
    controleert opnieuw, en stuurt één registratie (`planComponent()`):
    `component` met `aanvang` (een datum; de engine maakt Component_Aanvang),
    `componentnaam`, `componentlaag` (enum van registerschema 8) en
    `componentherkenning`, verbonden door `$nieuw.component`. Eigen whitelist
    `COMPONENT_TOEGESTAAN`; het register filtert het account zelf ook
    (schrijffilter: koppeling*, component*, omgeving*, edienstversiekoppeling;
    alleen `POST /registratie/`). Na een time-out: opnieuw lezen en de naam
    zoeken. Weer afvoeren: `afvoerKandidaten()` (`omgeving-wizard.ts`) geeft
    de componenten waar niets naar verwijst (koppelingdoel, artefactdoel,
    componentversie) en met geen levende hub buiten naam, laag en herkenning
    (`isAfvoerbaar()`); kan één lijst niet gelezen worden, dan geen enkele.
    `voerComponentAf()` controleert dat vers en stuurt `{afvoer:{component}}`.
    ComponentVersie staat in het register op `/full/componentversies`
    (`REGISTER_PAD` in `inrichting.ts`; de sleutel `component_versies` blijft
    voor de routes). `leesWeigering()` maakt van een 403 (schrijffilter, beide vormen)
    of 422 (de `reason`s; de naam is uniek in het register) één leesbare zin,
    ook bij de lijnen.
  - Stap 5 slaat een kale Component (`{id, opvoer}`, nog zonder naam) over
    als doel.
  - Stap 4: alleen "actueel" is te kiezen; de generaties uit
    `artefact_herkomsten` staan er uitgeschakeld onder.
  - Stap 5: `modelBoom()` (domein uit `data.bron.domein` → entiteit →
    gegevenselement via `compositie` → velden, plus de bronnen per soort) en
    `bestaandeKoppelingen()`: elk gegenereerd artefact met een doelcomponent
    is een koppeling bron → component. Kiezen licht links de bronnen en de
    `bronElementId`'s van de traceregels op.

```mermaid
flowchart LR
    W["omgevingswizard<br/>(site inrichting)"] -->|"GET /scan (SCAN_URL)"| P["plugin cg-inrichting<br/>scan-eindpunt"]
    W -.->|"zonder eindpunt of bij een fout"| O["opgenomen scan<br/>ConfigMap scan-opname"]
    W -->|"/full/…"| R[("Omnium-register<br/>componenten, artefacten")]
    P -->|"workloads, labels, routes"| K["Kubernetes-API"]
```
- **JSON** toont `json-tree.tsx`: `<details>` per object of array, op de
  server, met hoogstens 5000 onderdelen.
- **Referentielijsten**: velden die naar een referentielijst wijzen
  (`soort`, `formaat`) toont de detailweergave met de code van het item
  waarnaar ze wijzen, niet met het id.

Een vijfde site, `sites/inrichting`, is de **werkplek** op dit register
(poort 3600):

- De uitlegpagina's zijn openbaar.
- `app/(site)/inrichting/layout.tsx` eist voor alles onder `/inrichting` een
  sessie, met elke rol; zonder sessie gaat de bezoeker naar `/admin`.
- `PageView` geeft een bezoeker zonder sessie viewers waarin elke
  `omnium-*`-widget is vervangen door "zichtbaar na inloggen"
  (`publicWidgetComponents`). Een registerwidget op een openbare pagina lekt
  dus niets.
- Alles is `force-dynamic`, dus de build heeft geen database nodig.
- `app/(site)/inrichting/[...path]` roept `omniumPage()` aan, met de viewers
  van de site.
- Het overzicht is de pagina `home`, met de widgets `omnium-lijst`.
- `omnium-dienstoverzicht` (`dienstOverzicht()` in `dienst-overzicht.ts`,
  React-vrij) leest e-diensten, versies, uitrollen en omgevingen en neemt per
  e-dienst en omgeving de uitrol met de laatste `gestartOp`
  (`uitrol_omgevingen` × `uitrol_edienstversies`). Uitrollen zonder omgeving
  worden geteld en onder de tabel genoemd. Eerste stap van de
  inrichtingsatlas (Fundament `docs/ux-inrichtingsatlas-ontwerp.md`, fase 1).
- Het inrichtingspaspoort is een eigen route in `omniumPage()`, vóór
  `locate()`: `/ediensten/<sleutel>/omgevingen/<naam>` (de e-dienst via zijn
  sleutel, de omgeving op `omgeving_namen.naam`). `paspoort()` (zelfde
  bestand, React-vrij) geeft de laatste uitrol met haar `uitrol_resultaten`,
  alle versies van de e-dienst, de historie naar die omgeving, en
  `edienstversie_componentvereisten` van de referentieversie (de uitgerolde,
  anders de nieuwste) tegenover `omgeving_componentversies`. Gewenst en
  waargenomen bestaan niet in het register; `PaspoortView` zegt dat in tekst.
- De site draait op Fundament: [deploy-fundament.md](deploy-fundament.md).

Een zesde site, `sites/taal`, is de **taaltraining** (poort 3700; ontwerp in
[design/taaltraining](design/taaltraining/README.md)): het lespakket
Nederlands, voor Poolstaligen (de standaard) en voor Engelstaligen. De site
zelf is dun: chrome, een startpagina per ingang, en één catch-all die eerst
de plugin vraagt. Een **ingang** (`src/lib/ingang.ts`, platte data voor server
en client) koppelt een interfacetaal aan een startadres, een pagina en een
menu uit de store, en aan het pakket dat die lezer leert: `pl` → `/`, `home`,
`main` (Nederlands); `en` → `/en`, `home-en`, `main-en` (Nederlands); `nl` →
`/nl`, `home-nl`, `main-nl` (Pools, met eigen naam in de kop en zonder
taalkeuze). De header (client, `nav-links.tsx`) krijgt alle menu's mee en
kiest op het adres (`ingangVoor`): lezer en pakket uit de eerste twee
segmenten, alleen de lezer bij `/<ui>/account`, en voor een pagina zonder taal
in het adres de ingang waarvan het menu ernaar linkt. Het tweede pakket,
**Pools voor Nederlandstaligen**, is geen tweede site: lessen met `taal: pl`
onder `lessen/pl/`, grammatica onder `grammatica/pl/`, dezelfde routes
(`/nl/polski/…`). jezyk.imprint-engine.nl is een extra hostnaam op dezelfde
container; Caddy herschrijft daar `/` naar `/nl`. Het derde pakket, **Hindi**,
staat er op dezelfde manier (`lessen/hi/`, `grammatica/hi/`, `/nl/hindi/…`),
met een ingang `/hindi` (`home-hi`, `main-hi`): de lezer is net als bij het
Pools Nederlands, dus de start kan niet `/nl` zijn. `ingangVoor` kijkt eerst of
het adres de start van een ingang is. bhasha.imprint-engine.nl herschrijft `/`
naar `/hindi`. Het vierde pakket, **Punjabi** (`lessen/pa/`,
`grammatica/pa/`, `/nl/punjabi/…`, ingang `/punjabi` met `home-pa` en
`main-pa`), gaat net zo, nog zonder woordenlijst; boli.imprint-engine.nl herschrijft
`/` naar `/punjabi`.
Alles van de lessen zit in `@imprint/plugin-taal`.

**`<html lang>` per adres.** De site heeft geen ene root-layout: alleen een
layout onder een dynamisch segment kent het adres, en de taal van het
document hangt daarvan af. Drie root-layouts roepen `Root` aan
(`src/components/root.tsx`: `<html>`, lettertypen, metadata):
`(site)/[[...slug]]` (voorpagina's, lessen, store-pagina's; de taal is `lezer`
uit `ingangVoor`: `pl` op `/`, `en` op `/en/…`, `nl` op `/hindi` en `/nl/…`),
`(site)/[ui]` (account en contact: de `ui` uit het adres) en `admin` (`en`).
De start `/` zit daarom in de optionele catch-all. Van de ene root-layout naar
de andere is een volledige paginalading (alleen naar account, contact en de
admin).

**Een taal met een eigen schrift** (`schrift.ts`, puur). Bij een taal uit
`SCHRIFTTALEN` (`hi` in het Devanagari, `pa` in het Gurmukhi) krijgt elke tekst in dat schrift een romanisering
eronder (`latijn.tsx`, geen hooks: server en oefeningen). `transliteratie`
maakt die letter voor letter, met de regel voor de ingebouwde *a* die het
Hindi laat vallen (van rechts naar links: समझना → *samajhnā*). Uitzonderingen
staan in het lesveld `uitspraak` (tekst of woord → romanisering). De
lescontrole eist dat elke uitzondering bij een tekst of woord van de les hoort
en bij het schrift past (`klinktAls`: beide los gemaakt en zonder *a*
vergeleken), en dat wat gezegd wordt in het schrift staat. `typGoed`
vergelijkt een antwoord in Latijnse letters met de romanisering van het
antwoord via `los()`: zonder accenten, *ee*→*i*, *chh*→*c*, een nasale *n* en
een slot-*a* weg, zodat *main theek hoon* en *maiṁ ṭhīk hūṁ* gelijk zijn.
De machine is één functie met een tabel per schrift (`SCHRIFTEN`); een woord
kiest zijn tabel op zijn tekens. Gurmukhi heeft drie eigen regels: de addak ੱ
verdubbelt de volgende medeklinker (ਪੱਕਾ → *pakkā*) en houdt de klinker
ervoor; tippi ੰ en bindi ਂ zijn één nasaal; een ਹ, ਰ of ਵ onder een
medeklinker hoort bij die medeklinker (ਪੜ੍ਹਨਾ → *paṛhnā*). De tonen van het
Punjabi staan niet in de romanisering. `inSchriftVan(taal, tekst)` zegt of
een tekst in het schrift van die taal staat (de lescontrole weigert
Devanagari in een Punjabi-les).

**Zoek een woord in het Hindi** (`woorden.ts`: `HindiWoordenlijst`,
`hindiZoekvorm`). `sites/taal/scripts/woorden-maken-hi.ts` maakt
`woorden/hi.json` uit Wiktionary (kaikki) en de ondertitelfrequenties, zoals
het Poolse script: een zelfstandig naamwoord met geslacht en drie vormen per
getal (recht, verbogen, vocatief), een werkwoord met stam, de gewone en de
voltooide deelwoorden (m/v, enkel/meervoud), de toekomende tijd en de
gebiedende wijs, in de huidige spelling (किए, गई, कीजिए; Wiktionary heeft nog
किये). Een vorm die bij meer woorden hoort telt voor het woord dat het meest
gebruikt wordt in zijn eigen vormen (कर is करना, geen "hand"). Correcties in
`woorden/hi-aanvullingen.json`: `weg`, `houd`, `ingang` (welke van de
gelijknamige woorden: कार "car", niet "tax") en `betekenis`. Zoeken
vergelijkt met `hindiZoekvorm`: Devanagari zonder nukta, ँ als ं en de oude
spelling met *y* als de nieuwe; Latijnse letters via `los()` tegen
Wiktionary's romanisering en de `transliteratie` van elke vorm (ṛ ook als
*d*: *ladka*).

```mermaid
flowchart LR
    K["kaikki Hindi.jsonl<br/>+ hi_full.txt"] -- "woorden-maken-hi.ts<br/>(+ hi-aanvullingen.json)" --> J["woorden/hi.json"]
    J -- "TAAL.woorden('hi')" --> P["/&lt;ui&gt;/hindi/woorden<br/>SSG"]
    P --> Z["Woordzoeker (client)"]
    Q["getypt: kiya / गयी / ghar"] -- "hindiZoekvorm" --> Z
    Z --> C["kaart: geslacht + vormen,<br/>of tijden voor man en vrouw,<br/>elke vorm met romanisering"]
```

```mermaid
flowchart LR
    D["Devanagari in de les<br/>नमस्ते।"] --> L{"les.uitspraak<br/>tekst of woord?"}
    L -- ja --> E["eigen romanisering<br/>Rāhul"]
    L -- nee --> T["transliteratie()<br/>namaste."]
    E --> V["Latijn onder de tekst<br/>(dialoog, brokken, oefeningen)"]
    T --> V
    I["getypt: mujhe chai chahiye"] -- "los()" --> C{"gelijk?"}
    V -- "los()" --> C
```

```mermaid
flowchart LR
    F["sites/taal/lessen/*.md<br/>frontmatter + body"] -- "import-lessen.ts<br/>parseLes → importLes" --> ST[("store<br/>type les")]
    ST -- "WidgetContext.writableStore<br/>(widgets)" --> W["lesdialoog · oefeningen"]
    ST -- "publicRoute" --> R["/&lt;ui&gt;/&lt;pakket&gt;/&lt;les&gt;<br/>SSG"]
    R --> LV["Lesdialoog + LesOefeningen<br/>(server)"]
    W --> LV
    LV -- "props: oefeningen, opnamen, teksten" --> CL["Speak · Oefeningen<br/>(client)"]
    A["/admin/taal<br/>genereerAudio"] -- "alleen ontbrekende sleutels" --> AZ["Azure TTS"]
    AZ -- mp3 --> AS[("AssetStore<br/>taal/tts/&lt;sleutel&gt;.mp3")]
    A -- "putItem: les.audio[sleutel] = url" --> ST
    CL -- "/api/assets/…, anders de browserstem" --> AS
    G["sites/taal/grammatica/*.md<br/>alleen frontmatter"] -- "parseGrammatica → importGrammatica" --> SG[("store<br/>type grammatica")]
    SG -- "publicRoute" --> GR["/&lt;ui&gt;/&lt;pakket&gt;/grammatica/&lt;onderwerp&gt;<br/>SSG (naslag.tsx)"]
    ST -. "les.grammatica: [id]" .-> SG
```

- **Adres** (`href.ts`): `/<ui>/<pakket>/<les>`. `<ui>` is de taal van de
  interface, `<pakket>` de taal die je leert, in die taal genoemd
  (`nederlands`, `polski`). `taal` en `steuntaal` zijn velden van de les, niet
  het `lang` van het item: een Poolse les is een andere les, geen vertaling.
  De site geeft `ui` en het standaardpakket mee (`TAAL` in
  `imprint.config.ts`); `taalStaticPaths()` levert alle adressen voor
  `generateStaticParams`.
- **Contenttype `les`** (`schemas.ts`): de frontmatter van een lesbestand,
  plus `slug`, `ombouwen` (de body) en `audio`, en vanaf fase 1 `situatie`
  en `patroon` ("Zag je dat?"): een tekst per taal van de lezer, die de
  lespagina alleen in de interfacetaal toont (`tekstVoor`). De sleutel van het item is
  `id` (`slugOf`). De oefeningen zijn een discriminated union op `type`.
  `LesFormSchema` laat `audio` weg; het formulier bewaart velden die het niet
  toont.
- **Server en client**: de viewers (`les-view.tsx`, `widget.tsx`) lezen de les
  via de `WidgetContext` en geven alleen platte props door. De clientdelen
  (`speak.tsx`, `oefeningen.tsx`, `voortgang.tsx`) lezen niets van de server.
  De vaste teksten komen per interfacetaal uit `i18n.ts` en gaan als prop mee.
- **Meer lezers per les**: de dialoog, `situatie` en `patroon` hebben een
  tekst per taal; `metVertaling(les, ui)` is waar als de dialoog die taal
  heeft. De `vraag` en `opties` van een oefening staan in de `steuntaal` van
  de les; voor een andere lezer staat hetzelfde onder `vertaald: { en: {
  vraag?, opties? } }` (het schema eist evenveel opties). Zo blijven de
  Nederlandse zinnen, en dus de opnamen, één keer bestaan.
- **Welke oefeningen** (`oefeningenVoor`): is de interfacetaal de steuntaal
  van de les, dan alle, zoals geschreven. Anders komt `vertaald[ui]` in de
  plaats: `typ` en `zeg` zonder vertaalde vraag en `luister` zonder vertaalde
  opties vallen weg; `kies` en `orden` blijven altijd.
- **Vergelijken** (`tekst.ts`, puur): `norm()` haalt hoofdletters, leestekens
  en accenten weg (ook de Poolse *ł*, die geen accent is maar een eigen letter); `lijktOp()` rekent 85% gelijkenis goed (Levenshtein), voor
  kleine fouten van de spraakherkenning.
- **Zeg**: `SpeechRecognition` van de browser, alleen in een veilige context.
  Of het kan, weet pas de browser; de component vraagt het in een effect en
  toont anders de zelfbeoordeling. Die verschijnt ook bij een fout van de
  microfoon en via *Zonder microfoon*.
- **Opnamen** (`audio.ts`, `actions.ts`, `tts.ts`):
  - `zinnen()` verzamelt wat afspeelbaar is: de dialoog en de brokken in de
    doeltaal, en wat de oefeningen voorlezen. De vertalingen krijgen geen
    opname.
  - De sleutel van een opname is `sha1(stem|tempo|tekst)`, 16 tekens, zoals in
    het prototype. Dezelfde zin in een andere les heeft dus dezelfde sleutel.
  - `genereerAudio` vraagt alleen aan wat de les niet heeft en geen andere les
    heeft. De bytes gaan met `AssetStore.put` naar `taal/tts/<sleutel>.mp3`,
    het adres komt in `les.audio`, en de les krijgt één nieuwe versie. Bij een
    fout halverwege blijft bewaard wat al gemaakt is.
  - De server-viewer zet `les.audio` om in een kaart per zin (`audioKaart`).
    `Speak` speelt het adres af, en valt terug op `speechSynthesis` als er
    geen adres is of het bestand niet laadt.
  - De sleutel van Azure komt uit de config (`tts: { key, region }`, in de
    site uit `AZURE_TTS_KEY`). Zonder sleutel is `azureTts()` null en zegt de
    knop dat. Een test geeft een eigen `synthesize` mee.
- **Voortgang** (`stand.ts`, `opslag.ts`, `leerling.tsx`): het beste resultaat
  per les. De browser weet het altijd eerst (`localStorage`,
  `taal-voortgang`), zodat alles zonder account werkt. Het eiland `Leerling`
  vraagt per paginalading één keer via de actie `stand` wie er kijkt; voor
  een lid worden browser en account gelijkgetrokken (`samenvoegen`: per les
  het beste, en wat het account mist gaat erheen met `bewaar`). Daarna gaat
  elk nieuw resultaat naar beide. De server bewaart het in de member values
  van de `UserStore` (scope `taal`, sleutel `les:<id>` en `vorm`); `bewaar`
  neemt alleen bestaande lessen en echte resultaten aan, en alleen als ze
  beter zijn. De pagina's blijven voorgebouwd en voor iedereen gelijk.
- **Account** (`sites/taal`: `app/(site)/[ui]/account/*`,
  `components/account-forms.tsx`, `lib/account-teksten.ts`): registreren,
  inloggen, wachtwoord vergeten, de accountpagina en de privacytekst, per
  interfacetaal. De routes zijn dunne wikkels om de ledenlogica van de motor;
  elk formulier stuurt zijn taal mee (`ui`), zodat mails, links en
  foutzinnen in die taal zijn. `account-teksten.ts` wordt ook in de browser
  gelezen en importeert daarom niets van de server (geen `imprint.config`).
  De kop vraagt in de browser wie er kijkt (`/api/me`). Bij inloggen vraagt
  de plugin de stand opnieuw op (`vergeetKoppeling`); bij uitloggen en na
  verwijderen gaat ook de lokale kopie weg (`vergeetLokaal`).
- **Voorpagina en verder** (`sites/taal/src/app/(site)/[[...slug]]/page.tsx`,
  `plugin-taal/src/verder.tsx`): `/` rendert de store-pagina `home`, met
  `Leerling` erboven zodat een lid zijn stand ophaalt. De widget `verder` krijgt
  van de server de lessen van een pakket (id, adres, titel) en kiest in de
  browser de eerste zonder resultaat; voorgebouwd toont hij les 1.
- **Contact** (`runtime-admin/src/admin-server/contact.ts`, de route
  `[ui]/kontakt`): `sendContactMessage` mailt naar het adres dat de site
  meegeeft (`CONTACT_TO` uit de omgeving), met het adres van de afzender als
  Reply-To; niets wordt opgeslagen. Honeypot en limiet per IP delen de code
  met `members.ts` (`rateLimited`). Zonder mailer of ontvanger: in
  ontwikkeling in het log, in productie een foutcode (`no-mail`). Elke
  inzending die de validatie haalt geeft één logregel met alleen de uitslag
  (`[contact] sent|failed|no-mail|rate-limited|honeypot`). De mailer
  (`extension-api/src/mail.ts`) meldt zich bij de relay aan met het domein
  van de afzender (`greetingName`), niet met het adres van de container.
- **Vormen per leerling** (`tekst.ts`, `vorm.tsx`): een tekst in de steuntaal
  mag `{mannelijk|vrouwelijk}` bevatten (`Pracował{em|am}`). `vormen(tekst,
  keuze)` kiest er één, of toont zonder keuze beide ("Pracowałem/am"). De
  keuze staat in `localStorage` (`taal-vorm`), voor een lid ook in het
  account (actie `zetVorm`), en komt via
  `useSyncExternalStore` bij de clientdelen; de server kent haar niet, dus de
  voorgebouwde pagina toont beide vormen en de browser vult de keuze in.
  Markdown (`patroon`) wordt op de server gerenderd en toont altijd beide.
  De keuze verschijnt alleen als de interfacetaal vormen heeft (`kentVormen`).
- **Grammatica** (`grammatica.ts`, `naslag.tsx`, `uitspreken.tsx`): contenttype
  `grammatica`, sleutel `<taal>-<slug>` (`nl-tegenwoordige-tijd`). `soort`
  `regel` of `verschil`, `groep` uit een vaste lijst, en per lezerstaal
  `titel`, `kort`, `tekst` en `anders`, zoals `patroon`. Een les wijst ernaar
  met `grammatica: [id]`; een zachte verwijzing, bewaakt door
  `check:lessen` (een RelationRule `les.grammatica[] → grammatica` kan in
  `/admin/relations` als de lessen in de admin bewerkt gaan worden). De
  route kent `/<ui>/<pakket>/grammatica` (overzicht, `indeling()`: regels per
  groep, verschillen apart) en `…/grammatica/<slug>`; alleen onderwerpen met
  titel en tekst in de interfacetaal (`leesbaar`) krijgen een pagina.
  `Markdown` van de motor neemt daarvoor `components` aan: `naslag.tsx`
  rendert vet als `Uitspreken`, een knop die de browserstem gebruikt (geen
  opnamen), behalve voor stukjes als `-en` (`uitspreekbaar`, `tekst.ts`).
- **Woord opzoeken** (`woorden.ts`, `woorden-pagina.tsx`, `woordzoeker.tsx`;
  `sites/taal/woorden/`, `scripts/woorden-maken.ts`): een woordenlijst per
  pakket als JSON in de site, geen content in de store. De site geeft hem mee
  als `woorden: (taal) => import(...)` (`TAAL` in `imprint.config.ts`); de
  plugin parseert hem één keer per proces met het zod-schema `Woordenlijst`,
  zodat een kapot bestand de build laat falen. De route
  `/<ui>/<pakket>/woorden` rendert de lijst als prop in de voorgebouwde
  pagina (≈210 KB, gecomprimeerd ≈45 KB); `zoek()` zoekt in de browser op het
  woord, elke vorm en het begin ervan, op frequentierang `r`.
  `woorden-maken.ts` maakt de lijst uit Wiktionary (kaikki.org) en een
  frequentielijst uit ondertitels (FrequencyWords), beide CC BY-SA 4.0:
  - Een vorm telt alleen voor een woord als hij niet ook een ander soort woord
    is (*niet*, *voor*) en geen vorm van een echt werkwoord (*kom*). Een
    werkwoord is echt als zijn eigen verleden vormen voorkomen; Wiktionary kent
    veel zeldzame werkwoorden die gelijk zijn aan een meervoud (*huizen*).
  - Gedeelde vormen gaan naar het meest gebruikte werkwoord (*wist*: weten,
    niet wissen).
  - Het geslacht komt van de betekenis met de meeste senses, in Wiktionary's
    volgorde (de eerste is de gewone); de pagina toont alleen dat lidwoord.

  `Woordenlijst` is een discriminated union op `taal`: de Nederlandse lijst
  en de **Poolse** (`PoolsNaamwoord`: geslacht en zeven naamvallen in
  enkelvoud en meervoud; `PoolsWerkwoord`: aspect, partner, zes vormen zonder
  hulpwerkwoord en zes van de verleden tijd; allebei met een korte Engelse
  betekenis). `zoek()` en de zoekpagina zijn gedeeld; de kaart in
  `woordzoeker.tsx` kiest op `lijst.taal`. `zoekvorm()` vouwt ook *ł* naar
  *l*, en de vormen per woord worden één keer per lijst genormaliseerd
  (WeakMap), want de Poolse lijst heeft zo'n 45.000 vormen (≈610 KB,
  gecomprimeerd ≈170 KB). `woorden-maken-pl.ts` maakt hem:
  - Een woord is een lemma op zijn kopregel, niet op zijn senses: Wiktionary
    merkt ook "female equivalent of pan" (*pani*, *sąsiadka*) als vorm.
  - Een vorm telt niet als hij ook een functiewoord is of een vorm van een
    bijvoeglijk naamwoord, voornaamwoord of telwoord (*dobra*, *tego*). Een
    vorm van meer woorden (*mam*: mieć en mama) gaat naar het woord dat het
    meest gebruikt wordt in de vormen die het alleen heeft.
  - Elk zelfstandig naamwoord en werkwoord uit de Poolse lessen en uit de
    vette voorbeelden van de grammatica komt erin, ongeacht de telling; en
    bij een werkwoord zijn partner van het andere aspect, als die gebruikt
    wordt.
  - De tabel van *pani* staat in Wiktionary onder het voornaamwoord en wordt
    daar opgehaald. Werkwoorden die alleen met *się* voorkomen staan met de
    hand in `pl-aanvullingen.json`: de tags zeggen dat niet betrouwbaar.

  **Plaatjes** (`beelden-maken.ts`, `woorden/beelden.json`, `public/beeld/`):
  per taal woord → hoogstens twee Fluent Emoji (MIT), als code (`1f34e`).
  Het script koppelt via de emojinamen van Unicode (CLDR) in het Nederlands en
  het Pools: eerst op de naam (🍎 heet "rode appel"/"czerwone jabłko"), anders
  op een trefwoord dat hoogstens twee emoji hebben. Het Hindi alleen op de naam
  (`"trefwoorden": false`), de rest met de hand. Correcties per taal in
  `beelden-aanvullingen.json` (`weg`, `keuze`). Een vierde argument (`hi`)
  maakt alleen die talen opnieuw; de andere komen ongewijzigd uit
  `beelden.json`, zodat een nieuwere CLDR ze niet ongevraagd verandert. Alleen
  de gebruikte plaatjes gaan naar `public/beeld/` (≈560 SVG's, ≈1,8 MB in de repo; de browser haalt
  er per kaart één of twee, lazy). De site voegt ze bij het laden aan de lijst
  toe met `metBeelden(lijst, beelden)`; `LijstBeelden` is een optioneel veld
  van beide woordenlijsten, zodat de woordenlijst-scripts en het
  plaatjes-script elkaar niet overschrijven.
  - Hulpwerkwoord: `aux`/`trans=unacc` uit Wiktionary, aangevuld met de lijst
    `hulp`. Een scheidbaar werkwoord op een basis met *zijn* krijgt *zijn*
    (*weglopen*).
  - Zwakke werkwoorden worden tegen 't kofschip gecontroleerd; wat afwijkt
    (*zeggen → zei*, *bakken → gebakken*) heet onregelmatig en staat in de
    uitvoer om na te kijken.
- **Import vergelijkt zonder sleutelvolgorde** (`stabiel()` in `import.ts`):
  Postgres `jsonb` geeft `{ pl, nl }` terug als `{ nl, pl }`; zonder sortering
  zag elke import elke les vanaf fase 1 als gewijzigd.
- **Lesbestanden bewaken** (`sites/taal/scripts/lessen-regels.ts`): het schema
  zegt wat een les mag zijn, `controleer()` wat een goed bestand is (pad en id
  kloppen, elke regel in de taal van de les en voor elke lezer (`pl`, `en`),
  Engels bij elke oefening die het nodig heeft, aantallen, elk oefentype aanwezig, een
  `orden`-zin met één volgorde). `npm run check:lessen` en de test van de site
  gebruiken dezelfde regels; fase 0 is ouder dan de schrijfwijzer en valt
  alleen onder de basisregels. Per pakket (`PAKKET` in `lessen-regels.ts`) staat voor welke lezers de
  teksten er moeten zijn: Nederlands voor `pl`, `en` en `nl`, Pools alleen
  voor `nl`, en daar geldt de schrijfwijzer vanaf fase 0.
  `controleerGrammatica()` doet hetzelfde voor
  de grammaticabestanden (map = taal, titel/kort/tekst voor elke lezer: `pl`,
  `en` en `nl`; een `verschil` alleen voor de lezers van die taal plus `nl`;
  geen
  vormen `{m|v}` in vet), `controleerLinks()` of elke verwijzing uit een les
  bestaat en over dezelfde taal gaat.

Stappen voor een nieuwe site:

1. `sites/<naam>/` scaffolden (Next.js) met `@imprint/content-core`,
   `@imprint/extension-api`, `@imprint/runtime-admin` en
   `@imprint/widgets-standard` als dependencies en in `transpilePackages`.
2. Catalogus samenstellen: `src/widgets/registry.ts` kiest schema's uit
   `standardWidgets` (plus eventuele eigen widgets), `src/widgets/components.tsx`
   de bijbehorende viewers uit `standardViewers`.
3. `imprint.config.ts` schrijven (`defineImprint`: id, `store.databaseUrl` +
   `contentDir`, `widgets: widgetRegistry`, sessiecookie, assets) en in
   `src/lib/content.ts` met `createImprint()` tot instantie maken. MariaDB of
   Postgres: het URL-schema beslist.
4. `src/lib/widget-context.ts` voor de `WidgetContext`, en een route die
   `PageRenderer` met de eigen viewers en die context aanroept; zie
   `sites/imprint/src/app/[...slug]/page.tsx`.
5. Huisstijl in `globals.css`: het tokencontract van de standaardwidgets (§3)
   vullen met het eigen palet, de classes `eyebrow` en `markdown`, en een
   `@source` per engine-package. Eigen globale elementregels horen in
   `@layer base`: buiten een laag overschrijven ze élke Tailwind-utility, dus
   ook die van de widgets.

De kern verandert daarbij niet — dat is de kern van het ontwerp.

Een zevende site, `sites/markwestbroek`, is **Marks persoonlijke site**
(poort 3800, markwestbroek.nl): pagina's en menu uit de store, geen plugins.
De voorpagina is één eigen domeinwidget, `patchbay`:

```mermaid
flowchart LR
    C["config (zod, registry.ts)<br/>naam + modules[]"] --> V["Patchbay (client)<br/>src/components/patchbay.tsx"]
    V --> D["DOM: bronmodule met uitgangen,<br/>modules met ingang"]
    D -- "getBoundingClientRect<br/>(ResizeObserver, fonts.ready)" --> M["jackposities"]
    M --> K["SVG-paden per kabel<br/>(requestAnimationFrame)"]
```

- De kabels worden uit de **gemeten** jackposities getekend, niet uit vaste
  coördinaten: het rack mag dus omvloeien en modules mogen erbij of eraf.
- Breed (rack ≥ 900 px): kabels naar een rij erboven lopen door de goot onder
  die rij, kabels naar dezelfde hoogte hangen onder het rack. Smal: alleen een
  kort stompje per jack, anders loopt de kabel over de tekst.
- Beweging: een lichte deining per kabel; de aangewezen kabel (module of
  uitgang, muis of toetsenbord) zwaait harder en de rest dimt. Bij
  `prefers-reduced-motion` staat alles stil.
- Kleuren en maten staan als tokens (`--pb-*`) in `globals.css`.
- De widget `contact` is een formulier met een server action
  (`src/app/contact-action.ts`) die `sendContactMessage` uit de engine
  aanroept: honeypot, limiet per IP, mail naar `CONTACT_TO` (omgeving, nooit in
  de pagina). Zonder SMTP logt hij in ontwikkeling en meldt hij in productie
  dat het formulier nog niet werkt. De sectie krijgt serverside een `id`, dus
  een knop naar `#contact` werkt zonder script. De teksten staan per taal
  (`nl`, `pl`) in `src/lib/contact-teksten.ts`, gedeeld door formulier en action.
- Vertaalde pagina's zijn eigen pagina's met de taalcode als laatste
  slugdeel (`woonwagen/pl`); `PageView` zet daar `lang` op de inhoud
  (`pageLang`). `<html lang>` blijft die van de site, want `Locale` in
  content-core kent alleen `en` en `nl`; een echte meertalige site (zoals
  `sites/taal`) is een ander patroon.
- De woonwagen is een sectie (`/woonwagen`) van dezelfde instantie;
  `woonwagen.markwestbroek.nl` is alleen een doorverwijzing in Caddy.

Een tiende site, `sites/pi`, is de **praktijksite voor Postural Integration**
(poort 3980, pi-utrecht.nl; nog niet live), overgezet van WordPress. Het
kleinste meertalige patroon: geen plugins, alleen pagina's en menu in `nl` en
`en` (dezelfde lagen als paratmos: `(site)` en `(en)/en`, `lib/locale.ts`).
Twee site-eigen keuzes: `menuToNav(menu, locale)` zet het `/en`-voorvoegsel
voor de Engelse menuregels, en de widget `text` krijgt een eigen viewer zonder
`WidgetFrame` (open tekst op de pagina). Oude WordPress-adressen lopen via
`aliases` in de siteconfig; de catch-all kijkt eerst naar de hele slug, dan
naar het eerste segment. `{{leeftijd:…}}` in een tekst rekent de viewer op de
server uit; de paginaroutes hebben `revalidate = 86400` (ISR) in plaats van
een client-component, omdat props van een client-component in de RSC-payload
en dus in de broncode van de pagina staan: zo blijft een geboortedatum privé.

```mermaid
flowchart LR
    U["/over-postural-integration/…"] -->|alias, 308| N["/traject, /waarom-pi, /kennismaken"]
    NL["/&lt;slug&gt;"] --> S[(store: page nl)]
    EN["/en/&lt;slug&gt;"] --> SE[(store: page en, exactLang)]
    SE -.->|ontbreekt| NL
```

**Taal van het document en lettertypen (vedatour).** De site heeft geen
`app/layout.tsx`: de publieke route `(site)/[[...slug]]` en `admin`
hebben elk een eigen root-layout die `Root` (`components/root.tsx`)
aanroept met hun taal, zodat `<html lang>` de taal van het adres is (`pl`
op `/pl/…`; de admin is `en`). Wisselen tussen beide is een volledige
paginalading. Een `not-found.tsx` in de publieke route houdt de 404 binnen
kop en voet. De lettertypen zijn eigen bestanden (`app/fonts/*.woff2`,
variabel, per schrift met `unicode-range` in `app/fonts.css`): de build
haalt niets meer bij Google op, en een browser haalt alleen het schrift dat
een pagina nodig heeft.

Een elfde site, `sites/vedatour`, is de **toursite van Vedaji** (poort 3990,
vedatour.org; nog `noindex`; de pagina's per land zijn gewone pagina's met
`events-map` en `events` gefilterd op de tag van het land): zeven talen, met Engels als basistaal, en één
plugin (`eventsPlugin()`). Anders dan paratmos en pi, met een map per taal,
bedient hier **één route** alle talen: `(site)/[[...slug]]`. `addressOf`
(`lib/locale.ts`) haalt met `splitLocalePath` de taal uit het adres; de layout
staat in dezelfde map, krijgt dus ook de `slug` en kiest er menu, taalkeuze en
`lang` bij, zonder client-component. Een taal erbij is een regel in
`imprint.config.ts` plus teksten. De agenda bestaat in elke taal
(`pluginPublicRoute` met `locale` en `pathPrefix`), een pagina zonder
vertaling gaat naar de basistaal. `revalidate = 3600`, omdat "komend" bij het
renderen wordt bepaald. Evenementen kent de root-seed niet; die komen met
`scripts/put-content.ts` door de store.

```mermaid
flowchart LR
    U["/nl/events, /vedaji, …"] --> A[addressOf: taal + slug]
    A --> P{plugin-events?}
    P -->|ja| E[agenda en kaart in die taal]
    P -->|nee| S[(store: page in die taal)]
    S -.->|geen vertaling| B[zelfde pagina, basistaal]
```

Een negende site, `sites/agendaas`, is **Agendaas** (poort 3950, agendaas.nl;
nog niet live): de zelfstandige prikker. Eén plugin aan (`prikkerPlugin()`, onder
`/prik`), pagina's en menu uit de store, en de huisstijl van AGENDAAS-DESIGN
(bron in `marketing/agendaas/`, niet gecommit): tokens licht en donker via
`prefers-color-scheme`, `--color-accent-2` als de gele "open plek" (beste of
gekozen moment), het woordmerk als SVG in `public/brand`. De prikker gebruikt
`accent-2` met terugval op `accent`, dus op een site zonder dat token werkt hij
ook. De catch-all geeft `call: pluginAction` mee en zet de vier prikkerpagina's in
`generateStaticParams`, zodat ze statisch zijn.

Een achtste site, `sites/paratmos`, is de **zakelijke site van Paratmos**
(poort 3900, paratmos.nl; nog niet live). Het is de eerste kleine site die
pagina's combineert met drie plugins zonder ledendeel:

```mermaid
flowchart LR
    R["/[...slug]"] --> P{"pagina in de store?"}
    P -- ja --> PV["PageView<br/>widgets uit registry.ts"]
    P -- nee --> PL["pluginPublicRoute"]
    PL --> B["plugin-blog<br/>/blog, /blog/&lt;slug&gt;"]
    PL --> W["plugin-wiki<br/>/kennisbank/…"]
    PL --> G["plugin-glossary<br/>/terms/&lt;slug&gt;"]
    PL -- "geen treffer of niet openbaar" --> N["404"]
```

- Een pagina uit de store gaat vóór de plugins (bij commonground andersom),
  zodat `begrippen` een gewone pagina met de `glossary`-widget kan zijn. Er is
  geen `/members`: inhoud die niet openbaar is, geeft 404.
- De file-store kent geen plugin-typen. Zonder `DATABASE_URL` toont de site
  alleen de pagina's; blog, kennisbank en begrippenlijst zijn dan leeg. De
  beginteksten staan in `content/items/<type>/<slug>.json` en gaan met
  `scripts/put-content.ts` door de `WritableContentStore` de database in
  (zelfde regels als `put-pages` van markwestbroek: ongewijzigd wordt
  overgeslagen, een bewerking uit de admin wordt niet overschreven zonder
  `--force`).
- Eigen widgets, alle drie server-only (SVG, HTML en CSS, geen clientcode):
  `doorbraak` (de opening van de voorpagina: het beeld uit het logo groot op
  inkt, over de volle schermbreedte), `drie-eenheid` (processen boven,
  gegevens en regels onder, als gelijkzijdige driehoek, met een ring eromheen
  voor diensten, visie, doelen en wat van buiten komt; vijf of zes namen
  krijgen een vaste indeling, `INDELING` in de component) en `afleiding` (het model als klasse, de afgeleiden op
  een lijn ernaast). Daarnaast `contact` (zoals op markwestbroek.nl, alleen
  Nederlands).
- De huisstijl volgt de merkrichtlijnen van Paratmos (juni 2026): de tokens
  `--pm-inkt`, `--pm-primair`, `--pm-atmosfeer` en `--pm-tint` in
  `globals.css`, Montserrat voor koppen en woordmerk, de logo's in
  `public/brand`. `--accent` is een donkerder blauw dan Primair, omdat Primair
  op wit te weinig contrast geeft voor kleine tekst en knoppen.
- Twee talen (design/meertaligheid.md, laag 4): `locales: ["nl", "en"]`.
  Eén root-layout (`<html lang="nl">`) voor beide; de Engelse kant is een
  eigen route group `app/(en)/en/` met layout, startpagina en
  `[...slug]` (`dynamicParams`), waarvan alles in een element met
  `lang="en"` staat. Zo blijven beide kanten SSG en is er geen experimentele
  `global-not-found` nodig, die twee root-layouts zouden vragen. Een Engels
  adres zonder vertaling stuurt door naar het Nederlandse (307). De taalkeuze
  is een client-component (`language-choice.tsx`): de layout kent de pagina
  niet, dus krijgt hij per taal de lijst slugs mee (`lib/locale.ts`) en leest
  hij het pad zelf. `PageView` geeft de widgets `locale`, `pathPrefix` en
  strikte `readOptions`.
- `test/content.test.tsx` rendert elke pagina, valideert de plugin-inhoud met
  de schema's van de plugins en controleert dat elke interne link in pagina's,
  wiki, begrippen en posts naar een bestaand adres wijst.

Een tiende site, `sites/demo`, is de **demo** (poort 3850,
demo.imprint-engine.nl; ontwerp in [design/editor-demo.md](design/editor-demo.md)):
een verzonnen buurttuin om de studio en de plugins voor leden te proberen. De
opbouw komt van `sites/commonground` (dezelfde zes plugins), de inhoud uit
`scripts/demo-content.ts`.

```mermaid
flowchart LR
  B[Bezoeker] -->|/probeer| T{Kies}
  T -->|Naar de studio| V["wegwerpredacteur<br/>bezoeker-xxxxxx, rol editor"]
  T -->|Sanne / Joris| M["demo-lid, rol reader<br/>nieuw willekeurig wachtwoord"]
  V --> S["studio /admin/page/edit/speeltuin"]
  V -.->|menu, thema, site, gebruikers, bestanden| G["demo-guard: Niet in de demo"]
  M --> C["groepen, agenda, kantlijn"]
  R["met de hand<br/>deploy.sh reset demo"] -->|schema's weg, migreren,<br/>seed-demo, herstart| DB[(Postgres demo)]
  S --> DB
  C --> DB
```

- **Inloggen zonder wachtwoord, zonder engine-wijziging.** `/probeer` maakt
  met `users.create` een wegwerpaccount en logt in met `auth.signIn`; voor een
  demo-lid zet hij eerst `users.setPassword` op een nieuw willekeurig
  wachtwoord. De sessie duurt twee uur (`session.hours`). Een test bewaakt dat
  deze actions in geen andere site voorkomen.
- **De smallere regel staat in de site.** De admin van de engine vraagt bij
  opslaan alleen `canEdit` (update op `*`). Wat een wegwerpredacteur niet mag
  (menu, thema, site, relaties, gebruikers, tokens, bestanden) weigeren de
  admin-routes en `"use server"`-wrappers van de site (`src/lib/demo-guard.tsx`);
  uploads weigert daarnaast een PDP die `inProcessPdp` omwikkelt
  (`imprint.config.ts`).
- **Geen SSRF.** De catalogus is de hele standaardset, behalve `album`, `api`
  en `v3model`: die halen serverzijdig een adres op dat de redacteur intypt.
  `posts` komt van plugin-blog, niet uit de standaardset (dezelfde naam).
- **Per verzoek gerenderd** (`dynamic = "force-dynamic"` in de root-layout):
  na een reset is er geen build nodig, alleen een herstart (die ook
  de drafts in het geheugen van de studio leegt). `robots.txt` sluit alles af.
- **Reset:** `deploy.sh reset demo` gooit de schema's `drizzle` en `public` weg,
  migreert, draait `seed-demo` (via de store, nooit SQL) en herstart. De
  datums in de seed tellen vanaf vandaag en reiken zo'n drie maanden vooruit;
  Mark reset met de hand als de demo te vol raakt (geen cron). De demo gaat niet mee in `backup.sh`.

De site `sites/lichtdraad` is **lichtdraad.nl** (poort 3960; nog `noindex`):
korte films, en films bij liedjes. Eén taal, geen plugins, pagina's en menu uit
de store. Wat afwijkt van de andere kleine sites:

```mermaid
flowchart LR
    B[Browser] -->|"/media/*"| C[Caddy: file_server]
    C --> M["/srv/lichtdraad-media"]
    B -->|al het andere| N[Next.js, poort 3960] --> S[(store)]
```

- **Films buiten de store.** De mediabibliotheek kent geen video, en films van
  tientallen MB horen niet in git. Caddy geeft ze zelf, met range requests
  (spoelen, en Safari speelt zonder niet af). Lokaal staan ze in
  `public/media/`, door git genegeerd.
- **De draad** (`components/draad.tsx`, server-only): elke film tekent zijn eigen
  stuk SVG in een `viewBox` van 0 tot 100 die meerekt; `threadPath` laat het
  beginnen waar het vorige ophield. Er wordt dus niets gemeten. Staan beeld en
  tekst onder elkaar, dan loopt de draad erachterlangs.
- **Volgorde naar het jaar.** Een filmpagina draagt de widget `film` met haar
  `jaarfeest`; `filmsOpKalender` (`src/lib/films.ts`) leest die via
  `listPages({ prefix: "films/" })` en sorteert op de dagen tot het feest voorbij is
  (`src/lib/jaarfeesten.ts`, datums in Nederlandse tijd, Pasen berekend). Dit is een
  eigenschap en geen `validFrom`: de geldigheid van de inhoud verandert niet. De
  pagina's hebben `revalidate = 3600`; de tijdreis van de admin toont ook de volgorde
  van die dag.
- **Proeven** (`proeven/…`) zijn gewone pagina's buiten het voorvoegsel `films/`, dus
  `filmsOpKalender` ziet ze niet. Het overzicht is een `draad` met een ingevulde lijst.
- **Volle breedte** gaat met `cqw` van `.ld-site` in plaats van `vw`: in de
  studio is dat de breedte van het canvas.
- De lettertypen zijn eigen bestanden, zoals bij vedatour.

Een elfde site, `sites/help`, is **help.imprint-engine.nl** (poort 3150;
ontwerp in [design/help-site.md](design/help-site.md)): de handleiding voor
redacteuren als wiki, zonder admin. De bron is `docs/handleiding.md`; de
build importeert hem.

```mermaid
flowchart LR
  MD["docs/handleiding.md"] -->|"npm run build = import-handleiding.ts && next build"| P["parseHandleiding()<br/>## → pagina, FOLDERS → map,<br/>links → GitHub / #anker"]
  P -->|"putItem alleen bij verschil,<br/>deleteItem wat verdween"| DB[(Postgres help)]
  DB -->|wikiPlugin publicRoute, SSG| S["/handleiding/&lt;map&gt;/&lt;pagina&gt;"]
  DB -->|SearchPage over wiki-page| Z["/zoeken"]
```

- **De build schrijft.** `npm run build` draait eerst `scripts/import-handleiding.ts`;
  op de VPS heeft de build de database (BuildKit-secret), in CI niet: dan slaat
  de import over. Het script schrijft via de store, alleen waar de
  gevalideerde data verschilt van de huidige versie.
- **Puur deel apart.** `scripts/handleiding.ts` (`parseHandleiding`) kent geen
  store of bestanden; de tests draaien het op het echte bestand: elk hoofdstuk
  een pagina, geen verouderde regel in `FOLDERS`, geen relatieve links, en
  dezelfde kopje-ids als de `Markdown` van de engine (die `headingId` niet
  exporteert; de site heeft dezelfde regel).
- **Een lege widget-registry**: de site bouwt geen pagina's uit widgets.

## 8. Tests: contractsuite en karakterisatie

`npm test` draait in elke workspace diens eigen `test`-script (`npm run test
--workspaces`), met Node's ingebouwde testrunner (`node --test` via `tsx`,
geen extra framework); CI doet hetzelfde. Per workspace, omdat `tsx` de
tsconfig van de map pakt waarin hij draait: de site-tests hebben de
`@/`-paden van de site nodig, en straks hebben engine-packages hun eigen
tsconfig. De tests zijn
**karakterisatietests** (Fase 0): ze leggen het huidige gedrag vast, zodat de
extractie in Fase 1–4 aantoonbaar niets verandert. Ze schrijven géén
verwachtingen voor die de code nu niet waarmaakt.

| suite | bestand | bewaakt |
|---|---|---|
| **ContentStore-contract** | `packages/content-core/test/store-contract.ts` | de leessemantiek die élke backend moet delen: taal-overlay op EN, drafts/toekomst verborgen, `asOf` in de toekomst, prefix, sortering, schema-defaults, widget-validatie bij lezen. Eén fixture-set (`fixtures.ts`), door elke backend zelf gematerialiseerd |
| file-store | `test/file-store.test.ts` | contract + file-eigen: `asOf` = alleen valid time, lege mappen, kapot bestand breekt de build |
| **WritableContentStore-contract** | `test/writable-contract.ts` | de schrijfkant die elke databasebackend deelt: nieuwe versie supersedeert, historie nieuwste eerst, tijdreizen op beide assen, tombstone, `listItems` negeert valid time en sorteert op slug/lang, zod- en referentieweigering, onbekende widget geweigerd bij opslaan |
| db-store (MariaDB) | `test/db-store.test.ts` | lees- + schrijfcontract tegen `TEST_DATABASE_URL`, tabellen uit `drizzle/` |
| db-store (Postgres) | `test/db-store.pg.test.ts` | exact dezelfde suites tegen `TEST_PG_DATABASE_URL`, tabellen uit `drizzle-pg/` |
| memory-store | `test/memory-store.test.ts` | exact dezelfde suites tegen de geheugen-backend; draait altijd, geen database nodig |
| **UserStore-contract** | `test/user-store-contract.ts` | aanmaken, lijst zonder hash, dubbele/ongeldige namen en zwakke wachtwoorden geweigerd, inloggen, eigen wachtwoord wijzigen, laatste-admin-bewaking, verwijderen; draait binnen de MariaDB- en de Postgres-suite |
| contenttypecatalogus | `test/content-types.test.ts` | default alle typen, versmallen per site, onbekend type geweigerd; legt de lijsten vast die de admin vroeger met de hand bijhield |
| grenscontrole | `scripts/check-boundaries.mjs` (vóór `npm test`) | geen package importeert uit een site (`@/`, `sites/`); `content-core` en `extension-api` importeren geen React of Next |
| plugins in de instantie | `packages/extension-api/test/imprint.test.ts` | een plugin brengt typen mee; ongeldige naam, ontbrekende versie, dubbel geconfigureerd en een bestaand type worden bij `defineImprint` geweigerd met de naam van de plugin |
| toegang | `test/access.test.ts` | de vaste regelset per rol, batch in volgorde; `permit()`: publiek vraagt nooit, een kapotte PDP is nee; `guardReads()` op de geheugenstore: bezoeker ziet niets beperkts (typed reads én `listItems`/`getItem`), reader alles, schrijven en historie ongemoeid; legacy `visibility` → `access` |
| **browsertests admin** | `sites/musicbrain/e2e/*.spec.ts` (Playwright, `npm run test:e2e`) | inloggen en uitloggen per rol, lijsten en dashboard, 404 op typen buiten de catalogus, opslaan met revalidatie van de publieke pagina, validatie, historie en herstel, aanmaken en verwijderen, gebruikersbeheer, studio-rooktest; beperkte pagina: bezoeker → /members → 404 en niet in de API, reader ziet hem, editor ziet hem in de admin, weer publiek → terug op de eigen URL; elke test faalt op een console-error. `e2e/serve.ts` maakt `imprint_e2e` leeg, migreert, seedt via de store en start `next build` + `next start` op :3200; `test:e2e:dev` doet hetzelfde tegen `next dev` in `.next-e2e`, omdat React hydration- en propfouten alleen in development meldt |
| backendkeuze | `test/db.test.ts` | `dialectOf()`: URL-schema → dialect |
| composition root | `packages/extension-api/test/imprint.test.ts` | `defineImprint` weigert ongeldige config; `resolveImprint` levert file-/MariaDB-/Postgres-instantie met juiste write-side, users, sessie- en asset-defaults; `createImprint` is één instantie per id |
| widget-model | `test/widgets.test.ts` | `WidgetTypeRegistry` (dubbel, onbekend, ongeldig, defaults), layoutschema's |
| relaties, itinerary | `test/relations.test.ts`, `test/itinerary.test.ts` | `extractRefs`/`validateReferences`, afgeleide reis |
| renderer-normalisatie | `packages/runtime-admin/test/layout.test.ts` | `layoutRows()`: legacy template+regio's → rijen, presets |
| studio-ops | `sites/musicbrain/test/layout-ops.test.ts` | `applyOp()`: alle draft-mutaties, geen widgetverlies, limieten |
| catalogus | `sites/musicbrain/test/catalog.test.ts` | de exacte widgetset van MusicBrain, en dat alle `content/`-pagina's ertegen valideren |
| **renderer (golden HTML)** | `sites/musicbrain/test/render/` | de HTML van `PageRenderer`, alle viewers, `DefaultView` en `SiteChrome`; zie hieronder |
| **CSS-dekking** | `sites/musicbrain/test/render/css-coverage.test.ts` | dat elke class in de golden HTML CSS krijgt uit de eigen bronnen van de site; zie hieronder |

De databasesuites draaien alleen met `TEST_DATABASE_URL` (MariaDB) en/of
`TEST_PG_DATABASE_URL` (Postgres): wegwerpdatabases waarvan de naam op
`_test` eindigt; de suites droppen en hermaken de tabellen met de échte
drizzle-migraties van het dialect. Lokaal: de Postgres-container maakt
`imprint_test` zelf aan; voor MariaDB eenmalig

```bash
docker compose exec -T db mariadb -uroot -pimprint-root -e \
  "CREATE DATABASE IF NOT EXISTS imprint_test; GRANT ALL ON imprint_test.* TO 'imprint'@'%';"
npm run test:db
```

Zonder die variabelen worden de suites overgeslagen, zodat `npm test` op een
kale checkout en in CI groen is. Een derde databasebackend (het bitemporele
register) is straks: één klasse op `DbContentStoreBase` plus één testbestand
van twintig regels dat dezelfde twee suites aanroept.

### Renderer-karakterisatie (Fase 2, stap 1)

Voordat de renderer naar de engine verhuist, ligt vast wat hij nu oplevert.
De suite rendert de échte server components naar HTML in gewone Node, met
React's eigen prerenderer (die async server components aankan), en vergelijkt
met *golden files* in `sites/musicbrain/test/render/__golden__/`: per
widgettype één bestand met al zijn gevallen, plus pagina's, default views en
de chrome.

```mermaid
flowchart LR
    FIX["fixtures.ts<br/>content + gevallen per widget"] --> MEM[("MemoryContentStore<br/>lees- én schrijfkant")]
    MEM --> CTX["WidgetContext<br/>lege leesopties"]
    F["fetch<br/>vaste antwoorden"]
    CTX --> VIEW["engine-renderer en DefaultView,<br/>MusicBrain-viewers, SiteChrome"]
    F --> VIEW
    VIEW --> HTML["HTML"] --> CMP{"gelijk aan<br/>golden?"}
```

- **Geen modules vervangen**: de test geeft de viewers een `WidgetContext`
  met de geheugen-backend en lege leesopties, precies wat een bezoeker buiten
  de as-of-preview krijgt. Alleen `fetch` (album- en api-widget) krijgt vaste
  antwoorden. Tot stap 3 importeerden viewers zelf `@/lib/content` en
  `next/headers`, en moest de test die via de experimentele `mock.module`
  vervangen; die afhankelijkheid en de vlag zijn weg.
- **Productieconfiguratie, niet de hint-paden**: de store heeft een
  schrijfkant, dus `planning`, `list` en `template` renderen echte data zoals
  op de databasesite, in plaats van "needs the database".
- **Dekking wordt afgedwongen**: een test faalt als een geregistreerd
  widgettype geen gevallen heeft, en een andere als een widget een URL
  ophaalt die geen vast antwoord heeft.
- **Deterministisch**: vaste antwoorden in plaats van netwerk, datums in 2025
  of 2026 en 2099 zodat "nu" er altijd tussen valt, en het footerjaar wordt
  geneutraliseerd.
- **Bewust gewijzigde weergave?** Draai
  `UPDATE_GOLDEN=1 npm test --workspace=musicbrain` en review de diff van de
  golden files zoals elke andere codewijziging.
- **Engine-packages in de test**: `tsx` past de JSX-instellingen van een
  tsconfig alleen toe op bestanden binnen diens map. Daarom draaien de
  site-tests met `sites/musicbrain/tsconfig.test.json`, die de
  site-instellingen uitbreidt naar `packages/*/src`. Next en `tsc` gebruiken
  gewoon `tsconfig.json`.
- **CSS-dekking**: de golden HTML ziet niet of een class ook CSS krijgt, en
  een build faalt er ook niet op. Staan componenten in een engine-package,
  dan moet Tailwind dat package scannen via een `@source`-regel in
  `globals.css`, anders verdwijnen hun classes stil. De testmap staat juist
  buiten de scan: de golden HTML bevat dezelfde classes en zou een vergeten
  `@source` maskeren. `css-coverage.test.ts` bouwt de CSS twee keer, zoals
  ingesteld en mét de golden HTML gescand (testcode blijft buiten, anders
  tellen class-achtige strings in tests mee), en eist dat die gelijk zijn.
  In Fase 2 stap 4 ving hij in het echt een ontbrekende `@source` voor
  `widgets-standard`.
  Elke bouw draait in een eigen Node-proces: de Tailwind-plugin cachet per
  invoerbestand, waardoor een tweede bouw in hetzelfde proces stil het
  eerste resultaat teruggeeft. Een gevoeligheidstest met een verzonnen class
  bewaakt dat de vergelijking echt iets kan vangen.

Gevonden bij het vastleggen, niet gerepareerd (karakterisatie verandert geen
gedrag): de releases-sectie in productmodus, dus ook op de productpagina,
toont releases met een datum in de toekomst, terwijl `/releases` die
verbergt. Staat in de backlog.

**Nog niet gekarakteriseerd** (bewust; staat in de backlog): de admin-flows
(login, save, restore, studio-save) en de API-routes. Die worden nu alleen
end-to-end bewaakt door `npm run smoke` en `npm run testcase:bitemporal`
tegen een draaiende site.
