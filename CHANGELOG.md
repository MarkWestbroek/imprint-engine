# Changelog

Alle noemenswaardige wijzigingen aan de Imprint-engine. Formaat volgt losjes
[Keep a Changelog](https://keepachangelog.com/); versies volgen semver
(pre-1.0: **minor** = nieuwe capability, **patch** = fix). Zie
[docs/releasing.md](docs/releasing.md) voor het release-ritueel. Nieuwe
notities komen niet hier maar als eigen bestand in
[changelog.d/](changelog.d/README.md); de release zet ze hieronder.

## [Unreleased]
- **pi-utrecht.nl: geboortedata blijven privé**: `{{leeftijd:…}}` wordt
  alleen nog op de server uitgerekend. Eerder kreeg een client-component de
  geboortedatum mee, waardoor die in de broncode van de pagina stond. De
  pagina's van pi worden nu dagelijks opnieuw gerenderd (`revalidate`), zodat
  de leeftijd zonder rebuild meeloopt. Een test bewaakt dat er geen datum in de
  HTML komt.
- **pi-utrecht.nl: vertalingen nakijken en naast elkaar**: de admin van de
  tweetalige pi-site krijgt de knop *Checked* en het scherm *Side by side*,
  net als de Imprint-site en paratmos. De site is live sinds 11 december.
- **Hindi fase 3**: lessen 31–40 op bhasha om te vertellen en een mening te
  geven (*lagnā*, *milnā*, vroeger, *ke bād*/*se pahle*, *ki*, *jo … vah*,
  *chuknā*, lijdende vorm, laten doen, onwerkelijk *agar … hotā*), elk met
  een grammatica-onderwerp.
- **Nieuwe site `sites/pi` (pi-utrecht.nl)**: Marks praktijk voor Postural
  Integration, overgezet van WordPress (pi.markwestbroek.nl). Zeven pagina's in
  het Nederlands en het Engels (de vijf ontbrekende Engelse vertaald), een
  nieuwe vormgeving en beeldmerk, een openingswidget met foto, en een
  contactformulier in plaats van telefoonnummers. Leeftijden in een tekst
  (`{{leeftijd:1969}}`) rekenen zichzelf bij. De oude adressen onder
  `over-postural-integration/` sturen door. Op de VPS poort 3980 (compose,
  Caddy-blok, pg-init, stats); nog niet live.
- **Vertaling naast het origineel**: *Side by side* naast de taaltabs zet
  het origineel en de vertaling naast elkaar. Een pagina staat er met de echte
  widgets, rij voor rij tegenover elkaar, en wat in het origineel veranderde
  sinds de gevolgde versie is gemarkeerd. Andere typen tonen hun velden naast
  elkaar. Op de Imprint-site en paratmos.
- **musicbrain.nl/help verwijst door naar help.imprint-engine.nl**: elke
  pagina van de oude Help-wiki naar haar hoofdstuk in de nieuwe handleiding
  (Caddy).
- **Hindi fase 2**: lessen 21–30 op bhasha, elk met één nieuwe constructie
  (gebiedende wijs bij *tum*, *zou moeten*, moeten, *-kar*, samengestelde
  werkwoorden, *vālā*, vergelijken, voltooide tijd, aanvoegende wijs,
  *agar … to*) en een grammatica-onderwerp erbij.
- **help.imprint-engine.nl** (`sites/help`): de handleiding voor redacteuren
  als eigen imprint, met een pagina per hoofdstuk in mappen, zoeken, een vast
  adres per kopje en een afdrukversie. De bron blijft `docs/handleiding.md`:
  de build importeert het bestand in de wiki (alleen gewijzigde hoofdstukken
  krijgen een nieuwe versie). De knop Help in de admin van elke site wijst
  erheen.
- **Vertalingen weten welke bronversie ze volgen**: een nieuwe vertaling
  legt vast van welke versie van het origineel ze komt (kerntype
  `translation`). *Outdated* klopt daardoor altijd: een tikfout in de
  vertaling opslaan maakt haar niet meer bij. Met *Checked* in de melding zegt
  de redacteur dat de vertaling het origineel weer volgt. Aangesloten op de
  Imprint-site en paratmos.
- **Common Ground: Pleio-import houdt wiki-instellingen vast**: een nieuwe
  sync zet de afdrukinstellingen van een wiki (afdruklinks, reacties
  meeprinten) niet meer terug naar de standaard.
- **Wiki: reacties en kanttekeningen meeprinten**: een vinkje bij *Afdrukken /
  PDF* in de wikistudio. Dan gaan de annotaties van leden mee op papier, onder
  de pagina en in de afdrukversie van een map of de hele wiki; kanttekeningen
  met hun passage, zonder knoppen. Een site hangt ze in de afdrukversie via
  `itemExtra` van de publieke route (commonground doet dat).
- **Wiki: afdrukken instellen per wiki**: de instelling *Afdrukken / PDF* in
  de wikistudio kiest welke links er boven een pagina staan (alles, kort,
  alleen de pagina, uit). De links staan nu van klein naar groot: de pagina,
  de eigen map, de map daarboven, de hele wiki.
- **Een deel van een wiki als PDF**: `/<wiki>/print/<map>` zet één map met
  alles eronder in één afdrukdocument, voor een wiki die als geheel te groot
  is. Boven een wikipagina staat per map waar ze in zit een link "Deel: …",
  en de inhoudsopgave van de hele afdrukversie biedt elke map los aan.
- **De Imprint-site in het Engels**: alle pagina's van imprint-engine.nl
  bestaan ook onder `/en` (zelfde slugs), met een taalkeuze NL/EN in de kop en
  `hreflang` op elke pagina. De vier vaste routes hebben hun tekst per taal in
  `src/texts/`, de vier pagina's uit de store een vertaling als eigen item
  (`content/pages/<slug>.en.json`). De eigen widgets (galerij,
  plugincatalogus) volgen de taal van de pagina.
- **Seed kent de taal van de site**: zonder `--lang` neemt `db:seed` de
  `defaultLocale` uit `site.json` in plaats van `en`, en `--new` kijkt per
  taal of een pagina er al is, zodat een vertaling naast een bestaande pagina
  geseed kan worden.
- **Taaltraining: plaatjes bij de Hindi-woorden**: 217 woorden in *Zoek een
  woord* hebben een plaatje (कुत्ता 🐕, चाय 🍵), op de Unicode-naam in het
  Hindi en met de hand. `beelden-maken.ts` kan één taal opnieuw maken
  (`… hi`) en per taal alleen op de naam koppelen (`"trefwoorden": false`).
- **Taaltraining: Hindi fase 1 en *Zoek een woord***: tien lessen erbij
  (11–20: prijzen, een gewone dag, nu bezig, plannen, van wie, kleren, kunnen,
  bij de dokter, gisteren, wat heb je gegeten) met negen nieuwe
  grammatica-onderwerpen, van de tegenwoordige tijd tot **ने**. Op
  `/nl/hindi/woorden` zoek je een Hindi-woord in het Devanagari of in Latijnse
  letters (*kiya* vindt करना) en zie je geslacht en vormen of de tijden voor
  een man en een vrouw (`woorden-maken-hi.ts`, `HindiWoordenlijst`). De
  romanisering onder een lestitel laat de Nederlandse uitleg tussen haakjes
  weg. `seed` kent `--slug=` om één pagina of menu opnieuw te zetten.
- **Taaltraining: Hindi voor Nederlandstaligen** (`/nl/hindi`, ingang
  `/hindi`, straks bhasha.imprint-engine.nl): een eerste fase van tien lessen
  en elf grammatica-onderwerpen, te beginnen met het schrift. Onder elke
  Hindi-tekst staat hoe je hem uitspreekt; de site maakt die romanisering
  zelf uit het Devanagari, een les vult alleen de uitzonderingen aan
  (`uitspraak`). Een getypt antwoord mag ook in gewone Latijnse letters
  (*mujhe chai chahiye*). Nieuw in `@imprint/plugin-taal`: `schrift.ts`, de
  grammaticagroep `schrift` en een Hindi-stem voor de opnamen.
- **Afdrukken en PDF**: elke site drukt alleen de inhoud af. Menu, voettekst,
  reacties en knoppen vallen weg, het thema wordt zwart op wit en externe links
  krijgen hun adres erachter (`runtime-admin/src/print.css`, markering
  `data-print="hide"`). Een wikipagina heeft de knop "Deze pagina afdrukken /
  PDF", en `/<wiki>/print` zet de hele wiki met inhoudsopgave in één document;
  "Opslaan als PDF" in de browser maakt het bestand.
- **Common Ground: oude groepsadressen sturen door**: na het herstel van een
  backup in Pleio kregen zes groepen (en de ALV-wiki) een nieuw adres; de
  oude adressen, ook van subpagina's en wikipagina's, sturen permanent door.
- **Reacties en kanttekeningen tonen Markdown**: `**vet**` wordt vet, ook
  lijstjes, citaten, code en links. Het blijft ledeninvoer, dus geen rauwe HTML,
  geen koppen of plaatjes, `javascript:`-links vallen weg en links krijgen
  `rel="ugc nofollow"`. Een enkele Enter blijft een regelafbreking.
- **Imprint-site: verwijzingen naar de demo**: op de voorpagina ("Probeer het
  zelf", in plaats van de link naar MusicBrain), op /mogelijkheden ("Probeer
  de studio zelf") en op /widgets.
- **Demosite** (`sites/demo`, demo.imprint-engine.nl): een verzonnen
  buurttuin om Imprint zonder account te proberen. Op `/probeer` word je
  wegwerpredacteur in de studio (pagina's, berichten, evenementen en groepen
  wel; menu, thema, instellingen, gebruikers en bestanden niet) of log je in
  als een van twee demo-leden voor groepen, agenda en kanttekeningen. Af en
  toe leeg en opnieuw gevuld, met de hand (`deploy.sh reset demo`); niet in de backup.
  imprint-engine.nl linkt erheen vanuit het menu ("Probeer") en vanuit vijf
  plugins in de catalogus (veld `tryUrl`). Vijf thema's (Buurttuin, Zomer,
  Herfst met schreefletter, Avond, Hoog contrast); de demo-leden hebben een
  bevestigd voorbeeldadres, anders weigeren kanttekeningen en aanmelden.
- **Imprint-site: pagina Over** (`/over`, in het menu): Imprint als product van
  Paratmos, wie erachter zit, wat een opdrachtgever zeker heeft (open source,
  zelf te hosten, inhoud met historie mee te nemen) en het merk. "In de
  praktijk" en "Merkvoorstellen" zijn uit het menu; `/praktijk` stuurt door naar
  de galerij, `/merk` naar het merk op `/over`. De ontwerpprincipes staan nu op
  Mogelijkheden.
- **Imprint-site: voor opdrachtgevers compleet** (nl, en, pl): ook Prikker,
  Taaltraining, Patchpool en Omnium-register staan bij de modules, met een
  link naar `/plugins`. Een test bewaakt dat elke plugin uit de catalogus er
  staat, zoals al voor elke standaardwidget.
- **Agendaas: afspraakpagina** (`/a/afspraakpagina`): anderen plannen een
  afspraak op de vrije plekken van jouw agenda. Je geeft een gepubliceerd
  agenda-adres (alleen bezet/vrij), werktijden en duur op; een bezoeker ziet
  alleen de vrije plekken en vraagt er een aan; jij krijgt het verzoek als
  agenda-uitnodiging per mail (`METHOD:REQUEST`) en accepteert het in je eigen
  agenda. Geen schrijfrechten nodig. Aangevraagde plekken worden vastgehouden;
  het agenda-adres staat versleuteld opgeslagen. Vraagt
  `npm run db:migrate:plugins -- --site=agendaas` (nieuwe tabellen).
  `MailMessage` kent nu `icalEvent`.
- **MusicBrain: studiofilm op de voorpagina**, onder de productkaarten
  ("See it come together"). De voorpagina neemt de video-widget van
  `/cortex` over, met dezelfde soundtrackkeuze; bewerken gebeurt op één plek.
- **MusicBrain: studiofilm op `/cortex`**: de bewegende studioversie van de
  Cortex-montage (assemblage, daarna kabels inprikken, met MusicBrain-muziek)
  staat bovenaan de hardwarepagina, boven de interactieve animatie, in twee
  muziekversies ("Retro pulse" en "CS-80 slow build") met per versie welke
  MusicBrain-modules erin klinken.
- **Video-widget: bestand uit de site en posterbeeld** (widget 1.2.0): de
  URL mag ook een pad in `public/` zijn (`/media/film.mp4`), en een
  optioneel `poster` toont een stilstaand beeld tot iemand afspeelt.
  Het bestand laadt alleen de metadata vooraf. Met `alternatives` krijgt één
  speler meerdere versies (eigen label, bestand, poster en bijschrift) en een
  schakelaar erboven; wisselen houdt de positie en of hij speelt.
- **Imprint-site breder**: de inhoudspagina's gaan tot 1480 px in plaats van
  1120 px, met dezelfde marges als de kop. Op brede schermen heeft de galerij
  drie kolommen, de plugincatalogus vier, en staat in de widgetcatalogus de
  uitleg links van het voorbeeld. Lopende tekst blijft op leesbreedte.
- **Kanttekeningen: ballon schuift mee** (`plugin-annotations`): opende je
  "beantwoorden" in een ballon in de kantlijn, dan bleef de ballon eronder
  staan en lag hij over het formulier. De ballonnen stapelen nu opnieuw zodra
  er één van hoogte verandert.
- **Architectuur als Omnium-model**: use cases met uitwerkingen, ArchiMate-views
  (vier lagen, functionele views, technologie) en het gegevensmodel staan in
  het Omnium-project "Imprint architectuur"; export en plannen in
  `docs/architectuur/`.
- **Widgetcontract: `example`**. `WidgetTypeDef` (content-core) heeft een
  optioneel veld `example`: een geldige config die de widget laat zien zonder
  site-inhoud of netwerk. 24 van de 38 standaardwidgets hebben er een
  (`widgets-standard/src/examples.ts`); de overige 14 staan met de reden in
  `standardWidgetsWithoutExample`. Een test houdt beide lijsten sluitend.
- **Imprint-site: widgetcatalogus** (`/widgets`, in het menu): alle
  standaardwidgets, uitgelezen uit de bibliotheek, elk met uitleg, velden en
  een voorbeeld dat de echte viewer tekent. Geen onderhoud: een nieuwe widget
  staat er na de volgende uitrol. De voetregel van de site heeft een eigen
  class, zodat de bron onder een citaat-widget niet meer donker kleurt.
- **Imprint-site: plugincatalogus** (`/plugins`, in het menu): twaalf
  plugins in drie groepen, elk met wat hij doet, wat er meekomt, de sites
  die hem gebruiken (met een link naar de plek op die site waar hij te zien
  is), een beeld van de plugin in gebruik en een link naar de code. Eigen domeinwidget `plugins`
  van de site; de plugins in de galerij linken naar hun kaart.
- **README bijgewerkt naar de huidige stand**: negen sites, de vier lagen met
  packages en plugins, `npm run verify` en `release`, Postgres en de VPS. De
  Plesk-stappen staan nu als naslag in `docs/deploy-plesk-historie.md`, de
  Content-API in `docs/content-api.md`; de verouderde secties over widgets en
  content-bestanden zijn vervallen (architectuur en handleiding zijn daar de
  bron).
- **agendaas.nl en markwestbroek.nl vindbaar**: de `noindex` is van beide
  sites af; zoekmachines mogen ze opnemen na de eerstvolgende deploy.
- **Imprint-site: galerij "Gemaakt met Imprint"** (`/gemaakt-met`, in het
  menu): acht sites op de motor, elk met schermafbeelding, omschrijving,
  plugins, thema en status. Eigen domeinwidget `showcase` van de site; de
  sites zijn items in de widget en dus in de studio te bewerken.
- **markwestbroek.nl: kaartje voor Agendaas** onder de woonwagen op de voorpagina
  met de kringels van agendaas.nl als achtergrond en de knop in een nieuw
  tabblad (eenmalig script `agendaas-kaart`, werkt op de inhoud in de database).
- **paratmos.nl live op de VPS** (26 november 2026): de DNS van paratmos.nl en
  www wijst naar de VPS, het testadres nieuw.paratmos.nl stuurt door; de mail
  blijft bij Exsilia. De site staat nog op `noindex` tot de teksten zijn
  nagelopen.
- **Widgets: nieuw tabblad als keuze per link**: Hero, Callout, Media + tekst,
  Cards, Logos, People en Pricing hebben nu net als Buttons een vinkje om een
  link in een nieuw tabblad te openen; een schermlezer meldt het. Standaard
  uit, dus bestaande pagina's veranderen niet.
- **Widgets: Callout met achtergrondafbeelding**: optioneel `image`, gedimd
  achter de tekst, rechts uitgelijnd of vullend, met instelbare sterkte.
- **Mail: nette aanmelding bij de mailserver** (fix): een site meldt zich aan
  met het domein van haar afzender in plaats van met `[127.0.0.1]`. Geldt
  voor alle sites die mail versturen.
- **Contactformulier: uitslag in het serverlog**: per inzending één regel
  (`[contact] sent`, `failed`, `no-mail`, `rate-limited` of `honeypot`),
  zonder naam, adres of tekst. Zo is na te gaan of een bericht is verstuurd.
- **Inrichting: paspoort toont de generatie**: bij elk artefact van de
  laatste uitrol staat het generatielabel dat het nu in het register draagt,
  zodat een gewijzigde inhoud onder hetzelfde versienummer zichtbaar is.

## [0.16.0] - 2026-12-01
- **Inrichting: paspoort, melding per stap**: wat een uitrol bij een artefact
  meldde staat als lijst in plaats van als één lange regel; bij meer dan drie
  stappen ingeklapt achter het aantal.
- **Inrichting: inrichtingspaspoort**: één e-dienst op één omgeving, te
  openen vanuit het dienstoverzicht. Gewenst, laatst uitgerold, waargenomen
  en beschikbaar staan uit elkaar; daarbij de vereiste componenten tegenover
  wat er draait, wat de laatste uitrol per artefact deed, en de historie.
- **Agendaas: invullen vanuit het adres van je agenda**: naast een bestand
  kan een deelnemer het gepubliceerde adres van de agenda plakken (Outlook op
  het web en de nieuwe Outlook, Google, webcal://). De server haalt het één
  keer op en geeft alleen de bezette tijden rond de momenten terug, zonder
  onderwerpen; niets wordt bewaard. Alleen https en geen interne adressen.
  Desgewenst onthoudt de browser het adres.
- **Agendaas: exportperiode van Outlook** (fix): Outlook exporteert standaard
  alleen vandaag. Momenten buiten die periode (`X-CLIPSTART`/`X-CLIPEND`)
  krijgen nu geen "ja" meer maar blijven open met "buiten de periode van je
  export"; vallen ze er allemaal buiten, dan zegt de pagina dat. De uitleg
  noemt het *Datumbereik*.
- **Agendaas: "nee" gekozen is rood** (baksteenrood, token `--color-no` in
  de site; doorstrepen vervalt). Het × en het woord blijven, dus kleur is
  nooit het enige kenmerk. Sites zonder dat token houden de voorgrondkleur.
- **Inrichting: dienstoverzicht** (widget *Omnium: dienstoverzicht*): de
  e-diensten tegenover de omgevingen uit het register, met per cel de laatst
  uitgerolde versie, de uitslag en de datum. Eerste stap van de
  inrichtingsatlas; alleen lezen.
- **Agendaas: vul in vanuit mijn agenda**: een deelnemer kiest een export
  van de eigen agenda (`.ics`) en krijgt per moment ja/misschien/nee klaar
  gezet, met eronder wat de agenda zei. De browser leest het bestand; het
  wordt niet verstuurd of bewaard. Terugkerende afspraken, verplaatste en
  geschrapte keren, tijdzones (ook de Windows-namen van Outlook) en
  vrij/bezet-exports worden gelezen (`ical.js`).
- **Deploy ruimt zelf op** (VPS): `deploy.sh` brengt na elke deploy de
  Docker-bouwcache terug tot `BUILD_CACHE_MAX` (standaard 3 GB) en meldt de
  vrije schijfruimte, zodat de schijf niet meer ongemerkt volloopt.
- **Agendaas: eerlijker "Beste"** (fix): momenten worden gerangschikt op
  meeste ja, dan meeste misschien, dan minste nee (een zeker ja weegt zwaarder
  dan twee keer misschien). Gelijke momenten krijgen allemaal het label
  *Beste* en hetzelfde plaatsnummer, met "de keuze is aan jou"; eerder won bij
  gelijke stand stilletjes het eerst ingevoerde moment.
- **Agendaas live** (docs): agendaas.nl draait op de VPS (nog `noindex`), met
  mail via Scaleway Transactional Email; de runbook in `docs/deploy-vps.md`
  beschrijft de uitrol zoals hij ging, met de valkuilen en de
  Spamhaus-vermelding van de VPS-range.
- **Inrichting: juiste menu-item onderstreept en uitleg bijgewerkt** (fix):
  in de wizard is "Omgeving inrichten" actief in plaats van "Inrichting" (het
  meest specifieke pad wint; de wizardlink doet nu mee in die keuze), en de uitleg noemt nu ook componenten opnemen en
  afvoeren in stap 3.
- **Agendaas: het woord "prikking" heet nu "agendaas"** (meervoud "agendazen"),
  in de prikker (`words.ts`) en de teksten van agendaas.nl.
- **Agendaas: adressen onder `/a`** in plaats van `/prik` (`/a`, `/a/meedoen`, `/a/beheer`,
  `/a/privacy`; `sites/agendaas/src/lib/paths.ts`), vóór de livegang.
- **Prikker: dichter bij het ontwerp** - antwoordknoppen per moment recht onder elkaar (mobiel over de volle breedte), tabelkoppen zonder jaar en zonder afbreken, kop met iconen (waar, duur, deelnemers), privacytekst en beheerlink-uitleg in een notice-blok, kopieerknop met icoon.
- **Inrichting: component weer uit het register halen** (stap 3): onder de
  kaarten staan de componenten waar nog niets naar verwijst en die alleen
  naam, laag en herkenning hebben, met *Uit het register halen…* (eerst een
  vraag, dan één registratie, vers gecontroleerd). De bevestiging blijft
  staan, ook na het afvoeren van de laatste kandidaat.
- **Inrichting: doel verleggen op de dag van aanmaken** is herstel: het oude
  doel wordt afgevoerd en er komt een nieuw, zodat er geen voorkomen meer
  ontstaat met een einde vóór het begin.
- **Inrichting: componentversies weer gelezen** (fix): het register serveert
  ze op `/full/componentversies`; de site vroeg `/full/component_versies` en
  kreeg een 404, waardoor "wat draait waar" leeg bleef.
- **Inrichting: vastgelegde lijnen weer zichtbaar en goed te wissen** (fix,
  stap 5): het register zet de sleutel van een relatie (`component_id`,
  `koppeling_id`) op de relatie zelf, niet in de versie. De site las alleen
  de versie, zag een opgeslagen lijn daardoor zonder doel en e-dienstversie
  en toonde hem niet; wissen zou de relatie op de e-dienstversie hebben
  laten hangen. Gevonden bij de eerste echte schrijfproef.
- **Nieuwe site `sites/agendaas`** (agendaas.nl, poort 3950): alleen de
  prikker aan, pagina's en menu uit de store, Postgres of `content/`. Huisstijl
  uit het ontwerp van AGENDAAS-DESIGN: bosgroen op warm papier met een gele
  "open plek", licht en donker, logo met de spiraal die een stip wordt.
  Invoervelden en omlijnde knoppen van de prikker hebben nu een rand die
  3:1 haalt (`border-muted`, WCAG 1.4.11).
- **Prikker volgens het ontwerp van Agendaas**: maakformulier in genummerde
  stappen met een voorbeeldkaart, tijden als chips, de verzendknop nooit
  uitgeschakeld (wat ontbreekt staat erbij na verzenden); deelnemen eerst, dan
  de tabel met de beste kolom; antwoorden als segmentknoppen en cirkeltekens;
  ranglijst met balkjes. Het woord "prikking" staat in alle vormen op één plek
  (`plugin-prikker/src/words.ts`, export `W`).
- **Plugin-opslag: plugins met eigen tabellen** (design/plugin-opslag.md).
  Een plugin kan naast zijn contenttypen een eigen drizzle-schema met eigen
  migraties meebrengen (`storage` in het plugincontract), voor gegevens die
  geen content zijn en echt weg moeten kunnen. `npm run db:migrate:plugins --
  --site=<naam>` draait ze; `deploy.sh` doet dat in de migratiestap. De plugin
  bereikt zijn tabellen via `imprint.pluginDatabase(naam)`.
- **Nieuwe plugin `plugin-prikker`** (fase 1 van Agendaas,
  design/prikker-en-agenda-delen.md): samen een moment prikken onder `/prik`.
  Aanmaken met bevestigd mailadres of account, deelnemen zonder account via
  de link, ja/misschien/nee, de beste momenten bovenaan, kiezen, sluiten en
  hard verwijderen. Tijden in de zone van de kijker, de codes in links achter
  de `#`, bewaartermijn van dertig dagen. Nog op geen enkele site aan.
- **Licentie: van MIT naar EUPL-1.2.** De code van Imprint valt vanaf deze
  release onder de European Union Public Licence v. 1.2 (copyleft, ook bij
  aanbieden als online dienst); `"license": "EUPL-1.2"` in alle
  `package.json`'s. Releases tot en met v0.15.0 blijven MIT. Site-inhoud en
  bestanden van derden vallen er niet onder (README, § Licentie).
- **Inrichting: component in het register opnemen** (stap 3): een
  niet-herkend onderdeel wordt met één registratie een Component met naam,
  laag en herkenningsregel, met hetzelfde schrijfaccount als de lijnen. Een
  weigering van het register (schrijffilter, bestaande naam) staat leesbaar
  bij de kaart, ook bij de lijnen. Een formulier dat je invult blijft staan
  als de pagina ververst.
- **Inrichting: niet-herkende onderdelen opnemen** (stap 3, alleen in de
  browser): naam, weergavenaam, laag en herkenningsregel, met het voorstel
  van de plugin als begin en dezelfde controles die het register nodig
  heeft. Stap 5 toont geen lege doelrij meer voor een component zonder naam.
- **Inrichting: lijnen leggen in de omgevingswizard.** Een redacteur trekt een
  lijn van een entiteit naar een doel, verlegt of wist een vastgelegde lijn;
  elke handeling is één registratie in het register (Koppeling op de
  e-dienstversie), alleen met het schrijfaccount (Secret `omnium-koppelaar`).
  Vastgelegde koppelingen staan naast de afgeleide.
- **Inrichting: stap 1 Installatie** (alleen bekijken): wat de plugin vond en
  koos per onderdeel (register, inrichtingstool, database), met de fase.
  Lijnen trekken kan ook vanaf gegevenselementen en velden.
- **Inrichting: stap 6 Transformaties** (alleen bekijken): versies, code en
  geldigheid per component naast wat er in de omgeving draait. Stap 3 zegt of
  de plugin herkende volgens het register.
- **Inrichting: afgevoerde records weg.** De site laat records met een afvoer
  weg, ook als het register de hele geschiedenis teruggeeft.
- **Images zonder lokale bouwresten**: `.dockerignore` sluit nu ook `out/`,
  `.cache/`, testresultaten, e2e-builds en -sessies en `.claude/` uit, zodat de
  openbare tools-image alleen de repo bevat.
- **Inrichting: lijnen in het gesplitste scherm.** Smallere kolommen met
  lijnen van het model naar de koppelingen; ingeklapte takken dragen de lijn,
  aanwijzen licht de andere kant op (alleen bekijken).
- **Inrichting: omgevingswizard op de live scan.** De wizard leest de scan
  van de plugin (Secret `inrichting-scan`); antwoordt die niet, dan de
  opgenomen scan als terugval, met de fout erbij en het label "Voorbeeld".
- **Inrichting: omgevingswizard** (alleen bekijken). Kies namespaces en
  scan; zie de componenten per laag met versie, adres en bereikbaarheid, kies
  de doelen, de modelversie, en zie in een gesplitst scherm het model naast de
  doelen met de koppelingen die er al zijn. Tot de scan van de plugin is
  aangesloten, een opgenomen scan of een voorbeeld uit het register.
- **Producticonen**: een product heeft een optioneel veld `icon` (SVG uit de
  bibliotheek, een pad of een URL). MusicBrain toont het boven de drie
  productkaarten op de home, boven de kop van de productpagina en in de
  products-widget; de lijniconen van Cortex (patchpaneel), Reflex (drie
  pedalen) en Relay (versterker op speakerkast) komen van het nieuwe
  visitekaartje en staan in `public/icons/products/`. Met `iconLight` een
  tweede tekening voor een lichte ondergrond; welke er staat, beslist de
  achtergrondkleur van het thema (op MusicBrain krijgt alleen *light* de
  lichte variant).
- **paratmos.nl: de drie-eenheid in de indeling van de rolbanner.** Processen
  boven, gegevens linksonder, regels rechtsonder, als gelijkzijdige driehoek;
  in de ring bovenaan diensten tussen doelen en visie, onderaan de externe
  opgave en de externe regels (lange namen op twee regels). Daartussen nu ook
  de klanten en ketenpartners; de koppen noemen processen eerst.
- **paratmos.nl: Omnium en Imprint op de contactpagina.** De pagina waar de
  QR-code van het visitekaartje heen leidt, noemt naast LinkedIn nu ook de
  eigen software (NL en EN).
- **Taaltraining: admin opent de basistaal.** De bewerk- en historieschermen
  krijgen geen vaste terugval op Engels meer (`lang ?? "en"`), net als de
  andere sites; ze kiezen zelf de basistaal van de site. Nu nog zonder
  zichtbaar verschil, nodig zodra de taalsite een `defaultLocale` krijgt.
- **paratmos.nl: de studio toont de kop en voet in de taal van de pagina.**
  Een Engelse pagina krijgt in de studio het Engelse menu (met #33).
- **Studio: het kader van de site krijgt de taal van de pagina mee**
  (`StudioSlot.chrome` met `locale`). Een site met meer talen kan zo bij een
  Engelse pagina het Engelse menu tonen; gevonden bij de test van de
  vertaalfuncties op paratmos.
- **Snellere CI en `npm run verify`.** CI controleert alleen wat er veranderd
  is, en elke geraakte site in een eigen job naast de andere (typecheck,
  lint, tests, build, met de Next-cache van de vorige run). De engine-packages
  zijn één job. De browsertests draaien alleen bij een wijziging in de engine
  of MusicBrain, met Chromium uit de cache. Een nieuwe push op een PR stopt de
  vorige run. Lokaal maakt `npm run verify` dezelfde keuze
  (`-- --site=<naam>`, `-- --all`, `-- --list`).
- **paratmos.nl: de admin opent een pagina in het Nederlands.** Bewerken en
  historie zonder `?lang` gingen naar de Engelse versie (of begonnen een
  nieuwe vertaling); nu de basistaal, zoals op de Imprint-site.
- **Meer talen naast elkaar: de admin** (tweede deel van stap D van
  design/meertaligheid.md). Op een site met meer dan één taal staan boven het
  formulier en in de studio tabbladen per taal, en in de lijst een kolom
  *Translations*. `+ en` begint een vertaling als kopie van de versie in de
  basistaal, als concept; er wordt niets opgeslagen tot je opslaat. Een
  vertaling die ouder is dan de laatste wijziging van de bron staat als
  *outdated* in de lijst en krijgt een melding met een link naar de
  geschiedenis. Voor sites met één taal verandert er niets. Erbij, uit de
  aansluiting van paratmos: `LanguageSwitchClient`
  (`@imprint/runtime-admin/language-switch`) voor een taalkeuze in een layout,
  met `pageSlugsByLocale` en `translationsFromSlugs` in `content-core`.
- **paratmos.nl in het Engels** (eerste site op stap D van
  design/meertaligheid.md). Nederlands blijft de basistaal zonder prefix, het
  Engels staat onder `/en` met dezelfde slugs: `/en/diensten`. Elke pagina
  behalve de begrippen heeft een Engelse versie (`content/pages/*.en.json`),
  er is een Engels menu (`menus/main.en.json`) en een Engelse tagline en
  motto (`translations` in `site.json`). In de kop staat de taalkeuze NL · EN,
  die naar dezelfde pagina in de andere taal gaat of, waar die er niet is,
  naar de startpagina. Elke pagina heeft `hreflang`-links. Blog, kennisbank en
  begrippen blijven Nederlands; hun `/en`-adressen sturen door. Het
  contactformulier kent ook Engels. Het oude WordPress-adres van de Engelse
  pagina stuurt door naar `/en/modelgedreven-werken`.
- **Meer talen naast elkaar: de site-kant** (W5/S9, eerste deel van stap D van
  design/meertaligheid.md; eerste gebruiker wordt paratmos). Een site met
  `locales: ["nl", "en"]` toont een vertaling (zelfde slug, andere `lang`)
  onder `/en/…`; de basistaal houdt haar adressen. Nieuw in `content-core`:
  `exactLang` in de leesopties (een pagina zonder vertaling bestaat aan die
  kant niet), `splitLocalePath`, `localeHref`, `localeReadOptions`,
  `pageTranslations`, `languageLinks`, `hreflangAlternates` (absoluut, met
  `x-default`) en `localizedSite`. Een menu bestaat per taal
  (`menus/main.en.json`, `getMenu(naam, { lang })`), de siteconfig krijgt
  `translations` voor naam, tagline en motto, en `@imprint/runtime-admin`
  heeft een `LanguageSwitch`. Widgets die naar pagina's linken zetten
  `WidgetContext.pathPrefix` ervoor. Op een site met meer talen vervalt de
  terugval op `en`. Zonder taal in de aanroep kiest de store de taal die een
  item al heeft, en het generieke formulier verhuist een item als je de taal
  wijzigt. De admin (taaltabs, "Vertaling maken") volgt.
- **Nieuwe site: paratmos.nl** (`sites/paratmos`, poort 3900): de zakelijke
  site van Paratmos, als opvolger van de WordPress-site. Pagina's en menu uit
  de store; blog (`/blog`), kennisbank (wiki, `/kennisbank/…`) en
  begrippenlijst (`/terms/…`, overzicht op `/begrippen`) als plugins; zoeken
  op `/search`. In de huisstijl van Paratmos (merkrichtlijnen juni 2026: inkt
  en blauw, Montserrat, het beeldmerk "Doorbraak"). Eigen widgets: `doorbraak`
  (de opening van de voorpagina: het beeld uit het logo, groot), `drie-eenheid`
  (gegevens, processen en regels als driehoek, met eromheen wat die basis
  omgeeft), `afleiding` (één model als klasse, met een lijn naar wat eruit
  volgt) en het contactformulier. Conceptteksten in
  `content/`; de plugin-inhoud gaat met `npm run put:content
  --workspace=paratmos` de database in. Nog niet live en op `noindex`.
- **Basistaal Nederlands op omnium en inrichting** (stap A van
  design/meertaligheid.md, na de Imprint-site): `defaultLocale: "nl"` in de
  config, `<html lang>` uit de config, en de scripts van de Omnium-site
  (`import-deck`, `sync-widget`) lezen en schrijven pagina's in die taal.
  **Bij de uitrol per site eenmalig `relabel-lang` draaien**
  (docs/deploy-vps.md); tot dan vallen de pagina's terug op `en`.
- **Taaltraining: plaatjes bij de woorden.** In *Zoek een woord* (Nederlands en
  Pools) staat bij een concreet woord een plaatje, ook klein in de suggesties;
  twee betekenissen, twee plaatjes (*bank* 🏦 🛋, *zamek* 🏰 🔒). Fluent Emoji
  (Microsoft, MIT), gekoppeld via de Nederlandse en Poolse emojinamen van
  Unicode en met de hand nagelopen.
- **Nederlandse woordenlijst: basiswoorden terug.** *Hond*, *fiets*, *regen*,
  *melk*, *paard*, *neus* en zo'n dertig andere ontbraken: hun vorm is ook een
  werkwoordsvorm (*ik fiets*) of Wiktionary geeft ze een grove bijbetekenis.
  Ze staan nu in de `houd`-lijst, en een woord uit die lijst komt er altijd in.
- **Vaste teksten in de taal van de site** (W5/S9, eerste deel van stap B van
  design/meertaligheid.md). Een catalogus per package in plaats van tekst in
  de code: de standaardwidgets en de zoekpagina van de engine in Nederlands,
  Engels en Pools, de kop en voet van de Imprint-site in Nederlands en Engels.
  Nieuw in `content-core`: `Catalog`, `messagesFor` en `formatDate`. Een site
  zet de taal van haar vaste teksten met `uiLocale` in `imprint.config.ts`
  (standaard de basistaal) en geeft hem door als `WidgetContext.locale`.
  Zichtbaar gevolg: op commonground, inrichting, omnium, markwestbroek en de
  Imprint-site zijn de teksten van de standaardwidgets nu Nederlands
  ("No photos yet." wordt "Nog geen foto's."); MusicBrain en de taaltraining
  blijven zoals ze waren. De plugins volgen later.
- **Taaltraining: een Pools woord opzoeken** (`/nl/polski/woorden`). Typ een
  Pools zelfstandig naamwoord of werkwoord in welke vorm ook, met of zonder
  Poolse tekens: geslacht en de zeven naamvallen, of aspect met partner, de
  vormen en de verleden tijd voor een man en een vrouw, met een korte Engelse
  betekenis. Zo'n 2500 zelfstandige naamwoorden en 700 werkwoorden uit
  Wiktionary, waaronder alle uit de lessen.
- **Basistaal per site** (W5/S9, stap A van design/meertaligheid.md). Een site
  zet `locales` en `defaultLocale` in haar `imprint.config.ts`; pagina's,
  producten, componenten en board-specs worden zonder taal in die basistaal
  gelezen en geschreven, met terugval op `en` voor bestaande rijen. `Locale`
  is een taalcode van twee letters in plaats van de vaste lijst `en`/`nl`. In
  de admin is het veld *lang* een keuzelijst van de talen van de site, een
  nieuwe pagina krijgt de basistaal, en de studio waarschuwt bij een pagina in
  een taal die de site niet heeft; een andere taal kiezen en opslaan verhuist
  de pagina. Nieuw: `npm run db:relabel-lang -- --to=nl` (op de VPS
  `./deploy.sh relabel-lang <site> --to=nl`) zet de `en`-etiketten van een
  bestaande site om, via de store; de seed kent `--lang=`. Aangezet op de
  Imprint-site (`nl`, ook `<html lang>`); elke andere site blijft op `en` tot
  ze een basistaal krijgt. **Bij de uitrol van de Imprint-site eerst
  `relabel-lang` draaien** (docs/deploy-vps.md).
- **Seed: `--new`.** `npm run db:seed -- --only=page,menu --new` voegt alleen
  de pagina's en menu's toe die nog niet bestaan, zodat een pagina die in de
  admin is bewerkt niet door het bestand wordt overschreven.
- **Taaltraining: Pools voor Nederlandstaligen.** Een tweede lespakket op
  dezelfde site (`/nl/polski`, ingang `/nl`; jezyk.imprint-engine.nl als extra
  hostnaam): 45 nieuwe lessen in zes fasen met Tom en Sanne in Kraków, en een
  eigen grammatica van 31 onderwerpen met een groep *Naamvallen* en vier
  verschillen met het Nederlands (uitspraak en spelling, geen lidwoorden, *pan*
  en *pani*, het onderwerp weglaten). Eigen startpagina, menu en naam in de
  kop (*Powoli, ale do przodu*). Een getypt antwoord zonder Poolse tekens
  telt goed (*l* voor *ł*).
- **Taaltraining: Nederlands leren vanuit het Engels.** De 45 lessen en de
  grammatica hebben nu ook Engels: vertaling van de dialoog, *situatie*,
  *Did you see that?* en de oefenvragen (`vertaald` per oefening; de
  Nederlandse zinnen en opnamen blijven dezelfde). Een eigen ingang `/en` met
  startpagina (`home-en`), menu (`main-en`), *The method*, account- en
  contactpagina's in het Engels. De grammatica legt uit *unlike in English*
  en heeft twee eigen verschillen: geen *do* en geen *-ing*, en het werkwoord
  op plaats twee. De header kiest het menu van de ingang waar je bent.
- **Taaltraining: de grammatica compleet (deel 2).** 19 onderwerpen erbij, 21
  in totaal: verleden en voltooide tijd, modale en scheidbare werkwoorden,
  meervoud, verkleinwoord, bijvoeglijk naamwoord, vergelijken, persoonlijke en
  bezittelijke voornaamwoorden, woordvolgorde, vraagzinnen, niet en geen, de
  bijzin, *er*, voorzetsels; en de verschillen met het Pools: geen naamvallen,
  *u* en *je*, *het* als onderwerp. 43 van de 45 lessen linken naar hun
  onderwerpen. Les 28 en 29: *thuisgebleven* aaneen.
- **markwestbroek.nl: de naam op de bronmodule in Big Shoulders**, de letter van
  de kop (MARK groot, WESTBROEK eronder), zonder de logostreepjes; Urbanist is
  eruit.
- **Taaltraining: een woord opzoeken.** `/pl/nederlands/woorden` (*Słowa* in
  het menu): typ een Nederlands woord en zie *de* of *het*, meervoud en
  verkleinwoord, of bij een werkwoord alle vormen met *hebben*/*zijn*; zoekt
  ook op vormen (*liep* → lopen). 2000 zelfstandige naamwoorden en 450
  werkwoorden, tot ongeveer B1, uit Wiktionary en een frequentielijst
  (CC BY-SA 4.0), gemaakt met `sites/taal/scripts/woorden-maken.ts`.
- **Taaltraining: grammatica als naslagwerk.** Nieuw contenttype `grammatica`
  in plugin-taal: per onderwerp een tabel, de regel en de uitzonderingen, per
  taal van de lezer, met een alinea "Inaczej niż po polsku" en de lessen waarin
  het voorkomt. Soort `verschil` voor verschillen tussen de talen als geheel.
  Pagina's onder `/<ui>/<pakket>/grammatica`; een les linkt ernaar onder
  "Zauważyłeś?" (`grammatica: [id]`). Vetgedrukt Nederlands is aanklikbaar om
  te horen. Eerste onderwerpen: de tegenwoordige tijd en de lidwoorden.
  `Markdown` (runtime-admin) neemt nu `components` aan.
- **Import van lessen maakt geen lege versies meer.** De vergelijking hing af
  van de sleutelvolgorde die Postgres teruggeeft, zodat elke import elke les
  vanaf fase 1 een nieuwe versie gaf.
- **Menu taalsite:** alleen het diepste menu-item waarin je bent is actief.
- **markwestbroek.nl: modules naar andere sites openen in een nieuw tabblad**
  (`target="_blank"`, met een melding voor schermlezers); de module Muziek
  linkt naar SoundCloud. Nieuw script `put:pages`: zet alleen de genoemde
  pagina's uit de repo als nieuwe versie in de database (geen volledige seed).
- **CI: snelle controle van de deploybestanden, zware stappen alleen bij code.**
  Een nieuwe job `deploy-config` valideert `deploy/vps/compose.yml`
  (`docker compose config`) en parst de shellscripts; die draait altijd en duurt
  seconden. Bouwen en browsertests (~6 minuten) slaan over als alleen docs,
  `*.md` of `deploy/` veranderen.
- **Nieuwe site: markwestbroek.nl** (`sites/markwestbroek`, poort 3800): Marks
  persoonlijke site. De voorpagina is een eigen widget `patchbay`: een rack met
  een bronmodule en per activiteit een module, verbonden met bewegende
  patchkabels die uit de gemeten jackposities worden getekend. De woonwagen is
  een sectie (`/woonwagen`); `woonwagen.markwestbroek.nl` stuurt daarheen door.
  Live op de VPS sinds 15 november 2026 (compose-service, Dockerfile-regel,
  Caddy-blokken).
  Eigen widget `contact`: een contactformulier dat via `sendContactMessage`
  naar `CONTACT_TO` mailt, zodat er geen adres op de site hoeft te staan.
  De woonwagenpagina (oproep voor een timmerman: staat, maten, foto's en
  3D-schetsen uit `tools/woonwagen-schetsen.py`, Blender) staat er ook in het
  Pools (`/woonwagen/pl`); het contactformulier kent `taal: nl|pl` en een
  vertaalde pagina krijgt `lang` op haar inhoud.
- **Taaltraining: de titel van de voorpagina in een serif** (Fraunces), het
  accent cursief. De hero-widget heeft daarvoor de class `hero-title` als
  haakje voor sites; zonder eigen CSS verandert er niets.
- **Taaltraining: een voorpagina.** `/` toont de pagina `home` uit de store
  (bewerkbaar in de studio) in plaats van door te sturen naar de lessen. Nieuwe
  widget `verder` van plugin-taal: hoeveel lessen gedaan zijn en een knop naar
  de volgende ("Zacznij od lekcji 1" voor wie nog niets deed).
- **Contactformulier (motor + taalsite).** `sendContactMessage` mailt een
  bericht naar de beheerder (honeypot, limiet per IP, geen opslag); de taalsite
  heeft `/pl/kontakt` en `/nl/kontakt`, met het ontvangstadres alleen in de
  omgeving (`CONTACT_TO`). De privacytekst noemt nu de beheerder en het
  formulier. Kontakt en Prywatność staan in de voet.
- **Les 22 zonder vlees.** Een broodje kaas en tomatensoep; de schrijfwijzer
  zegt nu: geen vlees en geen vis in de lessen.
- **Taaltraining: een account voor leerlingen (optioneel).** Registreren met
  e-mailbevestiging, inloggen, wachtwoord vergeten en een accountpagina onder
  `/pl/account` en `/nl/account`, met de mails en meldingen in de taal van de
  site. Een leerling kan zijn account zelf verwijderen; alles wat over hem
  bewaard is, gaat mee weg. Uitloggen wist ook wat de browser had bewaard. Er
  is een privacypagina in beide talen. Zonder account werkt alles zoals eerst.
- **Ledenlogica voor sites in een andere taal (motor).** De acties in
  `members.ts` geven naast de Nederlandse zin een `code` terug, en nemen een
  eigen pad (`accountPath`) en eigen mailteksten aan. Nieuw:
  `deleteOwnAccount`. De wachtwoordvelden nemen hun teksten als prop.
  Bestaande sites merken hier niets van.
- **Per lid iets kleins bewaren (kern).** Nieuwe tabel `member_values` en
  `UserStore.memberValues` / `setMemberValue`: een plugin houdt per lid een
  voorkeur of een stand bij (JSON, klein). Gaat mee weg als het lid wordt
  verwijderd. Migratie 0007 voor MariaDB en Postgres.
- **Taaltraining: voortgang en de on/ona-keuze in het account.** Wie ingelogd
  is, krijgt zijn beste resultaat per les en zijn keuze op elk toestel; wat al
  in de browser stond, gaat mee naar het account. Zonder account verandert er
  niets. Het overzicht toont nu het beste resultaat (was: het laatste).
  Registreren en inloggen voor leerlingen volgen nog.
- **Taaltraining: mannelijke of vrouwelijke vormen naar keuze.** Poolse zinnen
  die over de leerling zelf gaan ("Pracowałem" / "Pracowałam") staan in de les
  als `Pracował{em|am}`. De leerling kiest op de site *on* of *ona* (bewaard in
  de browser, geen account nodig); zonder keuze staat er "Pracowałem/am".
  `check:lessen` bewaakt de schrijfwijze en dat er geen vormen in het
  Nederlands staan.
- **Taaltraining: het hele lesplan, 45 lessen in zes fasen.** Na fase 0
  (houtje-touwtje) nu ook de kernwerkwoorden, waar en waarheen, doen,
  beschrijven, en nuance en beleefdheid.
  - Een les kan nu een *situatie* hebben (één zin vooraf) en een kader
    *Zag je dat?* met het ene patroon van die les. Beide staan in de taal van
    de site.
  - Het overzicht nummert de lessen door over de fasen.
  - `npm run check:lessen --workspace=taal` controleert de lesbestanden tegen
    de schrijfwijzer (`sites/taal/SCHRIJFWIJZER.md`).
- **Taaltraining: een nieuwe site en `plugin-taal`** (`sites/taal`, live op
  taal.imprint-engine.nl sinds 12-11).
  - Een Poolse site met het lespakket Nederlands. Het adres is
    `/<taal van de site>/<pakket>/<les>`, bijvoorbeeld
    `/pl/nederlands/dit-en-dat`.
  - Nieuw contenttype *Lessen*: dialoog, brokken, oefeningen en een
    ombouw-opdracht. De vijf lessen van fase 0 komen met een importscript uit
    `sites/taal/lessen`.
  - Twee widgets: *Lesson dialogue* (de dialoog als tabel, met per zin een
    knop voor normaal en langzaam afspelen) en *Lesson exercises* (luister,
    kies, typ, orden, zeg).
  - *Zeg* luistert mee in Chrome, Edge en Safari. Waar dat niet kan, beoordeelt
    de leerling zichzelf.
  - Audio: onder *Taal → Audio* maakt de redactie per les de ontbrekende
    opnamen via Azure tekst-naar-spraak. Een zin die al een opname heeft, ook
    in een andere les, wordt niet opnieuw aangevraagd. Zonder opname leest de
    browser de zin voor.
  - De score per les blijft in de browser van de leerling.
- **Inrichting: het werkplaatsformulier opslaan in de Studio** (Fase B, laag 2).
  - Een redacteur slaat de wijzigingen op in een eigen versie (branch) van de
    dienstversie in het Studio-project. Die versie ontstaat bij de eerste keer
    opslaan.
  - Elke wijziging wordt één bewerking, op naam van de redacteur.
  - Bewerken gaat daarna verder vanuit die eigen versie.
  - Bestaat er voor die dienst al een open eigen versie (bijvoorbeeld in de
    Studio gemaakt), dan wordt daarin opgeslagen.
  - Een toegevoegde vraag moet een veld van de aanvraag zelf zijn; anders
    weigert het opslaan, voordat er iets is geschreven.
  - Het formulier wordt gelezen zoals Omnium het zelf samenstelt, zodra
    Omnium dat kan; tot dan stelt de werkplaats het zelf samen.
  - Het model zelf verandert niet: samenvoegen gebeurt in de Studio.
  - Werkt pas als het schrijfaccount `omnium-schrijver` er is; tot dan blijft
    het proefbewerken.
- **Inrichting: proefbewerken van het formulier in de werkplaats** (Fase B,
  laag 1). In stap 3 kun je vragen toevoegen uit het model, weglaten,
  verplaatsen, verplicht maken, een voorwaarde zetten en labels en stappen
  hernoemen. Het voorbeeld werkt meteen mee en de wijzigingen staan in een
  lijst met ongedaan maken. Er wordt nog niets opgeslagen. Een veld dat het
  model verplicht stelt, kun je niet weglaten.
- **Inrichting: uitrollen met de nieuwste bovenaan**, in de werkplaats en op
  de versiepagina.
- **Inrichting: de werkplaats per dienst (Fase A, alleen-lezen).** Onder elke
  e-dienstversie staan zeven stappen met een afgeleide stappenbalk en drie
  panelen: het model van de dienst, de stap en het effect. Het effect toont het
  formulier zoals de inwoner het ziet, de schermen van de behandelaar en wat
  een keuze raakt. Formulieren lopen via een neutrale beschrijving (formio of
  het nieuwe `formulier-neutraal`), niet vastgepind op Open Formulieren. De
  uitsnede toont ook wat de dienst uit het model weglaat (doorgestreept).
  Na Marks eerste ronde: een melding dat het nog alleen bekijken is, de
  weggelaten modelvelden ook in het midden ("Niet in het formulier"), en
  vragen met een voorwaarde staan in het voorbeeld grijs met wanneer ze
  verschijnen. Stap 6 groepeert per generatie (het nieuwe generatielabel in
  het register) en toont welke artefacten sinds de vorige inhoud veranderd zijn.
- **Inrichting: veldmarkering ook na het hernoemen van een entiteit.** Een
  modellink gaat via het Studio-id (`bronElementId`), dat bij een andere
  naam gelijk blijft. Het veld komt uit het laatste deel van `bronGE`, ook
  bij een pad over een relatie.
- **Inrichting: zoomen in het tekeningvenster, en het venster verplaatsen of
  van maat veranderen.** Zoom met het muiswiel of met − en +, en sleep de
  tekening om te schuiven. *Element* en *hele tekening* gaan terug naar een
  vaste stand. Het venster versleep je aan de kop; met de hoek rechtsonder
  maak je het groter of kleiner.
- **Inrichting: beëindigde artefacten verdwijnen.** Een artefact met een
  `einde` (zoals de oude Overzicht-tekeningen) staat na die dag niet meer in
  de lijsten, en het tekeningvenster kiest er niet meer uit. De historie
  blijft: met een eerdere peildatum is het er nog.
- **Inrichting: de tekening als venster boven het formulier.**
  - "Uit het model" opent de tekening in een zwevend venster: ingezoomd,
    met het element en het veld opgelicht. Esc of een klik ernaast sluit
    het.
  - Een klik op een ander veld in de tekening springt naar de vraag die
    eruit komt (de rij licht even geel op), of meldt dat er geen is.
  - Openen in een nieuw tabblad geeft nog steeds de losse pagina.
- **Inrichting: oplichten van het veld.**
  - Een formulierveld opent nu de kleinste tekening waarin zijn
    gegevenselement staat. Een domeindiagram gaat zo voor het grote overzicht.
  - Het veld zelf krijgt een gele balk, en de rest van de tekening wordt
    lichter.
  - Inzoomen nam de breedte van een blok soms uit `stroke-width`; dat is
    hersteld.
  - `sanitizeSvg` laat `data-dc-veld` staan.
- **Productsite: /voor-opdrachtgevers.** Wat Imprint kan, wat maatwerk is en
  wat niet kan, met een sjabloon voor de eisen; geschreven voor opdrachtgevers
  en hun AI-assistent (in een Claude-project te zetten). Eén bron:
  `sites/imprint/public/voor-opdrachtgevers.md`, ook los te downloaden; een
  test bewaakt dat elke standaardwidget erin staat. Ook in het Engels en Pools
  (`.en.md`, `.pl.md`), met een hoofdstuk over taal.
- **Inrichting: beslistabel.** De pagina van een DMN toont de beslistabel als
  tabel: per invoer een kolom (met expressie en, bij de bron, het veld waar hij
  vandaan komt), dan de uitkomsten, een rij per regel met toelichting, en de
  hit policy in woorden. Uit de dmn-bron (`data.beslistabel` op het element
  decision) en uit de gegenereerde DMN-XML; widget `omnium-beslistabel`.
- **Inrichting: componentversies.** Wat draait waar: in de lijst van
  componenten (kolom "Draait"), op de pagina van een component (de versies, met
  image en de omgeving met API-root waar ze nu draaien), en in de kopregel van
  elk blok resultaten, bv. "Open Zaak 1.31.0 (cg-test)". Uit
  `component_versies` en de materiële koppeling `omgeving_componentversies`.
- **Inrichting: klaar voor registerschema v3.** De soort en het formaat van een
  artefact komen uit de relaties `artefact_artefactsoorten` en
  `artefact_artefactformaten`, met het oude veld `soort` als terugval;
  `component_artefactsoorten` mag een relatie of een GE zijn. Een bekende
  relatie zonder koppelingen valt terug op de gegevens.
- **Inrichting: resultaten per component**, in de volgorde van de keten: Open
  Formulieren, Open Object, Open Zaak, GZAC. Elk blok heeft een kopregel, en
  binnen een blok staan formulier, objecttype, zaaktype, BPMN en DMN vóór de
  rest. In `omnium-lijst` is dat de optie `groepeer: component`.
- **Inrichting: oplichten in de tekening.**
  - Een formulierveld en een traceregel linken naar hun element in de
    tekening van de bron: het logisch model, of de BPMN of DMN. Daar licht het
    element op en zoomt de tekening erop in, met een link naar de hele
    tekening.
  - Dat gaat via `bronElementId`, of via het gegevenselement uit `bronGE`.
    Op cg-test linkt zo 25 van de 33 traceregels van het GPK-formulier.
  - `sanitizeSvg` laat `data-element-id` nu staan.
- **Inrichting: kolommen en breedte.**
  - Tabellen uit het register hebben versleepbare kolommen; dubbelklik op de
    rand zet een kolom terug.
  - Codes staan in dezelfde grootte als de tekst eromheen.
  - De kop heeft een breedte-knop (normaal 1200px, breed 1600px, volledig),
    die per browser wordt onthouden.
- **Inrichting: formulieren als overzicht** (widget `omnium-formulier`).
  - Een Open Formulieren-export toont per stap de vragen: soort, verplicht,
    keuzes, wanneer een vraag verschijnt, patroon en lengte.
  - Per vraag staat het model-element waar hij vandaan komt (traceregel op
    het JSON-pad) en het pad in het objecttype (`variables_mapping`).
  - Daaronder de vaste waarden en de logica.
  - Alleen lezen en op de server, zonder Form.io-code. Het formulier zoals een
    inwoner het ziet, is de live-link.
- **Inrichting: datums, live formulieren en JSON.**
  - Fix: een begin- of einddatum zonder tijd telt als **Nederlandse
    kalenderdag**, met de einddag erbij. Een opnieuw getekende tekening viel
    eerst die nacht weg ("geen SVG die veilig getoond kan worden").
  - Een formulier linkt naar het **live formulier** in Open Formulieren: de
    host komt uit de laatste uitrol, de slug uit de definitie. Dat staat op de
    artefactpagina en in de kolom Live van Resultaten.
  - JSON-inhoud (formulierdefinitie, e-dienstmodel, Studio-bron) is een
    **inklapbare boom** in plaats van een lap tekst.
- **Inrichting: bronnen en tekeningen, openbare uitleg.**
  - Een versie toont nu **Resultaten** en **Bronnen** apart, met per bron
    links naar de tekeningen.
  - Een tekening (SVG van de render-service) staat geschoond op de pagina,
    en een resultaat linkt naar zijn bron.
  - Nieuwe widget `omnium-tekening`.
  - Op de site is de uitleg openbaar en staat de inrichting achter de login
    onder `/inrichting`; registerwidgets op openbare pagina's tonen zonder
    login niets.
- **Site `inrichting`** (fase 2 van design/omnium-inrichting.md): een besloten
  werkplek op het Omnium-register.
  - Elke pagina vraagt een sessie.
  - Het overzicht toont e-diensten en componenten.
  - Elk register-record heeft een pagina onder `/inrichting/…`, ook in de
    stand van een eerder moment.
  - De site draait op Fundament.
  - `plugin-omnium` volgt nu de materiële tijd: van een uitrol toont hij de
    status die nu geldt, niet ook de beëindigde.
  - Soort en formaat staan er als code, niet als id.
- **Omnium-register, alleen lezen** (nieuwe plugin `@imprint/plugin-omnium`,
  fase 1 van design/omnium-inrichting.md):
  - client op `/full`, met tijdreizen en zichtbare fouten (een 401 is geen
    lege lijst);
  - de inrichtingstypen met stabiele sleutels in de URL, zonder id's, exact
    vergeleken en met een fout als een sleutel niet uniek is;
  - de widgets `omnium-lijst` en `omnium-detail` voor studio-templates
    `_view/omnium-<pad>`;
  - `omniumPage()` voor de route van de site;
  - tests tegen een synthetische fixture in `/full`-vorm.
- **Deploy op Fundament (Kubernetes)**: kustomize-manifesten in `deploy/k8s/`
  (een basis per site plus een overlay voor `inrichting`): Deployment,
  HTTPRoute op de gedeelde gateway, Ceph-bucket voor uploads, database in
  `pg-main`, migratie-Job met het tools-image. Runbook in
  `docs/deploy-fundament.md`. Nog niet toegepast.
- **Presentaties** (nieuwe plugin `@imprint/plugin-presentations`): het
  contenttype `presentation` (slides als vast 1920×1080-canvas met inline
  stijlen; de sprekersnotities apart, nooit in de html) en de widget
  `presentation`: geschaald, vorige/volgende, ← → en spatie, `#<slide>` in de
  URL, volledig scherm. `importDeck` leest het Slides-formaat (deck.json +
  slides/<id>.html): notities eruit, `<x-icon>` wordt Lucide-SVG, `<x-shape>`
  SVG of vorm, `/_blob`-beelden de eigen paden; de html wordt bij import én
  bij weergave gesaneerd (allow-list). Op de Omnium-site: /presentatie met
  "Bitemporeel modelgedreven register" (18 slides), onder Transformeren
  (`npm run presentation:import --workspace=omnium`).
- **Omnium-site: /register klopt weer** ("Hoe het is opgebouwd"): een entiteit
  is alleen een identiteit; hub + _Data horen bij gegevenselementen en
  relaties, de formele tijd zit in de registratie (ONTWERP_DATA_PATTERN.md).
  Nieuw script `content:sync-widget`: één blok uit `content/` naar de database,
  zonder de rest van de pagina (en de bewerkingen van de redactie) te raken.
- **Fix: de mediabibliotheek en de admin-dialogen bovenop** (engine): ze
  gaan via een portal naar `<body>`. De sticky zijbalk van de studio maakte een
  eigen stapellaag, waarin de dialoog opgesloten zat; op de Omnium-site
  (canvas met `isolate`) kwam de pagina eroverheen.
- **Notitie bij een widget** (engine): elke widget kan een `note` hebben,
  alleen voor de redactie. In de studio staat die onder de instellingen
  ("Note for editors"); hij hoort bij de pagina en haar historie maar komt
  nooit op de site (op `WidgetInstanceSchema`, de studio-op `widget-note`).
  Eerste gebruik: hoe de muziek bij de Omnium-animatie gemaakt is; een
  ingekorte versie staat zichtbaar onder "Over de muziek".
- **Omnium-site: animatie "dienstverlening"** op de voorpagina (eigen widget
  `dienstverlening`): één gegeven door het hele proces (informeer, beslis, vul in,
  dien in, behandel, beschik, volg, lever) in drie lagen (werkelijkheid,
  gegevens, data), met dezelfde chips in steeds een ander jasje en een
  contrast met losse, gemapte schema's. Speelt vanzelf, met pauze en
  scènepunten; bij "minder beweging" wacht hij op een klik. `?story=<s>`
  houdt één moment vast. Twee stijlen voor de werkelijkheid: een tekening of
  foto's van de echte plekken (thuis, gemeente, leverancier, CAK), te wisselen
  in de animatie (`stijl` in de widget, de voorpagina begint met foto's);
  ook de tekening heeft de vier plekken, en de plek van het verhaal licht op.
  Na de levering blijft de data: bewaard voor vragen, gedeeld met
  ketenpartner CAK (naam, adres en voorziening erheen; de eigen bijdrage komt
  terug), en na de bewaartermijn naar het e-depot.
  Muziek van MusicBrain (97 s, de tijdlijn gelijk): standaard uit, een
  knop 🔈 zet hem aan; hij volgt de animatie, ook bij een sprong naar een scène.
  Volledig scherm (⛶) voor presentaties: spatie pauzeert, ← → stappen door
  de scènes, Esc sluit.
- **Afwijzen met reden** (patches): een afgewezen patch wordt niet meer
  verwijderd maar gaat naar de pool `afgewezen` (privé: alleen de inzender
  ziet hem), met `rejection` {reden, datum, door}. Zo ziet een script dat de
  basisset instuurt via `GET /api/patches` dat hij is afgewezen, en stuurt
  hem niet opnieuw. Een update van de inzender laat hem afgewezen; "Terug naar
  voorstel" in /admin/patches (nieuw tabblad Afgewezen) zet hem terug.
- **Componentpagina's tonen één versie** (MusicBrain): de vastgepinde, anders
  de nieuwste; eerdere versies ingeklapt, nieuwste eerst.
- **Families en tags voor componenten** (`family`, `tags` in het
  componentschema); **/modules** (MusicBrain) groepeert per familie, in een
  vaste volgorde, met tag-chips (meerdere = allemaal), een zoekveld en A–Z;
  het filter staat in de URL. Op een modulepagina linken familie en tags
  terug naar het gefilterde overzicht.

## [0.15.0] - 2026-10-12
- **Omnium-site: eenvoudiger menu** (Modelleren, Transformeren, Samenwerken,
  Plannen, Over): het onderdeel waar je bent is gemarkeerd, ook op de
  pagina's eronder (de `children` van het menu-item). "Waarom Omnium" staat
  op de voorpagina met "In het kort"; `/waarom` stuurt door via de aliassen
  van de siteconfig. Nieuwe pagina Transformeren; privacystatement (Paratmos
  BV), de vormenbibliotheek op Formulieren.
- **CI weer groen** (voor het eerst sinds 31 augustus): de typecheck maakt
  eerst de Next-types (`next typegen`); de browsertests bij met de admin
  (herhaal wachtwoord, knop Image, widgets kiezen op tekst, een nieuwe
  pagina begint met Undo changes); de e2e-reset leegt de hele testdatabase.
- **/modules** (MusicBrain): overzicht van de firmwaremodules (componenten
  `kind: software` met slug `sw-…`), als panelen naast elkaar; ze staan niet
  meer tussen de boards. Op een patchpagina linkt "Requires → Modules" naar
  de modulepagina (`moduleComponent` in de patches-plugin).
- **Patchpagina's in het Engels, met "▶ Play"** (MusicBrain): de publieke
  patchweergave sprak Nederlands op een Engelse site; nu Engels. Naast "Open
  in the editor" (`?patch=<slug>&mode=edit`) een knop "Play"
  (`&mode=play`, het contract van de editor); in /admin/patches "Spelen".
  De patch-API zet `charset=utf-8` in het Content-Type (PowerShell 5.1 las
  é als Ã©).
- **Softwaremodules naast hun tekst** (MusicBrain, componentpagina's met
  `kind: software`): het smalle modulepaneel staat links, de eerste sectie
  (Overview) ernaast; op telefoonbreedte onder elkaar. Geen ingest-veld
  nodig. Het onderschrift van /releases belooft niet langer een voeding uit
  GitHub.
- **Een patch bijwerken via de API** (`PATCH /api/patches/<slug>` met de
  inhoudelijke velden, scope `patch:propose`): de inzender stuurt een nieuwe
  versie van zijn eigen patch in op dezelfde slug — zelfde identiteit, zelfde
  URL, een versie erbij in de geschiedenis. **Een inhoudelijke wijziging zet
  de patch terug op `voorstel`**, ook vanuit `centraal` of het lab, zodat
  moderatie per inhoud geldt en niet eenmalig per patch; `prive` en `vraag`
  houden hun pool. Velden die niet meekomen blijven staan, een body die niets
  verandert schrijft niets (een seed-script mag twee keer draaien), CC0 kan
  niet worden teruggenomen en een pool zetten kan de API nog steeds niet —
  dat blijft *Beoordelen*. `kind` (promoveren) en inhoudelijke velden in één
  call is een 400.
- **Omnium-site** (`sites/omnium`, omnium.imprint-engine.nl, lokaal poort
  3500): een Nederlandstalige informatiesite over Omnium, licht en
  ingetogen, met de Omnium-merkgradient. Alles uit de store (startpagina
  `home`, menu `main`, negen pagina's: Waarom Omnium, Canoniek model,
  Modelleren, Register, Samenwerken met de formatentabel, Diagrammen, Stand van zaken,
  Over); beginteksten als concept in `content/`, seed met
  `--only=site,page,menu`. Op `noindex` tot de teksten zijn nagelopen.
- **Patches beoordelen** (MusicBrain-admin, `/admin/patches`): per pool
  (voorstellen eerst, met aantallen) een kaart per patch met het front, de
  demo om te beluisteren (de take-widget met pianorol), wat hij nodig heeft,
  downloads, "Open in de editor" en knoppen: *Naar centraal*, *Naar het
  lab*, *Beantwoord*, *Terug naar voorstel*, *Afwijzen* (met bevestiging; de
  geschiedenis houdt hem). De licentie blijft van de inzender: naar centraal
  (CC0) kan een CC BY-patch alleen als de inzender zelf beoordeelt, die hem
  dan bewust CC0 maakt. Plugin-acties `moderate/answered/reject` via de
  PDP.
- **Omnium-diagrammen op de VPS**: `deploy/vps/compose.yml` geeft
  `OMNIUM_URL` (standaard `https://app.omnium-ide.nl`) aan build en runtime
  van elke site; de Dockerfile neemt hem als build-arg mee, zodat de SSG de
  diagrammen al rendert. `OMNIUM_URL=` in `.env` zet het uit.
- **Wachtwoorden tonen en herhalen**: elk wachtwoordveld heeft een oogje om
  te zien wat je typte, en een nieuw wachtwoord vraagt een herhaling die
  meteen wordt vergeleken (de knop werkt pas als ze gelijk zijn; de server
  controleert het ook). In de admin bij *Add user* en *Change my password*,
  en bij inloggen; op de showcase bij registreren en wachtwoord herstellen.
  `NewPasswordFields` en `PasswordInput` in `@imprint/runtime-admin/admin`.
- **Statistieken exporteren**: *Afdrukken / PDF* (de admin print alleen het
  scherm, zonder menu's, met site en periode in de kop), *CSV (Excel)* van
  de zoektermen per periode, en het bezoekrapport los in een nieuw tabblad
  om af te drukken of als PDF te bewaren. De bestanden komen uit de
  bestaande asset-route (`/api/assets/_stats/…`), dus zonder route per
  site; alleen voor de redactie, het rapport gesandboxed. Bestandsnamen
  beginnen met datum en tijd in Nederlandse tijd (`2026-10-05 16u09`), ook
  de PDF's (via de paginatitel); het bezoekrapport toont geen IP-paneel meer.
- **Statistieken** (kern, elke site): `/admin/stats` met de top
  zoekopdrachten, zoekopdrachten zonder resultaat en het bezoekrapport.
  Zoeken wordt geteld in de tabel `search_log` (migratie 0006: de
  zoekterm, het aantal resultaten, het tijdstip; geen persoon of adres;
  400 dagen bewaard); `searchLooksAutomated` houdt scannermerktekens
  (`XzZnWQWF`) en pad- en injectieprobes (`../`, `web.xml`) buiten de
  lijsten. `SearchPage` telt mee met `log={imprint.users}`. Bezoek komt
  uit het toegangslog van Caddy via GoAccess (`deploy/vps/stats.sh`, elk
  uur): geen script in de pagina, geen cookies, IP-adressen ingekort,
  crawlers weggelaten; de site toont het rapport uit `stats.reportDir`.
- **Publieke pools vanaf elk adres leesbaar** (`/api/patches`, `/api/assets`,
  `/api/media`): een `GET` zonder token wordt voor elke origin beantwoord
  (`Access-Control-Allow-Origin: *`), zodat de MusicBrain-editor op
  `localhost` of een telefoon op een LAN-adres de Basisset en de
  patchbestanden kan ophalen zonder dat die origin eerst in `media.cors`
  staat. Met token, en voor schrijven, blijft de lijst in `imprint.config.ts`
  gelden. Eén implementatie voor de drie routes
  (`runtime-admin/src/media/cors.ts`, 5 tests).
- **Front bij een patch** (patch-pool): het item `patch` heeft een optioneel
  veld `front` (asset, SVG): de speelkant van de patch zoals de MusicBrain-
  editor hem tekent (MusicBrain `doc/plans/patch-front.md` §7). De editor
  stuurt hem mee bij `POST /api/patches` (`front: "asset:…"`); `GET
  /api/patches` geeft `front` en `frontUrl` terug; de patchpagina toont hem
  als hoes boven de knoppen en de lijsten als kaartbeeld.
- **Privé-patches** (patch-pool): een vijfde pool `prive` voor patches die
  je voor jezelf bewaart. Inzenden met `kind: "private"`; alleen de inzender
  (en de redactie) ziet ze, ook via `GET /api/patches?pool=prive`; niet in
  zoeken of de openbare lijsten. `PATCH /api/patches/<slug>` met `kind:
  proposal | question` maakt er een voorstel of vraag van, alleen door de
  eigenaar en nooit hoger. CORS-origins van MusicBrain komen uit
  `MUSICBRAIN_MEDIA_CORS_ORIGINS` op de VPS.

## [0.14.0] - 2026-10-02
- **Leden zien elkaar** (G2b): op de pagina van een community staat voor
  leden de sectie *Leden* (namen en rollen, geen adressen); op het
  communities-overzicht staan je eigen communities bovenaan. Beide als
  eiland, de pagina's blijven statisch; de PDP beslist over de ledenlijst
  met de leesregel voor groepsinhoud (`access: group:<slug>`).
- **Leden plannen evenementen** (G3a+): op de pagina van een community
  staat onder *Agenda* "+ Evenement plannen" voor leden (titel, begin en
  einde in Nederlandse tijd, plaats, online, aanmelden, zichtbaarheid,
  beschrijving); op de pagina van het evenement "bewerken" en "verwijderen"
  voor wie het maakte (beheerders: verwijderen). Dezelfde ledenregel in de
  PDP als voor berichten; `event.author` is erbij gekomen. Evenementen
  alleen voor leden staan op de (statische) communitypagina via het eiland.
  De groepen-plugin kent de evenementen-plugin niet: de site geeft het
  eiland mee (`groupsPlugin({ agendaTools })`).
- **Berichten van leden, rijker** (G3a+): op de berichtpagina zelf staan
  voor de schrijver "bewerken" en "verwijderen" (beheerders: verwijderen);
  het formulier heeft de rijke editor (Visueel / Markdown) en een beeld
  bovenaan het bericht. Leden uploaden hun beeld zelf: `uploadImage` zet het
  via de upload-kern in de bibliotheek (map `communities/<groep>`), met
  dezelfde ledenregel in de PDP als voor een bericht; alleen rasterbeelden,
  hooguit 10 MB. `ingestFiles` kreeg daarvoor `policy` (eigenschappen voor
  de PDP) en `kinds`; de Markdown-editor een `pickImage`-prop. De site
  hangt `PostTools` boven een bericht (`ItemTools`), zoals de reactiedraad
  eronder.
- **Pleio-bestanden in de bibliotheek** (showcase): `npm run
  import:pleio-files --workspace=commonground` haalt de bestanden en
  beelden op waar de geïmporteerde inhoud naar linkt (1.200 stuks), zet ze
  via de gewone upload-kern in de beeldbibliotheek (map `pleio`, met de
  herkomst in `source`) en herschrijft de links naar `asset:<slug>`;
  `import:pleio` houdt die verwijzingen daarna vast. Herhaalbaar: wat er al
  is wordt niet opnieuw gehaald. `deploy.sh import-pleio-files <site>`
  draait het op de VPS, als de gebruiker en op het volume van de site.
  De upload-kern neemt per bestand een gewenste slug, titel en herkomst aan
  (`@imprint/runtime-admin/media-ingest`); beeldvelden van berichten,
  evenementen en groepen tonen ook `asset:`-verwijzingen (`mediaSrc`).

## [0.13.0] - 2026-10-02
- **Dagelijkse mededelingen-mail** (G3c stap 2): één mail per lid per dag
  met wat er sinds de vorige mail in zijn postvak kwam (titels met links,
  link naar het postvak, afmeldlink met eenmalig token). Voorkeur per lid
  (`users.digest`, migratie 0005; vinkje op *Mijn account*); zonder
  bevestigd adres of met "uit" wordt niets gestuurd en loopt er ook niets
  op. `POST /api/digest` (ingest-token) is de wekker; `deploy.sh digest
  <site> [--dry]` roept hem aan vanuit cron.
- **Patch-pool** (`@imprint/plugin-patches`, MusicBrain
  `doc/plans/patch-pool.md`): contenttype `patch` (het `.patch.json` en de
  `.syx` als library-assets, demo-takes als groepen, `requires`, `derivedFrom`
  als relatieregel, licentie CC BY 4.0 / CC0, pool `voorstel` ·
  `experimenteel` · `centraal` · `vraag`); `POST /api/patches` voor de editor
  (token met de nieuwe scope `patch:propose`; het lichaam zegt alleen
  `kind: proposal | question`, de PDP maakt er een voorstel van), `GET
  /api/patches?pool=&tag=&slug=`; pagina's `/patches`, `/patches/lab`,
  `/patches/vragen`, `/patches/<slug>` met demo (de take-widget van de site),
  downloads, "Open in de editor", vereisten en stamboom. Beleid in de kern:
  toegangsniveau **`private`** (de auteur en de redactie — een voorstel, een
  concept) en de regel *een voorstel maak je als jezelf; eigen werk blijft
  bewerkbaar zolang het een voorstel is*. `access` volgt `pool` in het
  schema; `centraal` eist CC0.
- **Mededelingen** (G3c, stap 1: het postvak): een lid hoort het als iemand
  reageert op zijn bericht of een kanttekening maakt, zijn reactie
  beantwoordt, een bericht wijzigt waar hij op reageerde of een
  kanttekening bij maakte, in zijn community schrijft, of zijn verzoek om
  lid te worden beslist; beheerders horen van verzoeken. De bel in de
  balk telt wat nieuw is, `/account/notifications` toont de lijst en
  markeert gelezen. Tabel `notifications` in de user store (migratie 0004,
  beide dialecten), `notify/notifyGroup/notifyManagers` in
  `runtime-admin/admin-server`, de plugin-haak `onItemChanged` plus
  `itemChanged()` zodat de annotatieplugin hoort dat een item wijzigde.
  Een annotatie onthoudt de pagina waarop ze gemaakt is (`source.href`).
  De maildigest is stap 2.

## [0.12.0] - 2026-10-01
- **Kanttekeningen in de kantlijn** (annotaties, stap 2): selecteer een
  passage in de tekst van een bericht, wikipagina of term → "Annoteren" →
  een ballon naast de passage (op smalle schermen een lijst onder de
  reacties); de passage is gemarkeerd (CSS Custom Highlight API, geen
  DOM-ingrepen), klikken erop licht de ballon op. Opgeslagen als W3C
  `TextQuoteSelector` + `TextPositionSelector` op het veld `body`;
  bij het tonen opnieuw verankerd in de huidige versie (`anchor.ts`, puur
  en getest: citaat, context en positie — nooit raden). Niet meer gevonden
  = "Bij een eerdere versie van de tekst", met het citaat. Per type aan te
  zetten (`targets: { post: { allow: "members", inline: true } }`); de
  viewer markeert zijn tekstveld met `data-annotation-field`.
  De markering is een thematoken (`--annotation-mark`, `-active`, `-draft`)
  met eigen waarden voor het donkere thema.
- **Reacties als annotaties** (`@imprint/plugin-annotations`, design
  [annotaties.md](docs/design/annotaties.md)): het contenttype `annotation`
  volgt het W3C Web Annotation-model (`target[]` met `source`, `field`,
  `selector[]` en `state` = de versie van toen; `body[]` als tekst of asset;
  `motivation`), in de kern als `annotation-model.ts`. Stap 1: de draad
  onder berichten, evenementen, termen en wikipagina's (pagina's zetten het per
  item aan met het veld `annotations`): reageren, beantwoorden, eigen
  reactie bewerken ("bewerkt" met eerdere versies) en verwijderen,
  beheerders en groepsbeheerders verbergen (een versie), en "de tekst is
  sindsdien gewijzigd" als het item na de reactie veranderde. Wie mag
  reageren is beleid: één generieke regel in de PDP ("maak iets óp een item
  dat je mag lezen, als dat item het toelaat"), gevraagd door het scherm én
  door de schrijfactie via `permit`. `PublicRouteResult.item` laat een
  plugin-route zeggen welk item ze toonde, zodat de site er iets onder kan
  hangen.
- **Eigen bericht bewerken** (groepen): "bewerken" bij je eigen berichten op
  de community-pagina opent hetzelfde formulier, vooringevuld; opslaan is een
  nieuwe versie met dezelfde slug. De regel in de PDP is nu generiek: een lid
  maakt in zijn eigen groep als zichzelf (`author`), houdt wat hij schreef
  bewerkbaar en verwijderbaar, en een beheerder verwijdert alles in zijn
  groep — voor elk type waar een plugin leden een formulier voor geeft.
- **Zoeken in de kern**: elk contenttype beschrijft zelf hoe het gevonden
  wordt (`ContentTypeDefinition.search`: soorten met voorvoegsels, en de
  documenten), de engine zoekt (`search()` in content-core: voorvoegsels
  zoals `community: archi`, `groep: arch`, `blog: togaf`, `term: api`,
  `agenda: fieldlab`, `wiki: register`; elke term moet voorkomen;
  titeltreffers eerst) door de store van de bezoeker, dus alleen wat die mag
  zien; `SearchPage` in runtime-admin is de standaardpagina die een site in
  zijn chrome zet. Pagina's (kern), posts (blog/nieuws/update), evenementen,
  communities, termen en wikipagina's doen mee; een nieuwe plugin zoekt mee
  door een `search`-blok op zijn type. De showcase gebruikt dit op `/search`.
- **Themakiezer als palet** (showcase): een knop die een paneeltje met
  tegels opent (kleurstaal per thema) in plaats van een keuzelijst; het menu
  past weer op één regel.
- **Leden schrijven zelf (G3a van communities.md)**: een actief lid plaatst
  vanaf de community-pagina een update of blog ("Schrijf een bericht"),
  voor de leden of voor iedereen, en verwijdert zijn eigen berichten; de
  beheerders van de community verwijderen elk bericht erin. De regel zit in
  de PDP (`create` op `post` in een eigen groep; `update`/`delete` van eigen
  werk; `delete` door wie de groep beheert — het subject draagt nu ook
  `manages`), niet in de UI.
- **Nieuws** (plugin-blog): een bericht kan `kind: news` zijn, met
  `featured` ("Uitgelicht") en `source` (bronlink); overzicht op `/news`; de
  widget `posts` kent `kind: news` en `featuredOnly`. De showcase importeert
  de 312 publieke nieuwsberichten; "Uitgelicht nieuws" en de nieuwsfeeds
  komen nu uit de eigen database in plaats van te verwijzen naar Pleio.
- **Updates in groepen** (plugin-blog): een bericht heeft een `kind`: `blog`
  of `update` (Pleio's status update, het korte bericht in de tijdlijn van
  een groep). Updates staan op de groepspagina en niet in `/blog`; de widget
  `posts` kiest met `kind`. De showcase importeert de 135 publieke updates
  per groep (titel = de eerste zin).
- **Aanmelden voor evenementen (agenda, stap b)**: leden kiezen op een
  evenement *ik kom / misschien / ik kom niet* (met de privacytekst erbij; de
  keuze is de toestemming), met een teller, een maximum (`maxAttendees`:
  "vol") en intrekken; de aanmeldingen staan op `/account`. De organisatie
  (redactie, of de beheerders van de groep van het evenement) ziet op
  `/events/<slug>/attendees` wie komt, met e-mailadres en een mailto-knop.
  In de kern: tabel `attendances` (beide dialecten) en
  `UserStore.attend/withdraw/attendeesOf/attendancesOf`; de testsuites
  ruimen nu ook de ledentabellen op vóór de migraties.
- **plugin-events (agenda, stap a)**: evenementen als contenttype (`event`:
  begin, einde, plaats, adres, links, organisatie, online, herhaling als
  tekst, tags, groep, beeld), de widget `events` (eerstvolgende van de site,
  een groep of een tag), de agenda `/events` (komend per maand, daarna
  "Eerder") en een pagina per evenement op `/events/<slug>`; een groepspagina
  toont haar komende evenementen. De showcase importeert de 315 publieke
  evenementen; "Agenda" in het menu is nu intern. Aanmelden volgt (stap b).
- **plugin-blog**: berichten als contenttype (`post`: titel, samenvatting,
  tekst, schrijver, datum, tags, groep, beeld), de widget `posts` (laatste
  berichten van de site, een groep of een tag), het overzicht `/blog` en
  een pagina per bericht op `/blog/<slug>`; een groepspagina toont haar
  berichten. De showcase importeert de 254 publieke blogs uit Pleio.
- **Drie zichtbaarheidsniveaus (G2 van communities.md)**: `access` kent naast
  `public` en `restricted` nu `group:<slug>`; de ingelogde gebruiker draagt
  zijn actieve groepen mee (`userSubject(name, role, groups)`), de
  in-process PDP laat groepsinhoud alleen aan die leden (en de redactie)
  zien. De admin biedt de groepen aan in het toegangsveld (itemeditor,
  studio, wiki-studio). De showcase heeft `/members/…`: niet-publieke
  inhoud per verzoek voor de ingelogde bezoeker; de publieke route stuurt
  ernaartoe, niet ingelogd gaat eerst naar de login.
- **Wachtwoord vergeten**: `/account/forgot` mailt een eenmalige link (2 uur),
  `/account/reset` zet het nieuwe wachtwoord; het antwoord verraadt niet of
  een adres bekend is, en de snelheidsgrens per IP geldt per doel.
- **Leden (G1 van communities.md)**: zelf registreren met e-mailadres en
  wachtwoord, bevestiging per maillink (eenmalige tokens), inloggen op de
  site zelf met naam of e-mailadres (`/account/login`), een accountpagina
  met je communities. In de kern: `email` op users, tabellen
  `email_tokens`, `memberships` en `invites` (migraties voor beide
  dialecten), `UserStore.register/verify/join/setMembership/createInvite/…`,
  en `mail` in `imprint.config.ts` (SMTP via nodemailer, design/mail.md).
- **Lid worden van groepen** (plugin-groups): open of op aanvraag; de
  beheerpagina `/groups/<slug>/manage` (aanvragen goedkeuren, leden en
  rollen, uitnodigingslinks van 30 dagen); `/groups/<slug>/join/<code>`
  maakt wie inlogt meteen lid. Pagina's blijven vooraf gerenderd: de knop
  vraagt in de browser wie er kijkt (`PublicRouteContext.call`).
- **MusicBrain-actualisatie (verzoek MusicBrain, 2026-09-30)**: homepage
  vertelt het platformverhaal (browserinstrumenten, gedeelde DSP op een
  Teensy, hybride hardware; analoog/digitaal-onderscheid, recall onder
  voorwaarden) met "Open the editor" + "Get started"; de footer toont alle
  `site.links` met eigen labels (source/docs/firmware/issues/editor); de
  header-navigatie wrapt op mobiel (was horizontale overflow). Seedcontent
  bijgewerkt: juiste GitHub-links, nieuwe pagina's `get-started` en
  `devlog`, herschreven About/Editor/Planning en producttekst van
  Cortex/Reflex/Relay zonder universele claims.
- **Productstatus `concept`**: nieuwe eerste fase vóór `in-development`
  (idee/architectuur, nog geen geverifieerd ontwerp), met eigen badge;
  Relay staat erop. Seed: release `firmware-0.5.78` (download van GitHub) en
  de placeholder-tekst van `simulator-0.1.0` vervangen.
- **Hardware terug op de productpagina's**: Cortex koppelt nu alle 16
  componenten van release v0.3 (busboard, functiekaarten, panelfronten,
  risers, matrix, FPGA voice, editor) en Reflex zijn drie borden + editor,
  zodat de `components`-widget ze met board-spec toont; de Cortex-tekst
  beschrijft de fysieke unit (Eurorack of standalone).
- **Widget `assembly` (MusicBrain)**: de hardware-unit zet zichzelf in 3D in
  elkaar — board-specs vliegen via hun KiCad-GLB (de "3D"-tab) op een
  tijdlijn naar hun plek, het frontpaneel wordt uit zijn SVG geëxtrudeerd
  (gaten incl.), rails erbij; play/pauze, scrubben, rondkijken, optioneel
  muziek (start alleen op klik). three.js lazy geladen in een client-eiland;
  coördinaten volgen `MusicBrainAssembly.FCMacro` zodat dezelfde choreografie
  een Blender-render kan sturen. Eerste choreografie op `/cortex`. Met
  `hold` (unit blijft aan het eind staan, trekt dan rustig uit elkaar en
  begint opnieuw) en `panel.accessories` (display, MIDI-DIN, USB-C, knoppen
  uit de paneeltekening, mee met het paneel; `audio`-gaten worden
  paneelbussen). Paneel **concept v3, 48 HP** (besluit 1 okt): breder dan
  het busboard, kolommen boven de echte slots (gemeten), jacks op 13,75 mm
  door de gaten, codec-audio rechts; 40 HP-schets met staand display bewaard.
- **Montagevideo (route A)**: `scripts/assembly-render/render_assembly.py`
  rendert met Blender dezelfde choreografie (page-config, board-spec-GLB's
  uit de site-API, paneel-SVG met accessoires) naar mp4 en mengt met ffmpeg
  een take eronder; `--stills` voor een snelle controle. README erbij.
- **plugin-groups (G0 van communities.md)**: groepen als contenttype (`group`:
  naam, samenvatting, introductie, tekst, beeld, tags, besloten/op aanvraag,
  wiki, ledental), de widget `groups` (kaarten met zoekveld), het overzicht
  `/groups` en een pagina per groep op `/groups/<slug>` met haar wiki en
  pagina's (`groups/<slug>/…`). Lid worden volgt (G1).
- **Common Ground-showcase: groepen**: `import:pleio` neemt de 41 zichtbare
  communities over, per groep één wiki (8) en de groepspagina's; "Onze
  communities" is de groups-widget, "Community" in het menu gaat naar
  `/groups`.
- **Engelse routes met Nederlandse aliassen**: plugins en routes heten
  Engels (`/groups`, `/terms/<slug>`, `/search`); de site-`aliases`
  (`groep`, `term`, `zoeken`) sturen door, met de query mee.
- **Thema's met breedte**: `ThemeSchema` kent `layout.width` (de breedte van
  de inhoudskolom, als CSS). De Common Ground-showcase heeft vier thema's
  (Common Ground, breed, Donker, Zonnig) met een keuzelijst in de header; de
  huisstijl loopt nu via de themakleuren, het logo kleurt mee.
- **Wiki-boom inklapbaar** (plugin-wiki, ook MusicBrain): mappen klappen in,
  alleen de eerste laag en het pad naar de huidige pagina staan open, met
  "Alles uitklappen"; een map met een gelijknamige pagina linkt daar zelf
  naartoe in plaats van hem nog eens te tonen.
- **Plugintypen altijd actief**: zet een site `contentTypes` (de keuze uit de
  kerntypen), dan zijn de typen van haar plugins en haar eigen definities er
  toch bij; voorheen gaf bv. `/admin/term` een 404 tot je ze er zelf bij zette.
- **plugin-glossary**: termen als contenttype (`term`: titel, samenvatting,
  tekst, tags), de widget `glossary` (kaarten met zoekveld, optioneel één
  tag) en een pagina per term op `/term/<slug>`.
- **Common Ground-showcase: wiki en termen**: `import:pleio` neemt ook de
  wiki van de groep "Common Ground publicatiesite" (39 pagina's, via
  plugin-wiki) en de 124 termen (plugin-glossary) over; links tussen
  pagina's, wiki en termen wijzen naar de Imprint-paden. Footerkaarten even
  hoog met de knop onderaan.
- **Showcase: Common Ground op Imprint** (`sites/commonground`, poort 3300):
  de vormgeving van commonground.nl (logo, menu met uitklapmenu's, zoeken,
  mededelingen, avatar van de ingelogde gebruiker, lichtblauwe footer met
  kaarten, potlood naar de studio) op de engine, met de publieke pagina's,
  het menu en de footer uit Pleio via `npm run import:pleio` (GraphQL,
  TipTap → Markdown, Pleio-rijen → Imprint-layout). Menu en footer zijn
  gewone content; `/zoeken` doorzoekt de pagina's. Op de VPS als
  `commonground` (`./deploy.sh import-pleio commonground`).
- **V3 model diagram getekend door Omnium**: met `OMNIUM_URL` haalt de
  `v3model`-widget de SVG bij Omnium (render-API): een model in Omnium op naam
  + versie + `asOf`, of geplakte/opgehaalde modelcode; weergave als opgeslagen
  diagram of één domein, plus `entiteiten`, `richting`, `afhankelijkheden` en
  `kleuren` (licht als figuur, of het sitethema). De SVG gaat gesaneerd
  (allow-list, `svg-sanitize.ts`) inline in de pagina; Omniums foutmelding
  (met het foute element, of de beschikbare diagrammen/domeinen) staat in de
  widget. Zonder `OMNIUM_URL` blijft de tijdelijke eigen tekenaar.
- **Eigen editor voor V3 model diagram**: eerst "welk model" (Omnium-model,
  code plakken of URL — alleen die velden zichtbaar), dan "wat tonen" als
  keuzelijst van de diagrammen en domeinen (uit Omnium of uit de geplakte
  code), kleuren, en de fijnafstelling ingeklapt onder "Meer"; knop om de
  huidige Omnium-versie vast te zetten.
- **Studio: leesbare fout bij opslaan** — een validatiefout (bv. een pagina
  zonder titel) staat er nu als `title: Too small: …` in plaats van als
  zod-JSON.

## [0.11.0] - 2026-09-29
- **SysEx (.syx) in de bibliotheek**: soort `data`, mime `application/x-sysex`,
  herkend aan de bytes (berichten F0 … F7 achter elkaar, databytes < 0x80);
  het detailpaneel toont het aantal berichten en het fabrikant-ID. Een take
  krijgt zo ook zijn patch als .syx in dezelfde groep (patch-editor).
- **Security-updates** (`npm audit`: 19 kwetsbaarheden, 1 kritiek → 9, alleen
  dev-tooling en eigen content). `next` 16.2.10 → 16.3.7 in beide sites (RCE in
  de Image Optimization API, server-action-DoS/SSRF, cache confusion),
  `sharp` 0.34 → 0.35.5 (libvips/libheif; de types zijn nu benoemde exports —
  `Exif`/`Metadata`), `drizzle-orm` 0.44 → 0.45.3 (SQL-injectie via
  identifiers), `eslint-config-next` mee, daarna `npm audit fix` (zonder
  `--force`: mysql2, postcss, js-yaml, nanoid, browserslist).
- **Fix (live): verkeerde adressen achter Caddy.** De ref-doorverwijzing voor
  bibliotheekbeelden in markdown en de absolute URL's uit `/api/media` wezen
  naar `http(s)://0.0.0.0:3000/…` (het eigen luisteradres van de server). De
  doorverwijzing is nu relatief; de API-URL's komen uit `X-Forwarded-Host`/
  `-Proto` of `Host` (`publicOrigin`).
- **Take-widget** (MusicBrain), samen met de patch-editor gebouwd: kies in de
  studio de wav van een opname; de .mid van dezelfde opname wordt een
  pianorol die de audio bedient (afspelen, springen, lusvenster, toetsen bij
  focus), in de kleuren van het thema, met duur en downloadlinks eronder. De
  rol is gekopieerd uit de editor (commit `44f2562`, zie de README).
- **`PUT /api/media/<slug>`**: de editor zet een aangepaste .mid terug in de
  bibliotheek — nieuwe versie van hetzelfde asset (historie blijft), zelfde
  soort vereist (415 anders). `GET /api/media` geeft `created` en `updated`.
- **Live: bestanden in MinIO** (29 september). Deploy van alles sinds
  `8bc9a95` naar musicbrain.nl en imprint-engine.nl; daarna een eigen MinIO
  op de VPS, buckets per site, MusicBrain's 389 bestanden verhuisd en beide
  sites omgezet (gecontroleerd: MinIO ziet de leesverzoeken, Range werkt).
  De nachtelijke backup neemt het MinIO-volume mee.
- **VPS: eigen MinIO voor Imprint** (besluit Mark). Dienst `minio` in de
  compose (alleen `imprint_net`, console via tunnel op 127.0.0.1:9011, start
  alleen als een site een S3-endpoint heeft); `deploy.sh s3-setup <site>`
  (bucket + gebruiker die alleen die bucket mag) en `deploy.sh s3-move <site>
  [--apply]` (volume → bucket). Draaiboek in `docs/deploy-vps.md`.
- **Fix: 500 op audio- en databestanden in een lopende dev-server** na de
  overstap op de nieuwe opslag. De bewaarde instantie hield het oude
  opslagobject (zonder `stat`/`read`). In dev krijgt de instantie nu een
  stempel van de nieuwste engine-broncode, en de vingerafdruk telt ook waar de
  bestanden staan (schijf/bucket) — na een engine-wijziging is er vanzelf een
  verse instantie, zonder herstart. Een onverwachte fout in `/api/assets`
  geeft nu een 500 mét CORS-header (de editor kan de status lezen) en wordt
  gelogd. Slugs uit bestandsnamen mogen 100 tekens lang zijn (de tijdstempel
  van een take-id blijft heel).
- **Bestanden in MinIO** (beeldbibliotheek stap 7). Nieuwe `S3AssetStore`
  naast de schijf-store; een site gebruikt zijn eigen bucket zodra
  `ASSET_S3_ENDPOINT/_BUCKET/_ACCESS_KEY/_SECRET_KEY` gezet zijn, anders
  schijf. URL's in content veranderen niet; serveren, toegang per formaat,
  Range en CORS werken hetzelfde (hele browsersuite groen op een bucket).
  `npm run assets:to-s3` verhuist bestaande bestanden (droog, dan
  `-- --apply`). Lokaal: buckets `imprint-musicbrain` en `imprint-imprint`
  in de bestaande MinIO, elk met een gebruiker die alleen zijn bucket mag;
  alle bestanden verhuisd. VPS: compose en `.env.example` voorbereid, runbook
  in `docs/deploy-vps.md`; welke MinIO daar is nog een beslissing.
- **Nieuwe teksteditor (TipTap)** — beeldbibliotheek stap 6. Overal waar je
  opgemaakte tekst schrijft: vet, cursief, koppen, lijsten, citaat, code,
  link, scheidingslijn, ongedaan maken, sneltoetsen en markdown-achtig typen,
  plus een **afbeeldingknop** die de bibliotheekkiezer opent (alt-tekst uit de
  bibliotheek). Opslag blijft markdown; een bibliotheekbeeld wordt
  `![alt](asset:<naam>)`, en de site toont het via een korte doorverwijzing
  (`/api/assets/_ref/<naam>`) naar de publieke versie — in álle markdown
  (tekst, paginatekst, wiki, planning). De tab *Markdown* blijft.
- Onderhoud: regexen met diakrieten gebruiken weer `\u0300-\u036f`-escapes in
  plaats van onzichtbare tekens (ook in de wiki-plugin).
- **Beeldbibliotheek stap 5: snel laden en focuspunt.** Bibliotheekbeelden
  krijgen `srcset`/`sizes` (alleen publieke versies), `width`/`height` (geen
  verspringende pagina) in Image, Hero, Media & text, Gallery, Carousel,
  lightbox, logo's en personen. Een **focuspunt** klik je op de foto in de
  bibliotheek; waar een beeld wordt bijgesneden (hero-achtergrond,
  galerijtegels, avatars) blijft dat punt in beeld. Beelden met een gewone
  URL veranderen niet.
- **Bestanden lezen vanaf toegestane origins**: `/api/assets/…` krijgt dezelfde
  CORS-allowlist als `/api/media` (alleen lezen, zonder cookies, Range
  toegestaan), zodat de patch-editor een take (.mid, .patch.json) met
  `fetch()` kan inlezen. Wat een bezoeker niet mag zien blijft 403.
- **Kiezen uit de bibliotheek** (beeldbibliotheek stap 3). Elk beeld- en
  bestandsveld heeft een kiezer (voorbeeld, *Choose from library* met zoeken,
  mappen en uploaden, *Clear*), in gegenereerde formulieren én de galerij-,
  carrousel- en bordeditor; productfoto's worden een lijst kiezers. Opgeslagen
  wordt `asset:<naam>` (een gewone URL blijft werken); de site toont de
  grootste publieke versie met alt-tekst en bijschrift uit de bibliotheek (die
  van de widget gaan voor). **Used in** in de bibliotheek, met een
  waarschuwing bij verwijderen. `npm run media:refs` zet oude links naar
  bibliotheekbestanden om. Velden: `assetSrc()` in content-core; viewers via
  `resolveMedia()`.
- Fix (studio): direct na *Add widget* toonde de zijbalk even de
  pagina-instellingen, tot de nieuwe widget van de server binnen was — een
  snelle klik kwam dan in het verkeerde formulier. Nu: "Loading widget…".
- Fix: een typefout in de browsertest van de media-API (Buffer als BlobPart).
- **Media-API voor programma's buiten de admin** (beeldbibliotheek stap 4,
  design §12.4). `POST /api/media` (multipart: `file[]`, `folder`, `tags[]`,
  `group`, `exif`) en `GET /api/media?folder=&tag=&group=`, met een
  **persoonlijke API-token** (`Authorization: Bearer`), scopes
  `media:upload`/`media:read` bovenop de rechten van de gebruiker, en een
  **CORS-allowlist** per site (`media.cors` in `imprint.config.ts`;
  MusicBrain: `https://editor.musicbrain.nl`, extra via `MEDIA_CORS_ORIGINS`).
  Uploads zijn alles-of-niets (413 te groot, 415 onbekend type). Tokens maak,
  bekijk en trek je in onder je account; alleen een SHA-256 wordt bewaard
  (nieuwe tabel `api_tokens`, migratie voor MariaDB én Postgres). Eerste
  gebruiker: de patch-editor (opname = wav + mid + patch als één groep).
- Mappen in de bibliotheek heten voor schermlezers naar hun volledige pad
  (twee mappen `opnames` op verschillende plekken zijn nu te onderscheiden).
- **Taglijsten bewerken**: tag hernoemen (typfout; bestanden gaan mee, naar
  een bestaande tag = samenvoegen), tag of hele lijst verwijderen (ook van de
  bestanden), lijst hernoemen — via ✎ in de bibliotheek.
- Fix: het detailpaneel van de bibliotheek hield na een wijziging elders (tag
  hernoemd, groep verplaatst) de oude waarden vast, en Save zou die
  terugschrijven. Het leest nu opnieuw in zodra het record verandert.
- **Fix: een draaiende dev-server bleef na een schemawijziging het oude
  contentmodel gebruiken** ("Unknown content type \"taglist\""). De instantie
  wordt per id bewaard (één databasepool over hot reloads heen); de sleutel
  bevat nu ook een vingerafdruk van contenttypen, schema's, plugins en
  widgets. Verandert die, dan komt er een verse instantie en sluit de oude na
  een minuut. Productie houdt één instantie.
- **Beeldbibliotheek, stap 2** (design/beeldbibliotheek.md §10, §12).
  **Taglijsten** als kern-contenttype, beheerd vanuit de bibliotheek (lijst
  maken, tag toevoegen, taggen per lijst of vrij), met filteren op tags,
  soort, camera, lens en locatie. **Nieuwe bestandssoorten** audio (WAV: duur,
  samplerate, bitdiepte, kanalen, afspelen in het paneel) en data (MIDI,
  JSON), herkend aan de inhoud, met een **limiet per soort** in
  `imprint.config.ts` (`media.maxBytes`; te groot = 413). **Groepen**: bestanden
  die bij elkaar horen (een opname: wav + mid + patch) worden één kaart;
  verplaatsen en verwijderen gelden voor de hele groep ("as one group" bij
  uploaden). Onder de motorkap: één upload-kern `ingestFiles` los van HTTP
  (voorbereiding op de externe API voor de patch-editor) en serveren met
  streams en HTTP Range. 10 nieuwe unit-tests, browsertests voor taglijsten
  en een opname als groep.
- **Architectuur- en productreview** (28 september 2026): codeonderbouwde
  beoordeling van kwaliteit, robuustheid, performance, webstandaarden en
  positionering in `docs/review-2026-09-28.md`, met verificatieresultaten en
  vervolgpunten in de backlog. Aangevuld met de letterlijke chatreview en
  bredere positionering: open source, React/TS, eigen WordPress-sites en
  fotografieportfolio's. `docs/design/opdracht-review-doorontwikkeling.md`
  geeft een architect/bouw-agent concrete onderzoeksopdrachten en
  acceptatiecriteria voor de Go-backend, migraties en mediapresentatie,
  aansluitend op de bestaande mediabesluiten. Geen wijzigingen aan
  applicatiegedrag.
- **Beeldbibliotheek, stap 1** (design/beeldbibliotheek.md). Nieuw
  kern-contenttype `asset` en het scherm **Content → Media**: uploaden met
  knop of slepen, mappen als een bestandssysteem, detailpaneel met alt-tekst,
  credit, licentie, bron, tags en toegang. Bij upload: type herkend aan de
  bytes (niet de extensie), EXIF uitgelezen (camera, lens, belichting,
  datum, fotograaf; locatie alleen op verzoek), WebP-webversies van 400–2400 px
  (nooit groter dan het origineel), met een EXIF-beleid per upload (alles /
  zonder locatie / niets); het origineel blijft onaangeroerd. **Toegang per
  formaat**: publiek tot een in te stellen breedte, grotere versies en het
  origineel alleen voor redacteuren — afgedwongen in de serveerroute via de
  PDP. Beide sites hebben de bibliotheek (`/admin/upload`, `/api/assets/…`
  via de engine). Browsertest van upload tot toegangscontrole over HTTP.
- Fix: de karakteriseringstest van de Imprint-site pinde nog de oude negen
  widgets.
- **Achttien nieuwe standaardwidgets** (design/plank-widgets-en-plugins.md
  §2): `quote`, `code` (shiki, server-side, licht/donker via `light-dark()`),
  `mermaid` (client-island, lazy), `v3model` (het V3-metamodel als SVG-schema:
  domeinkleur, `positie` of raster, relaties/overerving), `tabs`, `cards`,
  `buttons`, `logos`, `toc` (leest de koppen van de pagina; markdown-koppen
  krijgen nu een `id`), `breadcrumb` (de `WidgetContext` kent nu `page`),
  `audio`, `pdf`, `file`, `timeline`, `mediatext`, `people`, `testimonial`,
  `pricing`. Beide sites hebben ze in de catalogus; goldens per widget.
- **Plank**: `docs/design/plank-widgets-en-plugins.md` — de brainstorm over
  widgets/plugins elders, de bronnen-laag (views op andere data, SSRF-
  allow-list), agenda-standaarden (iCalendar/CalDAV), zoekopties, AI, backup
  en de beeldbibliotheek als kernfunctie.
- **Studio: meer ruimte voor het canvas.** Het instellingenpaneel klapt in
  (« / ») zodat de pagina op ware breedte te zien is; een klik op een widget
  klapt het weer uit. Ook het itemspaneel van de admin zelf klapt in («, of
  het actieve icoon in de activiteitenbalk; de browser onthoudt het), en de
  studio valt buiten de leesbreedte-kap van de admin — samen krijgt het
  canvas zo bijna het hele scherm. **View page ↗** in de bovenbalk opent de opgeslagen
  pagina op de site in een nieuw tabblad. De specs-strook (1 · 2 · 8) volgt
  de breedte van zijn vak in plaats van het scherm: in een smal vak stapelen
  de cijfers netjes.
- **Fix: de header van de Imprint-site liep in de studio over de admin heen.**
  De header is `position: absolute` (hij zweeft over de hero); de
  canvas-omlijsting van de site is nu de positionerende ouder met een eigen
  stapelcontext, zodat hij bovenin het canvas blijft.
- **Fase 6, eerste slice (hardening).** Een verkeerd geconfigureerde plugin
  faalt bij het opstarten met een bruikbare fout: ongeldige naam, ontbrekende
  versie, twee keer geconfigureerd, of een contenttype dat al bestaat (de
  fout noemt de plugin). `npm test` begint met een grenscontrole
  (`scripts/check-boundaries.mjs`): geen package importeert uit een site, en
  `content-core`/`extension-api` blijven vrij van React en Next. Het
  admin-dashboard toont onder **Extensions** de actieve plugins met versie,
  contenttypen en wat ze leveren.
- **Fase 5 af — stap 5, de exitproef.** De Imprint-site draait met
  `plugins: []` en kent planning noch wiki: niet in het menu, `/admin/planning`,
  `/admin/wiki` en `/help` zijn 404, het modeloverzicht toont de typen niet
  (Playwright-doorloop tegen de productiebuild, zonder console-errors).
  MusicBrain met beide plugins: 39 browsertests groen in productie en dev.
  Daarmee is het exitcriterium van het revisievoorstel gehaald: een
  capability is volledig plugin en is in een instantie weg te laten zonder
  enginecode te wijzigen.
- **Fase 5, stap 4: de wiki als plugin.** `@imprint/plugin-wiki` bevat de
  drie contenttypen met relatieregels (en de legacy-afbeelding van
  `visibility`), de boomstudio onder `/admin/wiki`, de acties (verplaatsen,
  verwijderen, publiceren naar live) en de publieke route: de derde haak.
  De publieke catch-all en `/members/…` vragen nu eerst de plugins
  (`pluginPublicRoute`): in de statische route antwoordt de wiki met een
  redirect voor beperkte inhoud, onder `/members` beslist hij met de PDP.
  `AdminTypeScreen` in het package kiest per `/admin/<segment>`: een plugin
  die het segment claimt wint (de wiki-studio boven de platte lijst), anders
  de generieke lijst; beide sites hebben dezelfde dunne route, en de
  Imprint-site heeft nu ook de plugin-haken. De kern kent wiki noch
  planning meer: `CoreContentType` telt nog negen typen. Vier browsertests
  voor de wiki (aanmaken, eigen URL, beperkt via /members, 404).
- **Fase 5, stap 2 en 3: het plugincontract, en planning als eerste plugin.**
  `ImprintPluginCore` (extension-api: contenttypen, widgetschema's, menu) en
  `definePlugin`/`ImprintPlugin` (runtime-admin: schermen en actions);
  `plugins: [...]` in `imprint.config.ts` voegt de typen aan het register toe
  en de menu-items aan de admin. Drie vaste haken in de site: de
  `[type]`-routes renderen een pluginscherm als het segment geen contenttype
  is (`PluginScreen`, ook `[type]/[...path]`), één `pluginAction`-dispatcher
  in `actions.ts`, en (stap 4) de publieke catch-all. `@imprint/plugin-
  planning` bevat de twee contenttypen met relatieregels, de bordadmin onder
  `/admin/planning`, de acties, de planning-widget en de pure bordlogica met
  tests; MusicBrain zet hem aan met één regel en componeert alleen nog de
  widget in zijn catalogus. De kern kent planning niet meer. Vijf
  browsertests voor de plugin; alles groen.
- **Fase 5, stap 1: contenttypen als definities.** `ContentTypeDefinition`
  en `ContentTypeRegistry` in `content-core` (schema, label, vlaggen,
  menuplek, domein, relatieregels, startwaarden, sleutel, formulierschema);
  de kern levert zijn veertien typen als definities (`core-content-types.ts`,
  `DEFAULT_RELATION_RULES` is nu afgeleid). De zeven switches op typenaam in
  store, catalogus, formulieren, itemeditor, actions, modeloverzicht en
  V3-export zijn opzoekingen geworden; `ContentType` is een open string
  (besluit Mark), bewaakt door het register: een niet-geregistreerd type
  wordt nooit geschreven. Geen zichtbaar verschil; alle suites groen.
- **Opzet Fase 5** (`docs/design/fase-5-plugins.md`): contenttypedefinities
  en een register in plaats van de zeven switches in de kern, het
  plugincontract (`definePlugin`), drie vaste haken voor schermen, actions en
  publieke routes, en de stappen om planning en wiki als eerste plugins te
  verhuizen. Vier keuzes voor Mark in §6.
- **Fase 4 af — stap 4: de standaard-widgeteditors in de bibliotheek.**
  De rijke editors voor table, gallery/carousel en map staan in
  `@imprint/widgets-standard/editors` (`standardEditors`, plus de helpers
  `omitProps`, `Mini2`, `NumInput`, `editorInputCls` voor site-eigen
  editors). MusicBrain houdt alleen nog board en kanban (366 regels, was
  695) en spreidt de standaardset erbij; de Imprint-site krijgt dezelfde
  editors en heeft het **externe album** in zijn widgetset (besluit Mark).
- **Fase 4, stap 2 en 3: de studio zit in het package en werkt op beide
  sites.** `PageStudioScreen` en de studio-actions (`draftOp`, `resetDraft`,
  `savePageDraft`) in `@imprint/runtime-admin/admin-server`, de
  clientonderdelen (`StudioProvider`, sidebar, toolbars) in `/admin`. Een
  site levert via `AdminContext.studio` zijn viewers, één chrome-component
  om het canvas en optioneel zijn widget-editor; het package bouwt de
  `WidgetContext` voor het canvas zelf (als de redacteur: beperkte items en
  drafts inbegrepen). De Imprint-site bewerkt pagina's nu visueel binnen zijn
  eigen header en footer, met zijn acht widgets; MusicBrain onveranderd (30
  browsertests groen). Exitcriterium van Fase 4 gehaald; wat rest is stap 4,
  de standaard-widgeteditors naar `widgets-standard`.
- **Fase 4, stap 1: draftlogica van de studio naar het package.** De pure
  layoutoperaties (`applyOp`, `PageDraft`, `DraftOp`) staan in
  `@imprint/runtime-admin/studio` (client-safe), de serverside draftopslag in
  `admin-server` (`draftKey`, `getDraft`, …). De draftsleutel bevat nu ook de
  instantie, zodat twee sites in één proces elkaars drafts nooit zien. Test
  verhuist mee.
- **Browsertest voor de studio** (vangnet voor Fase 4): een nieuwe pagina
  componeren (instellingen, rij, hero-widget, aanmaken), live zien, historie,
  tweede versie via de studio. Onderweg twee kleine UX-punten gevonden en
  in de backlog gezet ("Saved ✓" verdwijnt bij aanmaken; snelle klik na
  typen kan sidebar-invoer verliezen). 30 browsertests, productie en dev.
- **Ontwerp Fase 4: chrome-slot in de studio** (besluit Mark). De studio
  krijgt de omlijsting van de site als één component mee en weet er verder
  niets van; de rijkere variant (menu en thema's in het canvas) is een
  vervolgstap. Revisievoorstel, Fase 4; backlog.
- **Fase 3 af — stap 6 en 7: de Imprint-site heeft de admin.** Sessie en
  as-of-preview zijn naar het package verhuisd (`createSessionAuth(imprint)`,
  `readOpts()`, `previewEnter`/`previewExit`), zodat een site alleen nog zijn
  `AdminContext` en dunne routes hoeft te hebben. De Imprint-site
  (Postgres) heeft daarmee `/admin`: inloggen, dashboard, lijsten, bewerken,
  historie, herstel, gebruikers, relaties, modeloverzicht en Time travel —
  in 13 kleine bestanden, zonder eigen admin-code. Pagina's bewerk je daar
  voorlopig met het meta-formulier; de itemeditor laat velden die het
  formulier niet kent (layout, body) nu ongemoeid, zodat een meta-save een
  gecomponeerde pagina niet sloopt. MusicBrain leest sessie en preview uit
  hetzelfde package (`lib/auth.ts` en `lib/preview.ts` zijn doorgeefluiken).
  Eerste gebruiker: `SEED_ADMIN_USER`/`SEED_ADMIN_PASSWORD` +
  `npm run db:seed -- --site=imprint --only=user`; `SESSION_SECRET` in
  `sites/imprint/.env.local`.
- **Fase 3, stap 5 af: de hele admin draait uit het package.** Ook
  gebruikersbeheer, relaties, default views en het modeloverzicht zijn nu
  schermen en actions in `@imprint/runtime-admin/admin-server`
  (`UsersScreen`, `RelationsScreen`, `ViewsScreen`, `ModelScreen`;
  `createUser`, `resetPassword`, `setRole`, `deleteUser`,
  `changeOwnPassword`, `saveRelations`). De site houdt alleen nog dunne
  routebestanden en wrappers; wat er nog in de site staat is de studio
  (Fase 4) en planning en wiki (Fase 5). Welke typen een default view hebben
  is een catalogusvlag (`viewable`); `viewTargetType` kent geen eigen
  typelijst meer. Geen zichtbaar verschil; 27 browsertests groen.
- **Fase 3, stap 5 (eerste helft): de kern van de admin draait uit het
  package.** Login, dashboard, lijst, itemeditor, historie en herstel zijn
  schermen in `@imprint/runtime-admin/admin-server` (`AdminGate`,
  `DashboardScreen`, `ListScreen`, `ItemEditScreen`, `HistoryScreen`) met de
  action-implementaties ernaast (`signIn`, `signOut`, `saveItem`,
  `deleteItem`, `restoreVersion`); alles krijgt de `AdminContext` als
  parameter. In de site blijven dunne routebestanden (samen 122 regels, was
  ~500) en één-regel `"use server"`-wrappers. Het admin-menu wordt gebouwd
  uit de contenttypecatalogus (`CONTENT_TYPES[type].menu`) plus de bijdragen
  van de site (`contributions`: planning, wiki, default views, model,
  relaties); de `AdminShell` zit in het package. Geen zichtbaar verschil; 27
  browsertests groen. Tweede helft volgt: gebruikers, relaties, menu's,
  thema's, modeloverzicht.
- **Fase 3, stap 4: admin-context en de generieke clientcomponenten naar het
  package.** Dialoog, `SchemaForm`, markdown-editor, loginformulier, menu-,
  thema-, gebruikers-, relatie- en itemeditor (~1.400 regels) staan nu in
  `@imprint/runtime-admin/admin` en krijgen hun server action als prop; de
  formulierschema's (`contentFormSchema`, `widgetFormSchemas`) in
  `@imprint/runtime-admin/forms`. Nieuw: `AdminContext`
  (`createAdminContext`): instantie, sessie, formulieren en admin-bijdragen in
  één object, door de site gebouwd in `src/lib/admin.ts`. Geen zichtbaar
  verschil in de admin; de 27 browsertests bewijzen dat.
- **Fase 3, stap 3: het poortje in AuthZEN-vorm, en publiek/beperkt op alle
  inhoud.** `access: public | restricted` op elk inhoudstype (oude wiki's met
  `visibility: members` blijven parseren als beperkt, geen migratie). Het
  poortje is asynchroon en spreekt AuthZEN (`permit()`, `inProcessPdp`,
  `guardReads()` in `content-core/src/access.ts`); de beslisser komt uit de
  instantie (`ImprintConfig.pdp`), nu de vaste regelset in het proces, straks
  de sidecar. `imprint.store` is de bewaakte bezoekerskijk: beperkte items
  vallen uit elke lijst, get, feed, API-antwoord en list-widget. Beperkte
  pagina's en wiki's staan onder `/members/<slug>` (dynamisch, per verzoek
  langs de PDP, anders 404); de statische route stuurt ernaartoe. Publieke
  pagina's blijven statisch. Lost ook de 500 op de members-wiki in productie
  op (cookies in een statische render). Vijf browsertests erbij. Wiki-editor:
  "Zichtbaarheid" heet nu "Toegang".
- **Ontwerp Fase 3: toegang per widget later** (besluit Mark). Stap 3
  handhaaft `publiek`/`beperkt` per pagina en item; een beperkte widget op een
  publieke pagina wordt een eigen stap daarna. De afweging (Partial
  Prerendering of laden in de browser) staat in §4.3 van het ontwerp.
- **`npm run db:copy-to-pg`**: eenmalige verhuizing van een MariaDB-database
  naar Postgres — alle rijen met id's, historie en wachtwoordhashes, in één
  transactie met controle rij voor rij (`--dry-run`, `--replace`). Leest de
  tijden als UTC, zoals drizzle ze schreef. Bedoeld voor MusicBrain; stappen
  in [docs/deploy-vps.md](docs/deploy-vps.md).
- **Fase 3, stap 2 af: browsertests voor de hele bewerkcyclus** — naast
  inloggen en lijsten nu ook: opslaan (en dat de publieke pagina meeverandert),
  een ongeldige waarde die geweigerd wordt, historie (nieuwste eerst, met
  auteur), herstel (een nieuwe versie; de historie blijft), een product
  aanmaken en verwijderen, en gebruikersbeheer (toevoegen, zwak wachtwoord en
  bezette naam geweigerd, rol wijzigen, je eigen adminrol niet afgeven,
  verwijderen; een editor ziet het beheer niet). 22 tests, groen tegen de
  productiebuild en tegen `next dev`. Getoetst: zonder de revalidatie na een
  save faalt de test.
- **Fase 3, stap 2 (eerste helft): browsertests van de admin** — Playwright in
  `sites/musicbrain/e2e/`, `npm run test:e2e`. De run maakt de wegwerpdatabase
  `imprint_e2e` leeg, seedt haar via de store, bouwt de site en test in
  Chromium: inloggen (fout wachtwoord, uitloggen, reader komt er niet in) en
  lijsten (producten, dashboardtellingen, 404 op onbekend type, menu per rol),
  plus een rooktest van de studio. Elke test faalt op een console-error.
  `npm run test:e2e:dev` draait dezelfde specs tegen `next dev` in een eigen
  map (`.next-e2e`, dus naast een draaiende dev-server): alleen daar meldt
  React hydration- en propfouten, zoals de twee die in september opdoken.
  Aparte CI-job met MariaDB-service. Nog te doen: opslaan, historie, herstel
  en gebruikersbeheer.
- **Tests draaien nu ook op Windows**: de testscripts van beide sites gebruikten
  bash-syntax en werden onder cmd.exe stil overgeslagen; de golden-HTML-tests
  struikelden bovendien over CRLF uit `core.autocrlf`. `npm test` draait nu
  overal alle suites.
- **Deploy op de VPS: één container-image per site** — `Dockerfile` in de
  root (build-arg `SITE`, Next `output: "standalone"` via `NEXT_OUTPUT`, dus
  lokale builds blijven ongewijzigd) en `deploy/vps/`: compose met één
  Postgres 17 (database + rol per imprint), `deploy.sh` (git pull/tag →
  migreren → bouwen → herstarten, plus `migrate`/`seed`/`user`), `backup.sh`
  (pg_dump + assets) en het Caddy-blok. De SSG-build leest de database via een
  BuildKit-secret; daarom bouwt de VPS zelf. Lokaal getest voor beide sites,
  MusicBrain daarbij voor het eerst op Postgres. De Imprint-site leest
  `ASSET_ROOT`/`ASSET_BASE_URL` nu ook uit de omgeving; `.gitattributes`
  houdt shell-scripts op LF. Runbook: [docs/deploy-vps.md](docs/deploy-vps.md).
- **Tijdreizen: drie lekken dicht** (ontwerp Fase 3 §8.4). In de
  as-of-preview reizen nu ook mee: de siteconfiguratie (naam, tagline,
  URL-aliassen; `getSiteConfig(opts)` in het storecontract), de thema-CSS in
  de root-layout en de default views (`_view/<type>`). Bestond de site op het
  gekozen moment nog niet, dan geeft de store de huidige siteconfiguratie,
  zodat de pagina (of de 404) blijft renderen. Publieke pagina's blijven
  statisch.
- **Fix: studio gaf een reeks "Only plain objects"-meldingen** — zod 4.4 hangt
  een verborgen `~standard`-object aan elk JSON-schema; de formulierschema's
  gaan nu als kale JSON naar de client (`admin-schemas.ts`).
- **Fix: hydration-melding op `<html>`** — het thema-script zet `data-theme`
  vóór de hydratie (bewust, tegen flitsen); React meldde dat in dev als
  mismatch zodra de browser een opgeslagen thema had. `<html>` heeft nu
  `suppressHydrationWarning`.
- **Lokale databases**: Postgres staat nu op poort **5434** (5433 botste met
  de regressietest van Omnium); beide containers starten vanzelf mee met
  Docker (`restart: unless-stopped`). `npm run test:db` is een Node-script en
  werkt daardoor ook op Windows. Wie al een `.env.local` met 5433 heeft: poort
  aanpassen en `npm run db:up` opnieuw draaien.
- **Fase 3, stap 1: de grond onder de gedeelde admin**. Drie kleine
  wijzigingen zonder zichtbaar gedrag voor MusicBrain:
  - *Gebruikers op Postgres*: het gebruikersbeheer is gesplitst in een
    gedeelde `UserStore` (regels: wachtwoordbeleid, laatste admin blijft
    admin) en per dialect vijf rij-operaties (`DbUserStore`, `PgUserStore`),
    bewezen gelijk door één contractsuite op beide databases.
    `openContentDatabase()` levert nu altijd users; `npm run user` en de seed
    werken op MariaDB en Postgres.
  - *Secrets via de config*: `SESSION_SECRET`, `INGEST_TOKEN`,
    `GITHUB_WEBHOOK_SECRET` en `PUBLISH_*` worden alleen nog in
    `imprint.config.ts` gelezen (`secrets`) en komen via de instantie bij de
    code; ontbreekt er een, dan faalt of zwijgt alleen de functie die hem
    nodig heeft, zoals voorheen.
  - *Contenttypecatalogus*: `CONTENT_TYPES` in `content-core` beschrijft wat
    het model kent (label; lijstbaar, bewerkbaar, via de API aan te leveren,
    op het dashboard); `contentTypes` in `imprint.config.ts` bepaalt welke een
    site gebruikt. De zeven losse typelijsten in admin-routes, server actions,
    dashboard, relatie-editor en `/api/content` zijn vervangen. Zichtbaar
    gevolg: de relatie-editor biedt nu alle actieve typen aan.
- **Ontwerp Fase 3**: `docs/design/fase-3-admin-toegang-tijdreizen.md` legt
  de besluiten vast voor de gedeelde admin (eigen admin, alleen ideeën lenen);
  rechten via het PxP-patroon met twee sidecar-PDP's, aan de voorkant en bij
  gegevenstoegang, binnen AuthZEN NL Gov en FTV; `publiek` of `beperkt` op
  alle content, waarbij publieke content zonder PDP werkt; een browsertest
  voor de admin-flows; formulieren en lijsten volgens Omnium; en de richting
  om het contentmodel te modelleren, er een bitemporeel register uit te
  genereren en daarnaar te migreren, met de voorwaarden die daarvoor nog in
  Omnium open staan. Verder het principe dat inhoud, vormgeving en
  configuratie samen door de tijd te reizen zijn, de gemeten tijdreislekken,
  een richting voor widgetversies, het stappenplan en de open vragen.
- **Fase 2 afgerond: de Imprint-site rendert pagina's uit de database
  (stap 5)**: `sites/imprint` heeft een catch-all-route die pagina's uit de
  contentstore toont (Postgres, of `content/` zonder database) via dezelfde
  engine-renderer als MusicBrain, met een eigen selectie van acht
  standaardwidgets. De huisstijl vult het tokencontract van de
  standaardwidgets met het Imprint-palet; de globale basisregels van de site
  staan nu in Tailwinds base-laag, zodat ze widget-utilities niet
  overschrijven. Een voorbeeldpagina `/techniek` staat in `content/` en in de
  lokale Postgres-database; een test bewaakt de widgetselectie en de
  weergave. MusicBrain ongewijzigd (routetabel identiek).
- **Standaardwidgets als bibliotheek (Fase 2, stap 4)**: de twintig widgets
  zonder domeinkennis (tekst, tabel, afbeelding, galerij, carrousel, album,
  kaart, kanban, hero, video, accordeon, scheiding, specs, posts, template,
  lijst, callout, embed, boomweergave, api) staan nu in het nieuwe package
  `@imprint/widgets-standard`, met schema's en viewers. MusicBrain stelt zijn
  catalogus samen uit die standaardwidgets en zijn tien domeinwidgets, in de
  vertrouwde volgorde; de studio toont exact dezelfde widgets, labels,
  versies en helpteksten (vastgepind in een test). `WidgetFrame` staat nu in
  de engine. Golden HTML en routetabel ongewijzigd; de CSS-dekkingstest ving
  onderweg een ontbrekende Tailwind-bron. Leaflet en mustache verhuisden als
  afhankelijkheid mee, zonder versiewijziging.
- **Viewers krijgen hun content aangereikt (Fase 2, stap 3)**: widget-viewers
  ontvangen een `WidgetContext` (`store`, `writableStore`, `readOptions`) in
  plaats van zelf `@/lib/content` en `next/headers` te importeren. De site
  bouwt die context per verzoek in `src/lib/widget-context.ts`; een lintregel
  verbiedt de oude imports in de viewer-graaf. `DefaultView` verhuisde daardoor
  ook naar `@imprint/runtime-admin`. Golden HTML, CSS en de routetabel
  (statisch/SSG/dynamisch) zijn ongewijzigd. De renderertests hebben geen
  experimentele module-mocks meer nodig.
- **Renderer naar de engine (Fase 2, stap 2)**: `PageRenderer`, `Widget`, de
  layouthelpers (`layoutRows`, `LAYOUT_PRESETS`) en `Markdown` staan nu in het
  nieuwe package `@imprint/runtime-admin`. De renderer kent geen concrete
  widgets meer; MusicBrain bindt hem in `src/components/page-renderer.tsx` aan
  zijn eigen viewers. Golden HTML en gegenereerde CSS zijn aantoonbaar
  ongewijzigd. Tailwind scant het engine-package en slaat de testmap over; een
  nieuwe test bewaakt dat elke gerenderde class CSS krijgt. De site-tests
  draaien met `tsconfig.test.json`, zodat JSX in engine-packages werkt.
- **Fix: `npm run release` hoogt alle workspaces op**: het script had een
  vaste lijst van drie `package.json`-bestanden, waardoor `extension-api` en
  de Imprint-site achterbleven. Het leest nu de `workspaces` uit de root.
- **Renderer vastgelegd vóór de verhuizing (Fase 2, stap 1)**: nieuwe
  karakterisatiesuite in `sites/musicbrain/test/render/` rendert de echte
  `PageRenderer`, alle 30 widget-viewers, `DefaultView` en `SiteChrome` naar
  HTML en vergelijkt met golden files (`UPDATE_GOLDEN=1` om bewust bij te
  werken). Store, `next/headers` en `fetch` worden in de test vervangen, dus
  geen database en geen netwerk nodig. Daarvoor kreeg `content-core` een
  `MemoryContentStore`: dezelfde bitemporal-light semantiek als MariaDB en
  Postgres, door dezelfde contractsuites gehaald. Tests draaien nu per
  workspace (`npm test` roept ze allemaal aan). Geen gedragswijziging.
- **Docs: overdracht bijgewerkt (16 september)** — `docs/overdracht.md` §0:
  MusicBrain is offline sinds 1 september (Quickhost heeft Node/Passenger
  uitgezet), er is een VPS (vps1.paratmos.nl, Omnium draait er al), verhuisplan
  voor MusicBrain in zes stappen, wat er sinds juli op `main` is gekomen, en
  Windows-specifieke aanwijzingen. §3 gemarkeerd als historie.
- **Composition root per site (Fase 1, opdracht C)**: nieuw package
  `@imprint/extension-api` met `defineImprint()`/`createImprint()`. Elke site
  beschrijft zichzelf in `imprint.config.ts` (id, backend-URL + contentmap,
  widgetcatalogus, sessiecookie, assets); `src/lib/content.ts` maakt daar de
  instantie van en `auth.ts`/`assets.ts` halen cookie, users en asset-store
  uit die instantie in plaats van uit losse modules en env-reads. MusicBrain
  en de Imprint-site starten nu vanuit hetzelfde configuratiecontract; gedrag
  ongewijzigd (cookienaam blijft `imprint_session`). `openContentDatabase()`
  levert nu ook de `DbUserStore` (MariaDB), zodat de seed geen tweede pool
  meer opent.
- **Docs: positionering** — `docs/positionering.md` zet Imprint naast Drupal
  en Payload: wat het wel en niet is, waar het iets eigens doet en waar het
  (nog) achterloopt. `docs/design/widget-standaarden.md` kreeg een vervolg
  over Payload-blocks als widgetbron (conclusie: niet zinvol; hergebruik komt
  uit generieke React-bibliotheken als client-eiland).
- **Docs: NL Design System** — `docs/design/nl-design-system.md` inventariseert
  wat Omnium al met NL Design System doet (Utrecht-CSS-klassen en tokens, geen
  React-imports) en hoe het in Imprint past: CSS op eigen markup vanwege
  server-components, een tokenbrug naar de Imprint-thema's en een `form`-widget
  voor S10 op de losgemaakte Omnium-renderer. Het backlogpunt
  "Formulier-renderer als widget" is in stappen opgesplitst.
- **Fix: koude compile van MusicBrain duurde minuten** — Tailwind v4 scande
  ook de `.glb`-3D-modellen en honderden SVG's in `public/` en `.assets/` op
  class-namen (>2 min en >10 GB per compile, Turbopack-timeouts in dev en
  build sinds de 3D-tab van juli). Twee `@source not`-regels in
  `globals.css` slaan die mappen over: de Tailwind-stap gaat van >120 s naar
  ~0,2 s.
- **Postgres als tweede databasebackend (opdracht B)**: de Imprint-productsite
  draait op Postgres (`DATABASE_URL=postgres://…`), MusicBrain ongewijzigd op
  MariaDB. De lees-/schrijfsemantiek van de databasestore is naar één
  abstracte `DbContentStoreBase` gebracht; `DbContentStore` (MariaDB) en het
  nieuwe `PgContentStore` (Postgres, `jsonb`, `timestamptz`) implementeren
  elk alleen zes rij-operaties. Eigen schema en migratiejournal per dialect
  (`db-schema.pg.ts`, `drizzle-pg/`, `drizzle.config.pg.ts`,
  `npm run db:generate:pg` / `db:migrate:pg`); `openContentDatabase(url)` in
  `@imprint/content-core/db` kiest de backend op het URL-schema, gebruikt door
  de composition root van de Imprint-site en door `db:seed`. `docker compose`
  heeft nu ook een Postgres 17-service (poort 5433, maakt `imprint_test` zelf
  aan). Beide backends draaien dezelfde lees- én schrijfcontractsuite
  (`npm run test:db`). Nog MariaDB-only: users/admin-login, backup, assets-gc.
- **Architectuurcontract en karakterisatietests (Fase 0)**:
  `docs/architecture.md` §0 legt de vier lagen vast — engine, bibliotheek,
  backend, site — met hun afhankelijkheidsregels (site → engine, nooit
  andersom; engine kent geen site-naam; backend alleen via `ContentStore`;
  tijd als leesparameter van het contract), de besluiten die zonder Mark
  genomen konden worden en de open vragen. Nieuw: `npm test` (Node's eigen
  testrunner via tsx, ook in CI) met een gedeelde `ContentStore`-contractsuite
  die tegen de file-store en — met `TEST_DATABASE_URL`, `npm run test:db` —
  tegen de MariaDB-store draait, plus tests voor de schrijfkant (versies,
  tijdreizen, tombstone, referentieweigering), het widget-model, relaties,
  itinerary, `layoutRows()`, de studio-ops en de exacte MusicBrain-
  widgetcatalogus. Gedrag is alleen vastgelegd, niet veranderd.
- **Opdrachtbrief voor het lostrekken van de engine**:
  `docs/design/opdracht-engine-bibliotheek-backend-site.md` vertaalt het
  revisievoorstel naar vier lagen — engine, bibliotheek (nieuw begrip),
  backend (nieuw als eigen laag, Postgres eerst, MariaDB blijft) en site — legt
  vast wat al besloten is, wat nog open staat, en geeft de eerste concrete
  opdracht (architectuurcontract + karakterisatietests, Postgres-spike, dan pas
  composition root).
- **Architectuurrevisie ontworpen**: `docs/design/engine-instance-plugin-architectuur.md`
  beschrijft uitgebreid hoe Imprint van de huidige, deels in MusicBrain
  ingebouwde motor naar gedeelde core/runtime/adminpackages en dunne
  site-instanties kan groeien. Het voorstel definieert widgets versus plugins,
  een veilig build-time extensionmodel, package- en deploymentgrenzen,
  teststrategie, zes migratiefasen en de nog te nemen besluiten.
- **Imprint heeft een eigen productsite en merkvoorstel**: `sites/imprint` is
  een tweede Next.js-workspace met een statische, responsieve productsite die
  het platform uitlegt en MusicBrain als praktijkvoorbeeld toont. Het
  toegepaste logo "Registerdruk" verbeeldt versiehistorie als twee verschoven
  afdrukken; "Colofon" en "Veelvoud" blijven als alternatieven zichtbaar en
  zijn samen met exporteerbare SVG's gedocumenteerd in `docs/design/brand.md`.
  Mogelijkheden, praktijk en merk hebben eigen routes in plaats van
  ankersecties; de homepage kreeg een rustigere kop en matrix zonder centrale
  lijn. De siteconfig gebruikt nu de `ContentStore` met een eigen MariaDB-
  database en eigen file-storefallback; pagina-inhoud en admin volgen later.
- **Documentatie heeft een publieke voordeur**: de hoofd-README legt nu eerst
  in gewone taal uit wat Imprint is, wat een team ermee kan en hoe MusicBrain
  het gebruikt. Een nieuw documentatieoverzicht biedt routes voor redacteuren,
  ontwikkelaars en ontwerpbeslissingen; ook de redacteurshandleiding en de
  MusicBrain-workspace verwijzen nieuwe lezers gericht door.
- **Lokale database bijpraten vanaf een draaiende site**:
  `node scripts/sync-from-live.mjs` haalt componenten + board-specs (en de
  assets waar ze naar wijzen) via de publieke read-API op en post ze op het
  doel via de ingest-API — strikt eenrichtingsverkeer (alleen GET's op de
  bron), identieke items worden overgeslagen en items die alleen lokaal
  bestaan blijven staan. Nodig als de KiCad-toolkit lokaal een release post
  die naar componentversies verwijst die alleen live bestaan (404 op
  `/components/<slug>`, missende 3D-tabs). `--dry` toont eerst wat er zou
  gebeuren.
- **Dev-server stoppen/herstarten zonder de terminal te zoeken**:
  `npm run dev:start|dev:stop|dev:restart|dev:status` (script
  `scripts/dev-server.mjs`, praat met de *poort* i.p.v. een proceshandle)
  plus dezelfde drie als VS Code-tasks. Handig na een `npm install` of een
  gewijzigde dependency; `npm run dev` blijft de gewone voorgrond-start.
- **Productpagina is nu écht bewerkbaar** (default views voorbij "geparkeerd"):
  vier subject-widgets — **Subject header** (eyebrow, naam + status, tagline,
  omschrijving), **Specs table**, **Product components** (met ingeklapte
  board-specs) en de **releases**-widget in product-modus (expliciet product
  of het subject; nieuwste eerst) — renderen via dezelfde gedeelde secties als
  de ingebouwde pagina (`product-sections.tsx`), dus een studio-view is per
  constructie identiek. `_view/product` wordt meegeseed en reproduceert de
  pagina 1-op-1; bewerken in Vormgeving → Default views verandert vanaf nu
  écht de productpagina's. Een view met een subjectheader bezit zijn eigen
  h1 (geen dubbele titel); subject-loze gallery's verdwijnen stil i.p.v.
  "No photos yet.".
- **Thema's proberen in de studio**: de canvas-chrome heeft nu de echte
  themaswitcher (alle thema's uit de store, dus ook nieuwe), klikbaar ondanks
  de verder inerte omlijsting. Let op: wisselen zet je eigen themavoorkeur,
  net als op de site.
- **Wiki-fundament + PEP** (stap 1–2 van design/wiki.md): drie nieuwe
  contenttypen — `wiki` (met `visibility: public|members`), `wiki-folder`
  (nestbaar via parent) en `wiki-page` (verplaatsen = folder-veld wijzigen)
  — met enforced relatieregels (page→folder→wiki) en volledig beheer in de
  admin (Content → Wiki, formulieren uit de zod-schema's, History werkt
  zoals overal). Autorisatie loopt nu door één centraal **PEP**
  (`authorize()`, lib/authorize.ts) met een inplugbaar
  `PolicyDecisionPoint`-interface (AuthZEN-snijvlak): vandaag de vaste
  regelset (`staticPdp`), later policies-als-content of een ODRL-gebaseerde
  policytaal — zonder dat call-sites veranderen. `canEdit()` is een dunne
  wrapper over het PEP geworden. Na deploy: `db:seed -- --only=relations`
  voor de nieuwe regels.
- **Wiki publiek** (stap 3): `/<wiki>/…` rendert de wiki met navigatieboom
  links en pagina rechts. URL's zijn `/<wiki>/<folderpad>/<pagina>`, maar
  opgelost wordt op de paginaslug — een verplaatste pagina breekt geen oude
  links. `visibility: members` loopt door het PEP en rendert dynamisch;
  publieke wiki's blijven cachebaar. Architectuur: §3d kreeg een
  mermaid-sequencediagram van de PEP→PDP-flow (het inplugbare
  AuthZEN-snijvlak).
- Admin: **eigen dialoogjes** i.p.v. de ouderwetse window.confirm/prompt —
  een popover in de huisstijl die opklapt bij je muis (waar je net
  klikte), met Enter/Escape, gevaar-variant in rood en een invoerveld voor
  vragen. Overal doorgevoerd: wiki-studio (nieuw/verwijder/publiceer),
  planbord-delete en de link-knop in de markdown-editor (met behoud van de
  tekstselectie).
- Wiki: **folder verwijderen cascadeert** (compositie — Wiki ◆— Folder ◆—
  Page): subfolders en pagina's gaan mee, met vooraf een waarschuwing die
  de echte aantallen noemt; alles tombstones, dus herstelbaar via History.
  De publiceer-knop verschijnt bovendien alleen nog waar publiceren is
  ingericht (PUBLISH_URL/PUBLISH_TOKEN) en toont het doel in het label —
  live heeft hem dus niet meer. Admin-rail kreeg een **?-Help-knop** naar
  de Help-wiki.
- Wiki-studio: **inline hernoemen** (dubbelklik op een boom-item; Enter/blur
  bewaart, Escape annuleert). Hernoemen wijzigt alléén de titel — de slug
  blijft stabiel, dus interne verwijzingen en URL's breken niet.
- Wiki: **Publiceer → live** — knop in de studio die de hele wiki (wiki →
  folders, ouders eerst → pagina's) naar de live content-API POST met het
  INGEST_TOKEN van het doel (`PUBLISH_URL`/`PUBLISH_TOKEN` in de lokale
  `.env.local`; zie .env.example). Nogmaals publiceren = nieuwe versies op
  live. De wiki-typen zijn daarvoor INGESTABLE geworden op de API.
- **Gedogfood**: de redacteurshandleiding leeft nu als **Help-wiki**
  (`/help`) — vier folders (Aan de slag, Content bewerken, Vormgeving,
  Gevorderd) met de secties als pagina's. `docs/handleiding.md` blijft
  voorlopig als reservekopie (met verwijzing bovenin).
- Wiki-studio: **volgorde slepen** — tijdens het slepen verschijnen
  invoeg-streepjes tussen pagina's en folders; droppen voegt in op die
  positie en hernummert de broertjes server-side (computeMove-stijl, zoals
  het planbord: alleen gewijzigde items krijgen een nieuwe versie).
  Cykel-bescherming zit ook client-side, dus onmogelijke posities lichten
  niet op.
- **Wiki-studio** (wiki.md §4b): /admin/wiki is nu een echt wiki-overzicht
  (aanmaken op titel; slug volgt) en /admin/wiki/[slug] de studio — boom
  links (slepen verplaatst: alleen het folder/parent-veld wijzigt, met
  cykel-bescherming), eigenschappen + markdown-editor rechts; niets
  geselecteerd = de wiki zelf. Slugs worden per wiki gescopet en uit de
  titel gegenereerd; folders verwijderen alleen als ze leeg zijn
  (tombstone, herstelbaar). Structuur → inhoud, links naar rechts —
  Marks leesrichting-principe.
- Wiki-fixes uit de eerste testronde: een met **lang=nl** aangemaakte wiki
  404'te (de lookup zocht hard op "en"; nu taal-tolerant tot echte
  meertaligheid er is), en in de **Visueel-tab** van markdown-velden in
  schema-formulieren sprong de focus steeds uit het schrijfvlak (het veld
  zat in een `<label>`, die elke klik doorstuurde naar de eerste knop).
  Ontwerp bijgewerkt met de **wiki-studio**-richting (boom links, inhoud
  rechts; slugs per wiki scopen) en een **publiceer-knop** (lokale wiki →
  live via bundle-POST op de content-API) — beide op de backlog.
- Docs: handleiding legt nu **vaste pagina's vs. content-pagina's** uit
  (welke routes code zijn en welke je in de studio bewerkt); nieuw
  ontwerpdoc **wiki + PBAC-lite-autorisatie** (docs/design/wiki.md) met
  bijbehorend backlog-item.
- **Meer doorklikbaar**: de "Latest release"-tegel op de home en de
  release-titels op `/releases` linken nu naar de release-detailpagina
  (`/releases/<project>-<versie>`); het "Try it before it exists"-blok op de
  home is een link naar `/editor`. Explore-testpagina verwijderd (uit het menu
  + seed geparkeerd naar `content/_parked/`).
- **Editor-landingspagina** (`/editor`, eis A1): hero + scope-divider + specs +
  CTA naar de live MusicBrain browser-editor/simulator op
  `editor.musicbrain.nl` (aparte statische Vite-SPA, eigen repo/deploy). "Editor"
  toegevoegd aan het hoofdmenu.
- Productpagina: releases staan nu **nieuwste eerst** (de lijst ging via
  `listItems` en was ongesorteerd; `/releases` en de widget waren dat al).
- **"Open brain"-copy & branding**: de mockup-teksten overgenomen — verhalend
  vanuit de gebruiker ("they forget…") in hero en product-taglines; nieuw
  `audience`-veld op Product ("for modular synths" als kapiteel-regel op
  kaarten en productpagina); patch-brain-logo in de header met de klemtoon op
  **Brain** (accent) en meer lucht rond de naam; site-tagline nu "The open
  brain for your analog rig"; GitHub uit de hoofdnavigatie naar de footer
  (samen met Discord); "Try it before it exists" / "Open, top to
  bottom"-blokken op de home. **Synapse geparkeerd** (seed naar
  `content/_parked/`, tombstone in de DB — herstelbaar via History).
  Fijnslijperij na review: nieuw `motto`-veld op Site ("open hardware ·
  est. NL" onder de wordmark; de tagline blijft voor SEO/feed), logo en
  naam groter in de header, "Meet the family"-knop weg (de familie staat er
  direct onder), en het Amber-thema draagt nu de mockup-fontstacks (Segoe
  UI-systeemstack + Cascadia/JetBrains Mono) via de bestaande
  thema-fontvelden. **Amber is nu het default-thema**: de
  `:root`-tokens in `globals.css` dragen het "open brain"-palet en de
  systeemfont-stacks (volgorde in de switcher: Amber, Dark, Light, Neon;
  Dark en Light behouden Geist via hun eigen fontvelden). Fonts lopen nu
  via een `--sans`/`--mono`-indirectie zodat thema-fontwissels ook
  Tailwinds `font-mono`-utilities raken (voorheen bleven die op Geist
  Mono staan).
- **"Open brain"-designpass** naar het eerder ontworpen MusicBrain-artifact:
  nieuw **Amber-thema** (blauwzwart + amber, cyaan als tweede accent),
  optioneel `accent2`-token in het thema-schema (leeg = valt terug op
  accent), achtergrondtextuur (dot-grid + gloed) afgeleid van de
  thematokens, mono-eyebrows als sectielabels, krappere hoekradius,
  tagline in de header en mono-statusbadges. Widgets: nieuwe **Specs
  strip** (kerncijfers in mono), **Divider-stijl "scope"**
  (oscilloscoop-pulslijn in accent 2) en een vettere **Hero** met
  `*accentwoord*`-markering en een "open" variant zonder paneel.
- Planning-bord: een bord is nu **verwijderbaar** (Delete board op de
  bordpagina — met bevestiging; tombstonet ook de kaarten, herstelbaar via
  History). Nieuwe/bewerkte/verwijderde kaarten verschijnen **direct** (geen
  refresh meer nodig). Een component kiezen **vult een lege kaart-body**
  automatisch met een link naar dat component.
- **Admin met activity-rail** (VS Code-stijl): de lange bovenbalk is vervangen
  door een smalle icon-rail links met vijf werkgebieden — **Overzicht**,
  **Content** (Pages · catalogus · Planning), **Vormgeving** (menus, thema's,
  default views), **Model & config** (content model, relations, site) en
  **Beheer** (users, admin-only). Een secundair paneel toont de items van het
  actieve gebied; het gebied volgt de route. Onderin de rail: bekijk site,
  account en afmelden.
- **Content-model-pagina** in de admin (`/admin/model`): een read-only
  overzicht van alle contenttypen met hun velden (type, verplicht, enum/
  patroon) en de relatieregels — dezelfde bron als `/api/meta`. De types
  zitten in code (zod), dus deze pagina toont, bewerkt niet.
- Seed: `--only=<type>` matcht nu ook enkelvoud consequent (o.a.
  `--only=relations` laadt de relatieregels; die matchte eerder niet).
- **Planning-borden** (kanban als content): twee nieuwe contenttypen —
  `planning` (het bord: hoort bij een product, definieert de fasen) en
  `planning-item` (de kaart: titel, fase, eigenaar-gebruiker, rich-text-body,
  optionele component-link). In de admin (`/admin/planning`) sleep je kaarten
  tussen fasen en klik je ze open om te bewerken; **elke verplaatsing is een
  nieuwe versie**, dus een bord bewaart de volledige geschiedenis van hoe werk
  door de fasen liep (en time-travel toont het bord op elke datum). De
  `planning`-widget toont het bord op de site.
- **Planning-widget als generieke view**: naast bord-modus (planning-items)
  kan dezelfde widget elk contenttype als bord tonen — een aanwijsbaar
  fase-, eigenaar- en titelveld, met de fasen op de widget geconfigureerd.
  Zo rendert hij bv. `component`en gegroepeerd op hun nieuwe (optionele)
  `phase`-veld, dat een project via de API bijwerkt. Generieke modus is
  read-only (verschuiven gaat via het eigen beheer/de API van dat type).
- **GitHub release-webhook** (W2/S7): `POST /api/webhooks/github` maakt van
  elke gepubliceerde GitHub-release een release-item (HMAC-signature-check,
  `GITHUB_WEBHOOK_SECRET`; mapping repo→project/product in de site-config
  onder `releaseSources`; onbekende repos worden genegeerd). Edits
  superseden bitemporaal.
- **RSS-feed** voor de devlog op `/feed.xml` (W6-rest), aangekondigd via
  `rel=alternate`.
- **`GET /api/meta?format=v3`**: het contentmodel als genest **V3Model**
  (het metamodelformaat van het bitemporal/Omnium-project), zodat de
  formuliereditor/ModelPicker daar direct de projectboom uit kan opbouwen.
  Live afgeleid uit de zod-schema's; relatieregels worden V3-relaties (met
  velden óp de relatie, zoals de versie op Release↔Component), zod-enums
  centrale enums, en patronen/veldnamen de datatypes Slug, Versienummer,
  Markdown (richtext), Kleur, AssetUrl (media) en Json. Spec + mapping in
  docs/design/v3-metamodel-spec.md.
- **`GET /api/meta`**: het contentmodel machine-leesbaar — JSON Schema
  (2020-12) per contenttype uit dezelfde zod-schema's die de content
  valideren, plus de actieve relatieregels als referentietypen en de
  afgeleide itinerary. Datakant voor de metamodel-gedreven formuliereditor
  uit het bitemporal/Omnium-spoor.
- **`npm run backup`**: DB (volledige bitemporale historie + users) en
  assets in één gedateerde backup, Node-only (Plesk-Scheduled-Task-klaar),
  retentie 14; zie docs/backups.md.
- **`npm run assets:gc`**: ruimt asset-wezen op (bestanden zonder énkele
  verwijzing in de hele historie); dry-run default, jonger dan een dag
  blijft staan.
- **Time travel compleet**: ook widgets die zelf content ophalen (posts,
  list, releases, downloads, boardspec, itinerary, products) volgen nu de
  as-of-preview.

## [0.10.2] - 2026-07-17
- 3D-tab: het 3D-vlak neemt nu de vorm van het bord aan (vierkantig bord →
  vierkanter vlak, lang bord → breed vlak; verhouding op een wrapper, want
  model-viewers interne styling won van `aspect-ratio` op het element zelf —
  dáárom was het vlak ~5:1) en de camera-afstand rekent met perspectief
  (near-face-fit: op bordschaal-afstand loomt de voorrand anders het kader
  uit). Screenshot-geverifieerd op brain (vierkantig), busboard (breed) en
  jack8 (lang): alle drie vullend én binnen kader.

## [0.10.1] - 2026-07-17
- 3D-tab: het bord vult nu de beginstand. De camera-afstand wordt bij het
  laden berekend uit de echte modelafmetingen (model-viewers %-framing kadert
  op de omsluitende bol — bij een plat bord dus veel te ver weg), en de lange
  as van het bord ligt horizontaal in het (16:9-)beeld. Geverifieerd met
  screenshots op busboard (breed), jack8 (lang/smal) en gswitch-loop8sh.

## [0.10.0] - 2026-07-17
- **3D-tab op bordweergaves** (MMB-request): een board-spec kan een GLB-model
  meesturen (`assets.model3d`, versioned zoals de renders, of `view3d.src`);
  de bordweergave krijgt dan naast Overview/Interactive een **3D**-knop —
  vrij draaien/zoomen via een zelf-gehoste `<model-viewer>`. Dubbel lazy: de
  viewer-bundel én de GLB laden pas bij de eerste klik; tot die tijd staat de
  poster (`view3d.poster`, anders de render). Specs zonder model veranderen
  niet.
- **Component-soort `kind`** (MMB-FR): open stringveld op component (default
  `board`) en optioneel per spec; de versiekop op component- en productpagina
  volgt het ("Software v0.5.48" i.p.v. "Board …" voor de browser-editors).
  Bestaande content ongewijzigd — geen migratie.
- **Time travel (as-of-preview)**: op het admin-dashboard kies je een moment
  en bladert de publieke site zoals hij tóen was (of, met geplande content,
  wordt) — banner + Exit bovenaan, alleen zichtbaar in je eigen browser.
  Onder water reist `DbContentStore.currentRows` nu op beide bitemporale
  assen (tx- én valid-time), dus verleden-previews tonen echt de oude
  versies. Bekende beperking: widgets die zelf content ophalen kijken nog
  naar "nu".
- **Componentpagina toont de gepinde versie prominent** (MMB-vraag 4): de
  versie die de nieuwste release pint (stable weegt zwaarder dan beta/dev) is
  de hoofdweergave met een "pinned by"-badge; overige versies ingeklapt onder
  "Other versions". Zonder release-pins blijft de vlakke lijst.
- **/boards**: index van alle board-specs (kaarten met render, component,
  versie), tot nu toe alleen via hun component bereikbaar.
- **CI**: GitHub Actions draait typecheck + lint + build (file-store, geen
  database) bij elke push en PR.
- Ontwerpnotities toegevoegd: meertaligheid-beheer (docs/design/
  meertaligheid.md) en de embedded editor-demo W9 (docs/design/
  editor-demo.md).
- **URL-aliases** per contenttype (MMB-vraag 1): `aliases` in de site-config
  (bijv. `{"hw": "components"}`) redirect `/hw/adc8` permanent naar
  `/components/adc8` — voor de silk-opdruk `musicbrain.nl/hw/<naam>` op de
  borden. Beheerbaar via /admin → Site.
- Productpagina toont bij releases nu ook het **project** (MMB-vraag 3):
  twee projecten met hetzelfde versienummer zijn niet langer onleesbaar.
- Ingest-response meldt **`pinned_by`** (MMB-vraag 6): welke releases de
  zojuist gepubliceerde componentversie pinnen, met een waarschuwing als dat
  er nul zijn (dan verschijnt hij nergens op productpagina's).
- MMB-testcase "oude releases blijven benaderbaar" als herhaalbaar script:
  `npm run testcase:bitemporal -- <url> <component>@<versie>`.
- Write-API kan nu **terugtrekken**: `DELETE /api/content/<type>/<slug>`
  (Bearer-token) zet een bitemporale tombstone — het item verdwijnt direct
  uit alle publieke lijsten, de historie blijft en is via admin History →
  Restore terug te halen. Voor het MMB-scenario "verkeerd genummerde release"
  (terugtrekken + onder de juiste slug opnieuw posten); recept in de
  ingest-gids.
- `npm run db:seed -- --only=<types>` seedt een subset (bijv. `--only=themes`
  om de thema's aan een bestaande database toe te voegen zonder bewerkte
  content te overschrijven).
- `npm run smoke -- <url>`: read-only post-deploy-check (home, admin, API,
  write-API-dicht, thema's) — voor na elke Plesk-update.

## [0.9.0] - 2026-07-16
- **Gebruikersbeheer**: `/admin/users` — admins voegen gebruikers toe, wijzigen
  rollen, resetten wachtwoorden (gegenereerd, één keer getoond) en verwijderen
  accounts; iedereen die is ingelogd wijzigt er zijn eigen wachtwoord (huidige
  vereist). De laatste admin kan zichzelf niet degraderen of verwijderen.
  Buitengesloten? `npm run user -- passwd <naam>` op de server is de weg terug
  — een reset-mail is er bewust niet; `npm run user` doet ook
  list/add/role/delete. Wachtwoordregels en hashing
  staan nu één keer in `content-core` (`passwords.ts` + `DbUserStore`), gedeeld
  door admin, seed en CLI. Let op: een sessiecookie blijft na een reset tot 12u
  geldig in een browser die al openstond.
- **Theming**: een thema is nu content (`type: "theme"`, kleurtokens + fonts),
  bewerkbaar in de admin met kleurpickers en live palet-preview. De site
  rendert thema's als CSS-vars op `[data-theme]`; een gebruikers-switcher in
  de header (IDE-stijl) wisselt direct en onthoudt de keuze (no-flash script).
  Meegeleverd: **dark, light en neon**. Zie architecture.md §3c.
- Zes nieuwe widgets: **hero** (kop + CTA), **video** (YouTube/Vimeo
  privacy-embed of bestand), **accordion**/FAQ (zonder JS), **divider**,
  **downloads** (release-downloads met versie + checksum, W7) en **posts**
  (devlog-feed, W6-deel).
- Lightroom-shares in de `album`-widget werken nu écht: de provider loopt de
  publieke share-API af (space → resources → album → renditions) en toont de
  volledige fotoset i.p.v. alleen een linkkaart. Geverifieerd met een echte
  share (11 foto's).
- Map-editor: coördinaten met decimalen zijn nu gewoon te typen (punt of
  komma); de controlled input at voorheen de punt op bij elke toetsaanslag.
- Carousel toont de hele foto (object-contain, letterboxed) i.p.v. een
  bijgesneden doorsnede.

## [0.8.0] - 2026-07-14
- Changelog + release-ritueel: `npm run release -- <versie>` (bumpt versies,
  verplaatst changelog-notities, commit + tag); zie `docs/releasing.md`.
- README: expliciete "Lokaal draaien (from scratch)"-sectie met vereisten
  (Node ≥ 20, draaiende Docker), de twee env-bestanden en de db:up → migrate →
  seed-volgorde uitgelegd.
- Db-container krijgt een healthcheck en `db:up` gebruikt `--wait`, zodat
  `db:migrate` er direct achteraan kan zonder opstart-race.
- Backlog (`docs/backlog.md`): open punten uit de README, de requirements en de
  bouwsessies op één plek.
- Zes nieuwe widgets: **gallery** (fotoraster met lightbox, kan de media van de
  pagina-subject meenemen), **carousel** (met auto-advance), **album** (view op
  een externe foto-repo: JSON-API of een Lightroom-share als best-effort/link-
  kaart), **map** (interactieve OpenStreetMap/Leaflet met markers en markdown-
  popups), **kanban** (kolommen met kaarten) en **itinerary** (de reis van
  componenten door de releases van een product).
- Custom editors voor de nieuwe widgets: fotorijen (gallery/carousel), markers
  (map) en een bord-editor (kanban, kaarten verplaatsen met pijltjes).
- Productpagina toont `product.media` als galerij (W3-foto's).

## [0.7.1] - 2026-07-14
- Asset-bestandsnamen krijgen een content-hash (`render-top.<sha8>.png`), zodat
  her-publiceren met nieuwe bytes een nieuwe URL geeft — de lange
  `immutable`-cache blijft correct én toont verse renders.
- Engine-versietags (v0.1.0–v0.7.0) retroactief gezet; package-versies
  gelijkgetrokken met de git-tags.

## [0.7.0] - 2026-07-14
- Navigatie: per-type pagina's (`/products`, `/components`, `/releases`) die het
  item als subject renderen; de keten product → release → component → board is
  klikbaar (en terug via "Used in" op de componentpagina).
- `template`-widget (Mustache merge fields) en `list`-widget (volgt de
  content-graaf) — de bouwstenen voor default-views.
- Studio-bewerkbare default-views per contenttype (`_view/<type>`-pagina's) met
  een "preview als"-keuze; hand-gecodeerde weergave blijft de fallback.
- Hybride board-view (statisch overzicht ↔ interactieve hotspots) met
  inklapbare connectors/pinouts.

## [0.6.0] - 2026-07-13
- `board-spec` end-to-end: eigen contenttype (connectors, nets, assets,
  secties), per ComponentVersion; multipart-ingest met de **AssetStore**
  (file-backend, MinIO/S3-klaar) en serveerroute; `BoardSpecView` +
  `boardspec`-widget; afleiding van een board-widget uit de spec.
- MMB-ingest-handleiding voor de consument.

## [0.5.0] - 2026-07-13
- Product/component/release-domein: componenten als herbruikbaar contenttype,
  releases met component-versies, afgeleide component-itinerary.
- Write-API voor product-projecten (token-geauth POST, los + bundle).
- Referentie-integriteit tussen contenttypen met een beheerscherm.
- `VersionNumber` als zelf-validerend datatype; widget-versie + help in het
  contract; inline-code in de editor.

## [0.4.0] - 2026-07-13
- Read-only content-API over dezelfde ContentStore.
- Widgetbibliotheek uitgebreid (table met grid-editor, image, callout/CTA,
  embed, board-annotations) en markdown-editor met live preview.
- Sticky studio-sidebar.

## [0.3.0] - 2026-07-12
- WYSIWYG-achtige studio: het canvas ís de pagina (echte viewers, echte
  omlijsting), sidebar per widget, serverside draft met direct effect.
- Vakken-layout (Pleio-stijl): rijen → cellen → widgets.
- Menu-editor.

## [0.2.0] - 2026-07-07
- v1: MariaDB met bitemporal-light opslag (versiehistorie + rollback),
  admin-UI met widget-composer, formulieren uit de zod-schema's, Plesk-deploy
  (Passenger `server.js`), drizzle-migraties en seed.

## [0.1.0] - 2026-07-07
- v0: de eerste echte motor — content-in, statische site-uit, met het
  zod-gevalideerde contentmodel, de `ContentStore`-interface (file-backed) en
  composeerbare widget-pagina's. Eerste imprint: MusicBrain.
