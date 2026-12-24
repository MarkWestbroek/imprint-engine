# Ontwerp — meertaligheid (W5/S9)

Status: **stap A gebouwd (20-11-2026), stap B voor een deel** (zie §3), **stap
D voor een deel** (de site-kant, zie §5), C ontwerp. De keuzes
in §7 zijn besloten op 20-11-2026. Vervangt het denkstuk van juli 2026 (dat
ging alleen over vertalingen van inhoud, met Engels als bron; het staat nu in
§5, bijgewerkt).

Aanleiding: vrienden in Polen willen een site, deels zonder Engels. Een
eentalige Poolse site moet dus echt Pools zijn: inhoud, vaste teksten,
datums, en liefst ook de beheeromgeving.

## 1. Vier lagen

| Laag | Wat | Nu | Nodig voor een Poolse site |
|---|---|---|---|
| 1. Basistaal | in welke taal de inhoud van een site staat | Engels is hard de basis (`pickLang`); de schema's kennen alleen `en` en `nl` | ja |
| 2. Vaste teksten publiek | knoppen, datums, inlog-, zoek- en accountpagina's | door elkaar Engels en Nederlands, in de code | ja |
| 3. Beheeromgeving | de admin en de studio | Engels met Nederlandse stukken | als de redactie geen Engels leest |
| 4. Meer talen naast elkaar | vertalingen per item, `/pl/…`, taalkeuze | opslag kan het (`lang` per rij), site en admin niet | nee |

Laag 1 en 2 maken een site **eentalig in elke taal**. Laag 3 maakt het
**beheer** meertalig. Laag 4 maakt een site **meertalig**. Ze bouwen op
elkaar, maar 3 en 4 zijn los van elkaar.

```mermaid
flowchart LR
    L1["1. Basistaal per site<br/>(locales, defaultLocale)"] --> L2["2. Vaste teksten<br/>(catalogus + Intl)"]
    L1 --> L4["4. Meer talen naast elkaar<br/>(vertalingen, /pl/…)"]
    L2 --> L3["3. Beheeromgeving<br/>(taal per gebruiker)"]
    L2 --> L4
```

## 2. Laag 1 — basistaal per site

**Nu.** Elk item heeft `lang` (kolom in `content_items`, deel van de sleutel
`type + slug + lang`). Lezen kiest per slug de `en`-rij en legt de gevraagde
taal eroverheen. `Locale` is `z.enum(["en", "nl"])`. De siteconfig heeft al
`defaultLocale`, maar alleen de RSS-feed van MusicBrain leest hem. Gevolg:
de Nederlandse sites slaan Nederlandse tekst op als `en`, en een in de studio
als `nl` opgeslagen pagina geeft een 404 (gezien 30-09).

**Voorstel.**
- `Locale` wordt een taalcode (`z.string().regex(/^[a-z]{2}$/)`), en de
  siteconfig krijgt `locales: string[]` naast `defaultLocale`. Welke talen
  een site kent, is een instelling, geen schemawijziging.
- `pickLang` valt terug op de **basistaal van de site** in plaats van op
  `en`: volgorde *gevraagde taal → `defaultLocale` → `en`* (de laatste stap
  alleen voor bestaande data, zie keuze B).
- Schrijven zonder taal gebruikt `defaultLocale` (nu: `"en"` in
  `putItem`, `getItem`, `deleteItem`, `listVersions` en de `emptyData` van
  elk type).
- `<html lang>` en datumnotatie komen uit `defaultLocale` (nu vast in elke
  `layout.tsx`).
- De studio kiest standaard de basistaal en waarschuwt bij een taal die de
  site niet toont (backlog-punt van 30-09).

**Zo gebouwd (stap A, 20-11-2026).** Op drie punten anders dan het voorstel:
- `locales` en `defaultLocale` staan in **`imprint.config.ts`**, niet in de
  siteconfig in de store. De store moet de basistaal kennen vóór hij iets
  leest, en de siteconfig is zelf inhoud uit die store. Het veld
  `defaultLocale` in de siteconfig bestaat nog (de RSS-feed van MusicBrain
  leest het), maar de config is leidend.
- De basistaal geldt voor de **typen die de store per taal leest**: pagina,
  product, component en board-spec (`LANGUAGE_TYPES` in `content-core/src/lang.ts`).
  Menu's, thema's, beelden en de typen van plugins hebben geen eigen taal;
  hun rijen houden het etiket `en`. Menu's per taal horen bij laag 4.
- Een site zonder `defaultLocale` in haar config blijft op `en` staan en
  merkt niets van de wijziging.

De terugval *gevraagd → basistaal → `en`* zit in `pickByLang`. De laatste stap
vindt rijen van vóór de basistaal; zodra een site echte Engelse vertalingen
heeft (laag 4) moet hij eruit, anders komt een pagina die alleen in het Engels
bestaat ook op de Nederlandse site.

## 3. Laag 2 — vaste teksten op de publieke site

**Nu.** Een telling van zichtbare teksten in de code: runtime-admin ±120
(admin, laag 3), commonground-site ±35, plugin-wiki ±20, plugin-groups ±17,
widgets-standard ±13, de andere plugins elk 3–12. Datums met `nl-NL`, `en`
of `en-GB` vast in 14 plekken.

**Voorstel: een eigen kleine catalogus, geen i18n-bibliotheek.**
- Elk package dat zichtbare tekst heeft, krijgt `src/messages.ts`: één object
  per taal (`nl`, `en`, `pl`), met dezelfde sleutels, getypt op de
  Nederlandse of Engelse versie zodat een ontbrekende sleutel een
  compileerfout is.
  ```ts
  export const messages = {
    en: { previous: "Previous", next: "Next", allPosts: "All posts", postedOn: (d: string) => `Posted on ${d}` },
    nl: { previous: "Vorige", next: "Volgende", allPosts: "Alle berichten", postedOn: (d) => `Geplaatst op ${d}` },
    pl: { previous: "Poprzedni", next: "Następny", allPosts: "Wszystkie wpisy", postedOn: (d) => `Opublikowano ${d}` },
  } satisfies Catalog;
  ```
- De taal komt via de context die er al is: `WidgetContext` krijgt
  `locale` (uit `readOptions`), plugin-routes lezen hem uit de siteconfig.
  Een helper `t(messages, locale)` geeft het object, met terugval op `en`.
- Datums en getallen via `Intl` met de locale van de site; één helper
  (`formatDate(locale, d, stijl)`) in `content-core`, zodat er geen vaste
  `nl-NL` meer in de code staat.
- Een site kan teksten **overschrijven** (een eigen woord voor "Berichten"):
  de siteconfig krijgt `messages?: Record<string, string>` per taal. Later,
  niet nodig voor Polen.
- Een test per package: alle talen hebben dezelfde sleutels.

**Zo gebouwd (stap B, eerste deel, 20-11-2026).**
- `content-core/src/messages.ts`: het type `Catalog<T>` (Engels verplicht, een
  taal die een sleutel mist compileert niet), `messagesFor(catalogus, taal)`
  met terugval op Engels, en `formatDate(taal, datum, stijl)`.
- De taal van de vaste teksten is een eigen instelling: **`uiLocale`** in
  `imprint.config.ts`, standaard de basistaal. Zo krijgt een Nederlandse site
  Nederlandse knoppen zonder dat haar inhoud een ander etiket hoeft
  (commonground). De site geeft hem door als `WidgetContext.locale`; een site
  met meer talen kan dat later per verzoek doen.
- Catalogi in `nl`, `en` en `pl`: de standaardwidgets
  (`widgets-standard/src/messages.ts`) en de zoekpagina van de engine
  (`runtime-admin/src/messages.ts`). De kop en voet van de Imprint-site
  (`sites/imprint/src/messages.ts`) in `nl` en `en`.
- Client-eilanden (carrousel, inhoudsopgave) krijgen hun teksten als gewone
  data van de viewer; ze importeren geen catalogus.
- Wat een redacteur ziet als een widget nog niet is ingesteld ("Paste a V3
  model…") is beheer en hoort bij laag 3.

**Nog te doen in stap B.**
- De plugins van de community (groepen, blog, evenementen, annotaties, wiki,
  begrippen) hebben hun teksten in het Nederlands in de code, veel meer dan de
  telling hierboven: ook formulieren en foutmeldingen. Alleen commonground
  gebruikt ze. Omzetten naar een catalogus per plugin zodra een site ze in een
  andere taal nodig heeft.
- De datums in die plugins (`nl-NL` vast) naar `formatDate`; de blog gebruikt
  hem al.
- De plugins presentations en omnium, voor omnium en inrichting.
- Inlog- en accountpagina's voor leden.
- Datums in de standaardwidgets (berichten, tijdlijn) staan er als ruwe
  ISO-datum; bewust niet veranderd, want dat wijzigt wat MusicBrain toont.

Waarom geen `next-intl` of i18next: de packages moeten framework-vrij blijven
(`extension-api`, de stores), de hoeveelheid tekst is klein, en de taal komt
per site, niet per verzoek (behalve in laag 4). Een eigen catalogus is een
paar honderd regels en volledig getypt.

## 4. Laag 3 — de beheeromgeving

- Dezelfde catalogus in `runtime-admin` (±120 teksten, plus de schermen van
  plugins in de admin).
- **Taal per gebruiker**: een veld `locale` bij de gebruiker (keuze onder
  *Account*), standaard de basistaal van de site. Zo kan een Poolse redacteur
  Pools werken en Mark Nederlands op dezelfde site.
- **Formulieren**: `SchemaForm` maakt labels nu uit veldnamen. Per contenttype
  komt een labelkaart per taal (`labels: { pl: { title: "Tytuł", … } }`) naast
  het schema; zonder kaart blijft het de veldnaam. Zo hoeft het zod-schema
  zelf niet te veranderen.
- **De widgetcatalogus** in de studio: de naam van een widget blijft één naam
  (Hero, Cards; zo staan ze ook in het document voor opdrachtgevers), de
  hulptekst (ⓘ) en de labels van de velden gaan wel mee in de vertaling.
- Foutmeldingen van zod: een vertaalde `errorMap` per taal.

Dit is de grootste laag. Ze kan in stukken: eerst de schermen die een
redacteur dagelijks ziet (pagina's, studio, media, menu's), dan de rest.

## 5. Laag 4 — meer talen naast elkaar

Het plan van juli blijft staan, met één wijziging: **niet Engels maar de
basistaal is de bron.**

- **Een vertaling is een eigen item**: zelfde `type` + `slug`, ander `lang`,
  met een eigen bitemporale historie. Technische velden (versies, connectors,
  kleurtokens) zijn taalloos; alleen tekst verschilt.
- **Admin**: taaltabs boven het formulier en in de studio; in een andere taal
  een knop **"Vertaling maken"** (kopieert de bron); een kolom
  *vertaald ✓ / —* in de lijsten.
- **Verouderde vertalingen** (de bonus van het bitemporele model): een
  vertaling is verouderd als de bron een nieuwere `txFrom` heeft; de editor
  toont het verschil sinds de vertaling (`listVersions` heeft die bron nog).
- **Site**: een padprefix voor de andere talen (`/en/…`), de basistaal zonder
  prefix, zodat bestaande adressen blijven werken. Een taalkeuze in de
  header, `hreflang` alleen voor vertalingen die bestaan. Geen taal uit een
  cookie (slecht voor zoekmachines).
- **Later en apart te besluiten**: voorvertalen met een LLM in de knop
  "Vertaling maken" (kosten, wie controleert).

**Zo gebouwd (stap D, eerste deel: de site-kant, 20-11-2026).** Eerste
gebruiker is paratmos (besloten 20-11-2026), dat van WordPress met WPML komt.
De engine levert de bouwstenen; de routes zijn van de site.

- **Talen aanzetten**: `locales: ["nl", "en"]` in `imprint.config.ts`. Vanaf
  dat moment is een `en`-rij een vertaling en geen oude Nederlandse rij meer:
  de terugval op `en` vervalt (`legacyFallback`). Een site met nog
  `en`-etiketten draait dus eerst `relabel-lang`.
- **Strikt lezen**: `ReadOptions.exactLang`. Aan de Engelse kant bestaat een
  pagina zonder vertaling niet; geen Nederlandse tekst onder `lang="en"`.
  `localeReadOptions(taal, basistaal)` geeft de juiste opties.
- **Adres** (`content-core/src/lang.ts`): `splitLocalePath(segmenten, site)`
  haalt de taal uit het eerste segment, `localeHref(taal, pad, basistaal)`
  maakt het adres. Puur, dus zonder `headers()`: de basistaal blijft SSG.
- **Vertalingen van een pagina**: `pageTranslations(store, slug, site)`,
  daaruit `languageLinks(…)` voor de taalkeuze (een taal zonder vertaling
  wijst naar de startpagina van die taal) en `hreflangAlternates(…, baseUrl)`
  voor `Metadata.alternates`: absoluut, met `x-default` op de basistaal.
- **Taalkeuze**: `LanguageSwitch` in `@imprint/runtime-admin`; gewone links,
  geen cookie. Staat de kop in een layout, dan kent die de pagina niet:
  `LanguageSwitchClient` (`@imprint/runtime-admin/language-switch`) leest het
  adres in de browser en krijgt van de layout de slugs per taal
  (`pageSlugsByLocale`).
- **Menu per taal**: een menu is een type met een taal geworden. `main` in
  `nl` en in `en` zijn twee rijen; `getMenu("main", { lang })`. In de
  content-map `menus/main.en.json` naast `main.json`.
- **Sitenaam, tagline en motto per taal**: `translations` in de siteconfig
  (`{ en: { tagline: "…" } }`), gelezen met `localizedSite(site, taal)`.
- **Links in widgets**: `WidgetContext.pathPrefix` (`"/en"`); berichten,
  kruimelpad en boomweergave zetten hem voor het adres.
- **Zelfde slug in elke taal** (`/over-ons` en `/en/over-ons`). Vertaalde
  slugs zijn niet gebouwd.

Wat een site doet (schets; paratmos is het voorbeeld):

```tsx
// app/(site)/[[...slug]]/page.tsx: één route voor beide talen
const site = { locales: imprint.locales, defaultLocale: imprint.defaultLocale };

export async function generateStaticParams() {
  const out: { slug: string[] }[] = [];
  for (const locale of site.locales) {
    const pages = await store.listPages(localeReadOptions(locale, site.defaultLocale));
    for (const p of pages) out.push({ slug: localeHref(locale, p.slug, site.defaultLocale).split("/").filter(Boolean) });
  }
  return out;
}

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { locale, segments } = splitLocalePath((await params).slug ?? [], site);
  const slug = segments.join("/") || "home";
  const page = await store.getPage(slug, localeReadOptions(locale, site.defaultLocale, await readOpts()));
  if (!page) {
    // Geen vertaling: naar de pagina in de basistaal, als die er is.
    if (locale !== site.defaultLocale && (await store.getPage(slug))) redirect(localeHref(site.defaultLocale, slug, site.defaultLocale));
    notFound();
  }
  const ctx = { ...(await widgetContext()), locale, pathPrefix: locale === site.defaultLocale ? undefined : `/${locale}`,
                readOptions: localeReadOptions(locale, site.defaultLocale, await readOpts()) };
  …
}
```

**Zo gebouwd (stap D, tweede deel: de admin, 20-11-2026).** Alleen op een
site met meer dan één taal, en voor de typen met een taal (pagina, menu,
product, component, board-spec).
- **Taaltabs** boven het formulier en in de studio (`LanguageTabs`): één per
  taal van de site; een taal zonder versie staat er als `+ en`.
- **Vertaling maken** is geen aparte knop met een eigen actie, maar het openen
  van een item in een taal die het nog niet heeft. Het formulier of de studio
  begint dan met een kopie van de versie in de basistaal, in de nieuwe taal,
  en als concept waar het type concepten kent. Er wordt niets opgeslagen tot
  de redacteur opslaat. Zo is er geen nieuwe server action nodig en hoeft
  geen site iets aan haar routes te veranderen.
- **Dekking** in de lijst: een kolom *Translations* met per andere taal `en ✓`
  of `+ en`.
- **Verouderd**: een vertaling is verouderd als de versie in de basistaal een
  latere `txFrom` heeft. De lijst toont *outdated*, het tabblad een ⚠, en
  boven het formulier staat sinds wanneer, met een link naar de geschiedenis
  van de bron. Opslaan van de vertaling maakt haar weer bij.

- Het kader van de site in de studio (`StudioSlot.chrome`) krijgt `locale`
  mee: de taal van de pagina die bewerkt wordt, voor het menu van die taal.

**In de browser bekeken (20-11-2026, paratmos, door de sessie van die site):**
de kolom *Translations*, de tabbladen in de studio en het beginnen van een
vertaling werken; de routes van een site moeten `lang` ongewijzigd doorgeven
(niet `lang ?? "en"`), anders opent de admin op een Nederlandse site de
Engelse versie.

**Welke bronversie een vertaling volgt (11-12-2026).** Eerst was een
vertaling verouderd als de bron later was opgeslagen dan de vertaling. Dan
maakte elke opslag van de vertaling, ook een tikfout, haar weer bij. Nu legt
een record van het kerntype `translation` (sleutel `<type>~<taal>~<slug>`,
`TranslationSchema`) vast welke `txFrom` van de bron de vertaling volgt. Het
wordt geschreven als een vertaling ontstaat (formulier en studio) en als de
redacteur haar nakijkt (*Checked*, `markTranslationCurrent`). Via de store,
dus met historie: wanneer gemaakt, wanneer nagekeken. Een vertaling zonder
record (van vóór deze stap) valt terug op de oude vergelijking. Een eigen type
in plaats van een veld in het item, omdat niet elk vertaalbaar type een veld
`lang` heeft (het menu) en er dan geen migratie nodig is.

**Naast elkaar (11-12-2026).** `/admin/<type>/compare/<slug>?lang=en` zet het
origineel en de vertaling naast elkaar (`CompareScreen`, `compare-state.ts`).
Een pagina wordt twee keer gerenderd met de viewers van de site, elk met een
`WidgetContext` in de eigen taal. Hebben beide dezelfde opbouw (aantal rijen en
vakken), dan staan de rijen paarsgewijs naast elkaar en loopt een lange pagina
vanzelf gelijk; anders twee losse kolommen. De rijen, titel en tekst van het
origineel die verschillen van de gevolgde versie (`translation`-record,
`followedVersion`) krijgen een markering. Andere typen tonen hun velden naast
elkaar. Ewa (psycholog.pi-utrecht.nl) deed dit met de ruwe Markdown van de bron
naast de editor, zonder uitlijning en zonder te zien wat veranderde.

**Naast de editor (24-12-2026).** De studio toont op verzoek een tweede taal
naast het canvas (`?beside=<taal>`, `BesideTabs`): elke combinatie van twee
talen, niet alleen basistaal en vertaling. Links de opgeslagen versie van de
gekozen taal, alleen-lezen; rechts het concept dat je bewerkt. Zelfde regels
als het vergelijkscherm: rij naast rij bij gelijke opbouw, anders twee
kolommen, en de markering van wat in de bron veranderde als de bron ernaast
staat. Nog niet voor de formulieren van andere typen (menu, product).

**Vertalen op verzoek (24-12-2026).** Een knop per dienst met een sleutel
(Claude, DeepL) vult het concept met een vertaling van de opgeslagen versie
van de basistaal of van de taal ernaast (`translateDraft`,
`translate/segments.ts`, `translate/providers.ts`). De redacteur kiest de
dienst bij het klikken; opslaan blijft een eigen handeling. Alleen pagina's.

**Nog te doen in stap D.**
- Het verschil sinds de vertaling tonen (nu alleen een link naar de
  geschiedenis van de bron).
- De typen van plugins (bericht, wiki, begrip) hebben geen taal; hun routes
  bestaan alleen in de basistaal.
- `<html lang>` per taal is een keuze van de site. Twee root-layouts (route
  groups per taal) geven een echte `<html lang="en">`, maar Next vraagt dan
  de experimentele `global-not-found` en herlaadt de hele pagina bij een
  taalwissel. Paratmos doet het daarom anders: één root-layout met de
  basistaal, en een route group `(en)/en` waarvan alles in `<div lang="en">`
  staat. Dat is voor schermlezers en zoekmachines gelijkwaardig en is de
  aanbevolen weg.
- Widgets van plugins zonder taal (de blog) kennen `pathPrefix` niet en
  linken naar de basistaal; dat klopt, hun routes bestaan alleen daar.
- Inrichting (voorlopig alleen Nederlands, besloten 11-12-2026), en als laatste
  de taaltraining.

**De Imprint-site (10-12-2026).** Tweede gebruiker van laag 4, en de eerste
met vaste routes in code. Die routes hebben geen item om te vertalen: elke
route bestaat als dun bestand per taal en rendert één view met een `locale`,
met de tekst in een catalogus per pagina (`sites/imprint/src/texts`). De
pagina's uit de store volgen het patroon van paratmos. De kop staat hier in
de pagina en niet in een layout, dus de taalkeuze is een servercomponent die
de vertalingen van de pagina meekrijgt; een client-component is niet nodig.
Interne links in vertaalde inhoud staan met `/en` in de tekst zelf.

**De Omnium-site (11-12-2026).** Derde gebruiker, en een kopie van het
patroon van paratmos: alle pagina's komen uit de store, Engels onder `(en)/en`
in `<div lang="en">`, taalkeuze als client-component. De bestaande rijen
stonden al als `nl`, dus `relabel-lang` was niet nodig. De vertaling is één
keer met een script in de store gezet (pagina's, menu, `translations.en` van de
site), met per pagina een `translation`-record naar de Nederlandse versie
waarvan hij is gemaakt. `menuToNav(menu, prefix)` zet `/en` voor de
paginaverwijzingen van het Engelse menu; paratmos linkte daar tot nu toe naar
de Nederlandse pagina's en is meteen meegenomen.

**Wat de taaltraining erbij vraagt** (`sites/taal`, opgegeven door die sessie
op 20-11-2026). Die site lost het nu lokaal op en gaat als laatste over:
- Een **ingang** is daar de taal van de lezer plus een lespakket, niet alleen
  een taal: `pl` en `en` leren Nederlands, `nl` leert Pools. Menu, startpagina,
  naam en tagline in de kop hangen aan de ingang (`sites/taal/src/lib/ingang.ts`).
- Een tweede hostnaam die op een ingang opent, zonder `headers()` in de
  pagina, want alles blijft SSG.
- De interfacetaal staat los van de taal van de inhoud, en `<html lang>`
  volgt de ingang.
- Een pagina zonder taal in het adres hoort bij een ingang; als vertaling van
  één slug met de taal in het adres is dat netter.
- De taalkeuze in de kop verschilt per ingang, en wisselen houdt je op
  dezelfde les.
- **Niet overzetten**: lessen en grammatica. Die hebben de teksten per lezer
  in het item zelf (`dialoog { nl, pl, en }`) en zijn geen vertaalde items.
  Kandidaat zijn alleen pagina's, menu's, sitenaam en tagline en de vaste
  teksten.

### Alleen de wijzigingen vertalen (24-12-2026)

Een kleine wijziging in de basistaal hoort niet tot een nieuwe vertaling van
de hele pagina te leiden: dan gaan de verbeteringen van een vertaler verloren.
Daarom een voorstel per taal, met alleen de gewijzigde teksten opnieuw
vertaald, en een reviewscherm waar de redacteur per taal accepteert, bewerkt
of weggooit.

- **Wat is gewijzigd.** Vergeleken wordt de bron zoals de vertaling haar kent
  (het `translation`-record; zonder record de bron op het moment dat de
  vertaling werd opgeslagen) met de bron nu, per tekst en met haar plek.
- **De opbouw volgt de bron**, net als bij een verse vertaling: rijen, widgets,
  afbeeldingen en instellingen. Teksten houden hun vertaling zolang de
  brontekst dezelfde is, ook als het blok verplaatst is.
- **Voorstellen in de database**, niet in het geheugen: ze moeten een herstart
  overleven. Een werkvoorraad, geen content: één per pagina en taal, weg zodra
  er iets mee gedaan is.
- **Geen stille overschrijving.** Een voorstel onthoudt van welke bron- en
  vertaalversie het gemaakt is en wordt alleen geaccepteerd zolang dat nog de
  huidige zijn.
- **Accepteren = gevolgd.** De nieuwe versie volgt de bron weer; bij bewerken
  in de studio zegt de redacteur dat zelf met *Checked*.

## 6. Fasering

| Stap | Wat | Maat | Levert op |
|---|---|---|---|
| A | Laag 1: `locales`, basistaal in lezen en schrijven, `<html lang>`, waarschuwing in de studio. **Gebouwd 20-11-2026**, aangezet op de Imprint-site | S | Poolse inhoud correct opgeslagen en getoond |
| B | Laag 2: catalogi `nl/en/pl` in widgets-standard, de plugins en de site-chrome; `formatDate`. **Eerste deel gebouwd 20-11-2026**: de helpers, `uiLocale`, de standaardwidgets, de zoekpagina en de kop en voet van de Imprint-site; de plugins volgen | M | een volledig Poolse publieke site |
| C | Laag 3: admin-catalogus, taal per gebruiker, labelkaarten voor formulieren | L | Pools beheer |
| D | Laag 4: taaltabs, "Vertaling maken", dekking, `/en/`-prefix, `hreflang`, verouderd-melding. **Eerste deel gebouwd 20-11-2026**: de site-kant (strikt lezen, adres, `hreflang`, taalkeuze, menu en sitetekst per taal) en de admin (taaltabs, vertaling beginnen, dekking, verouderd-melding) | M + M + S | meertalige sites |

De Poolse site (de taaltraining) is er intussen, met een eigen oplossing in
de site. De volgorde is daarom (besloten 20-11-2026, zie keuze E): eerst de
engine, beproefd op de Imprint-site, dan inrichting en omnium, en de
taaltraining als laatste.

## 7. Keuzes (besloten 20-11-2026)

**A. Welke talen in de code?** *Besloten 8-11-2026: nl, en en pl.* Voorstel was: `nl`, `en` en `pl` nu; een vierde
taal is dan één catalogusbestand per package. De Poolse teksten vertaalt
Claude; iemand die Pools spreekt kijkt ze na voor de oplevering.

**B. Bestaande data die als `en` is opgeslagen maar Nederlands is**
(commonground, imprint, inrichting, omnium). *Besloten 20-11-2026:*
commonground blijft zoals het is (B1, geen `defaultLocale`; de organisatie
blijft bij Pleio). Imprint, inrichting en omnium krijgen B2: basis Nederlands,
en daarna een Engelse vertaling. Die vertaling heeft het etiket `en` nodig,
dus dat moet eerst vrij. Het script is `npm run db:relabel-lang -- --to=nl`
(op de VPS `./deploy.sh relabel-lang <site> --to=nl`); het raakt alleen de
typen met een taal.
- *B1 (voorstel)*: niets omzetten. De terugval *gevraagd → basistaal → `en`*
  vindt de oude rijen gewoon. Nieuwe opslagen krijgen de juiste taal.
  Nadeel: tot een item opnieuw wordt opgeslagen, klopt zijn label niet.
- *B2*: een script dat per site de `en`-rijen als nieuwe versie in de
  basistaal opslaat (via `WritableContentStore`, dus met historie). Schoon,
  maar raakt alle content; bij laag 4 alsnog nodig voor sites die echt
  tweetalig worden.

**C. Teksten overschrijven per site** (eigen woord voor "Berichten"): nu
meebouwen of later? Voorstel: later; de catalogus maakt het makkelijk.
*Nog open; speelt bij stap B.*

**D. Taal van de beheeromgeving.** Per gebruiker (voorstel) of per site? Per
gebruiker kost één veld en een keuzelijst, en laat een gemengde redactie
toe. *Nog open; speelt pas bij stap C.*

**E. Volgorde.** *Besloten 20-11-2026*, afgestemd met de sessie van de
taaltraining: de taalsites blijven voorlopig zoals ze zijn. De engine eerst,
op de Imprint-site: A (gebouwd), dan B, dan D met de Engelse vertaling van
Imprint. Daarna inrichting en omnium op dezelfde manier, en de taaltraining
als laatste (zie §5 voor wat zij erbij vraagt). C zodra een redactie geen
Engels leest.
