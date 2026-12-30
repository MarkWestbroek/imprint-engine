# Imprint — handleiding voor redacteuren

> Deze handleiding staat online op **https://help.imprint-engine.nl**, met
> een pagina per hoofdstuk en een zoekvak. De bron is dit bestand
> (`docs/handleiding.md` in git): wat hier staat, verschijnt daar bij de
> volgende uitrol.

Imprint is de publicatiemotor achter MusicBrain, imprint-engine.nl en de andere
sites onder "Per site". Als redacteur beheer je er de inhoud, structuur en vormgeving
van een site mee zonder in de code te werken. Je bouwt pagina's met widgets,
beheert productinformatie en wiki's, plant publicaties en kunt altijd naar een
eerdere versie terug.

Deze handleiding legt uit wat je in de beheeromgeving kunt doen. Zoek je de
techniek achter Imprint, lees dan de [architectuur](architecture.md). Een kaart
van alle documenten staat in het [documentatieoverzicht](README.md).

Elke site heeft haar eigen beheeromgeving op `/admin` (bijvoorbeeld
**https://musicbrain.nl/admin**); de knop **Help** daar opent deze handleiding.
Wil je eerst rondkijken zonder account, probeer dan de demo op
**https://demo.imprint-engine.nl/probeer**.

## Beginnen

Voor dagelijks redactiewerk is dit de kortste route:

1. Log in op `/admin`.
2. Open **Content** om bestaande inhoud te bewerken of nieuwe inhoud te maken.
3. Open bij een pagina **Edit** om die in de visuele studio samen te stellen.
4. Gebruik **History** als je een eerdere versie wilt bekijken of herstellen.

De rest van deze handleiding begint bij accounts en de indeling van de admin,
en behandelt daarna pagina's, contenttypen, planning, wiki's en vormgeving.

## Inloggen & account

De admin is dezelfde voor elke Imprint-site: wat hieronder staat geldt voor
MusicBrain én voor de Imprint-site (imprint-engine.nl). Verschillen per site
zitten in de menu-inhoud (welke contenttypen actief zijn) en in de schermen
die een site zelf toevoegt (MusicBrain: planning en wiki) en in de widgets
die de studio aanbiedt (elke site kiest zijn eigen set).

- **/admin** — log in met je gebruikersnaam en wachtwoord.
- Je wachtwoord wijzig je onder **Users** (of via je naam rechtsboven).
  Iedereen ziet daar zijn eigen account; admins beheren alle accounts.
- Rollen: **admin** (alles, incl. gebruikersbeheer), **editor** (content
  bewerken), **reader** (alleen kijken — geen schrijfrechten).

### Gebruikers beheren (admins)

Onder **Users** voeg je accounts toe, wijzig je rollen, reset je wachtwoorden
en verwijder je accounts. Een reset geeft een gegenereerd wachtwoord dat
**één keer** wordt getoond: kopieer het meteen en geef het door — de eigenaar
vervangt het daarna zelf. Nieuwe gebruiker toevoegen zonder wachtwoord te
bedenken? Laat het veld leeg, dan wordt er ook een gegenereerd.

Twee dingen die je niet kunt (met opzet): jezelf de admin-rol afnemen, en de
laatste admin degraderen of verwijderen. Anders zou niemand er nog bij kunnen.

Let op: uitloggen werkt niet op afstand. Wie al ingelogd was in een andere
browser blijft daar na een reset, rolwijziging of verwijdering nog tot **12
uur** binnen — zolang loopt een sessie door. Meestal geen punt. Moet iemand er
**nu** uit, dan is er één knop die dat afdwingt: het `SESSION_SECRET` op de
server vervangen en de app herstarten. Dat verloopt in één klap alle sessies
van iedereen (jij moet dus ook opnieuw inloggen) — zie
[README](../README.md#wachtwoord-kwijt).

### API-tokens (voor programma's buiten de admin)

Een programma zoals de patch-editor van MusicBrain zet bestanden in de
beeldbibliotheek met een **API-token**. Je maakt er een onder je account
(het poppetje onderin de balk → *API tokens*):

- geef hem een naam (bv. *patch editor*), vink aan wat hij mag (**upload
  media**, **list media**) en kies hoe lang hij geldig is;
- de token verschijnt **één keer** — kopieer hem meteen en plak hem in het
  programma; daarna zie je alleen nog het begin ervan;
- een token werkt als jij (met je huidige rol), maar alleen voor wat je
  aanvinkte. Behandel hem als een wachtwoord;
- **Revoke** zet hem direct buiten werking; *Last used* laat zien of en
  wanneer hij gebruikt wordt.

### Wachtwoord kwijt

Voor beheerders is er bewust **geen "wachtwoord vergeten"-mail**: die route
zou een publiek reset-endpoint toevoegen voor een handvol gebruikers.

- **Ben je editor of reader?** Vraag een admin om een reset.
- **Ben je de (enige) admin?** Dan kom je er niet in via het scherm — dat
  vereist nu juist dat je ingelogd bent. De weg terug loopt over de server:
  `npm run user -- passwd <naam>` print een nieuw wachtwoord. Het hoe (ook op
  de server) staat onder **"Wachtwoord kwijt"** in de
  [README](../README.md#wachtwoord-kwijt). Daarna inloggen en bij **Users →
  Change my password** zelf iets kiezen.

Praktischer nog: bewaar het in een wachtwoordmanager, dan hoeft dit nooit.

## De admin in het kort

Links staat een **activiteitenbalk** (zoals in VS Code): vijf werkgebieden,
elk met een eigen icoon. Klik een icoon en het paneel ernaast toont de items:

- **Overzicht** — het dashboard (tellingen, Extensions: de actieve plugins, Time travel).
- **Content** — je dagelijkse werk: Pages, Media (de beeldbibliotheek), de
  catalogus (Products, Components, Board specs, Releases) en Planning.
- **Vormgeving** — Menus, Themes, Default views.
- **Model & config** — Content model (read-only), Relations, Site.
- **Beheer** — Users (alleen voor admins).

Onderin de balk: de site bekijken, je account (naam · rol → wachtwoord) en
afmelden. Het paneel met items klapt in met « (of een klik op het actieve
icoon in de balk) en komt terug met een klik op dat icoon — handig in de
studio, die dan de volle breedte krijgt. De browser onthoudt je keuze.

## Het belangrijkste principe: niets is ooit weg

Elke keer dat je opslaat ontstaat een **nieuwe versie**; de oude blijft
bestaan. Bij elk item vind je **History**: alle versies, met per versie wie en
wanneer, en een **Restore**-knop. Terugrollen is dus altijd veilig.

Onder **Validity** kun je publicatie plannen: "geldig vanaf" (verschijnt dan
pas op de site) en "geldig tot".

De lijsten tonen onder **Saved** wanneer de versie is opgeslagen en onder **By**
door wie, voor de taal die je bovenin hebt gekozen. Heb je een eigen "geldig
vanaf" opgegeven, dan staat die er klein onder.

**Tijden in de admin** staan in de tijd van je eigen computer of telefoon:
wie in Sofia werkt ziet Bulgaarse tijd, wie in Utrecht werkt Nederlandse.
Dat geldt voor de lijsten, de geschiedenis, de meldingen bij vertalingen, de
bestellingen en voor wat je bij *Validity* invult. Houd de muis boven een
tijd om te zien welke tijdzone het is. Staat er even **UTC** achter, dan is
de pagina nog aan het laden.

### Tijdreizen: de site zien zoals hij wás (of wordt)

Op het admin-dashboard staat **Time travel**: kies een moment en een
startpagina en klik **Preview**. Je bladert dan door de publieke site zoals
hij er op dat moment uitzag — oude productteksten, verdwenen releases,
ge-restorede content, alles zoals toen. Ook het menu, de thema's, de
sitenaam en de standaardweergaven (Default views) zijn die van dat moment.
Kies je een moment in de toekomst,
dan zie je geplande content (Validity) alvast staan.

Een balk bovenaan de site markeert de preview; alleen jouw browser ziet hem.
Klaar? **Exit preview** in de balk zet je terug in het nu. Gewone bezoekers
merken hier niets van.

## Contenttypen

| type | wat het is |
|---|---|
| **Pages** | vrije pagina's — bewerk je in de studio (zie onder) |
| **Products** | producten met specs, status, foto's en componenten. Het veld **icon** is het lijnicoontje boven de productkaart op de home en boven de kop van de productpagina: kies een SVG uit de bibliotheek of vul een pad in (MusicBrain: `/icons/products/cortex.svg`). Leeg = geen icoon. Met **iconLight** geef je dezelfde tekening voor een lichte achtergrond; de site kiest per thema zelf, op de achtergrondkleur van het thema (niet op de naam). Zonder iconLight staat het gewone icoon op elk thema |
| **Components** | herbruikbare bouwblokken (één component kan in meerdere producten zitten); kunnen nesten. Het veld **kind** (board, software, …) bepaalt de versiekop op de site |
| **Board specs** | machinaal gegenereerde borddocumentatie (komt binnen via de hardware-toolkit). Met een 3D-model erbij krijgt het bord een **3D**-knop: vrij draaien en zoomen; het model laadt pas als een bezoeker erop klikt |
| **Releases** | uitgaves van een product, met per component de meegeleverde versie |
| **Planning** | kanban-borden: kaarten die je tussen fasen sleept (zie onder) |
| **Menus** | navigatiemenu's (het "main"-menu stuurt de header) |
| **Themes** | kleurenschema's van de site (zie Thema's) |
| **Wikis** | op zichzelf staande informatiebundels (Wiki → Folders → Wiki pages); een pagina verplaatsen = het folder-veld wijzigen (links breken daardoor niet). De wiki leeft op de site onder zijn eigen slug (`/help/…`) met een navigatieboom links; met **Toegang: beperkt** is hij alleen voor ingelogde gebruikers (zie Publiek en beperkt) |

Goed om te weten over de weergave op de site: de **componentpagina** toont de
versie die door de nieuwste release wordt gepind (stable weegt zwaarder dan
beta/dev) als hoofdweergave, met de overige versies ingeklapt onder "Other
versions"; zonder release-pin staan alle versies gewoon onder elkaar. Alle
borden samen staan op **/boards**.

De formulieren volgen automatisch de contentregels; ongeldige invoer wordt bij
het opslaan geweigerd met een duidelijke melding. Verwijzingen tussen content
(bijv. een release die naar een component wijst) worden gecontroleerd — je
kunt niet naar iets verwijzen dat niet bestaat (instelbaar onder **Relations**).

## Publiek en beperkt

Elk inhoudsitem (pagina, product, component, release, planningkaart, wiki,
wikipagina) heeft een veld **access**: `public` of `restricted`. Publiek is
de standaard en verandert niets. Beperkt betekent: bezoekers zien het item
nergens — niet op de site, niet in lijsten, niet in de API — en wie ingelogd
is (ook met de rol reader) ziet het wel.

- Een beperkte **pagina** staat op de site onder `/members/<slug>`; de
  gewone URL stuurt daarheen door. Zet je hem weer op publiek, dan staat hij
  terug op zijn eigen URL.
- Beperkte **producten, componenten en releases** verdwijnen voorlopig uit
  de publieke site; een ledenweergave daarvan komt later.
- Inloggen als lezer gaat nu nog via `/admin`: je komt daar niet verder
  (readers mogen niet bewerken), maar je bent wel ingelogd en kunt daarna
  `/members/…` bekijken. Een nette inlogpagina voor leden staat op de lijst.

## Vaste pagina's vs. content-pagina's

Niet elke pagina op de site is in de admin te bewerken — en dat is bewust.
Er zijn twee soorten:

### Content-pagina's (bewerk je in de studio)

Alles onder **Pages**: `/editor`, `/about`, `/planning`, de devlog-posts, en
elke pagina die je zelf aanmaakt. Deze zijn gecomponeerd uit widgets en/of
markdown en verschijnen in de pagina-lijst van de admin.

### Vaste pagina's (weergaven, in code)

De home (`/`), **`/releases`**, `/products/…`, `/components/…` en `/boards`
zijn hand-gebouwde weergaven ("views") in de code van de site. Ze tonen
content úit de database — de releases, producten en componenten die je in de
admin beheert — maar hun **opmaak en indeling** liggen in code vast. Je ziet
ze dus niet in de pagina-lijst.

Vuistregel: **de inhoud is van jou** (releases komen bijv. automatisch
binnen via GitHub en zijn in de admin te bewerken), **de weergave is van de
site**. Wil je de indeling van zo'n vaste pagina anders, dan is dat een
code-wijziging — geen redactie. Voor product-, component- en releasepagina's
bestaat wel een tussenweg: onder **Default views** kun je per contenttype de
standaardweergave vervangen door een zelf gecomponeerde paginasjabloon.

## Pagina's maken in de studio

**Pages → Edit** (of **+ New page**) opent de studio: links de instellingen,
rechts het canvas — en het canvas ís de pagina, zoals hij er echt uit komt te
zien, inclusief header en footer.

- **Rijen en vakken**: "+"-balken tussen rijen voegen een rij toe; de smalle
  "+"-stroken links/rechts van een rij voegen een vak toe. Vakbreedte regel je
  met −/+ (verhoudingen: een vak van 2 naast een vak van 1 = ⅔ + ⅓).
- **Widgets**: "+ Add widget" in een vak opent de catalogus. Klik op een
  geplaatste widget en zijn instellingen verschijnen links — wijzigingen zie
  je direct in het canvas. Verplaatsen kan met de pijltjes in de sidebar
  (↑↓ binnen het vak, ◀▶ naar het buurvak).
- **Ruimte**: met « bovenin het instellingenpaneel klap je het in, zodat het
  canvas de volle breedte krijgt en de pagina eruitziet zoals op de site;
  » (of een klik op een widget) haalt het terug. **View page ↗** in de
  bovenbalk opent de opgeslagen pagina op de site in een nieuw tabblad.
- **Opslaan**: je werkt in een concept; pas **Save** zet het live (als nieuwe
  versie). **Undo changes** gooit het concept weg. Een blok dat je hebt
  toegevoegd maar nooit hebt ingevuld ("… needs configuration") wordt bij het
  opslaan weggelaten; een blok dat wel inhoud heeft maar niet klopt, meldt de
  studio met het veld erbij.
- **Vaste teksten**: wat een widget zelf zegt ("Nog geen foto's", "Pdf
  downloaden", het kruimelpad voor schermlezers) staat in de taal van de site:
  Nederlands, Engels of Pools. Een eigen tekst in de instellingen van de
  widget (bijvoorbeeld *emptyText*) gaat altijd voor.
- **Een site in meer talen**: een vertaling is dezelfde pagina (zelfde slug)
  in een andere taal, met een eigen geschiedenis. Ze staat op de site onder de
  taalcode: `/en/over-ons` naast `/over-ons`. De taalkeuze in de kop toont
  alleen vertalingen die bestaan; een pagina zonder vertaling wijst naar de
  startpagina van de andere taal. Elke taal heeft een eigen menu met dezelfde
  naam (in de lijst *Menus* staat de taal erbij), zodat het Engelse menu
  alleen pagina's noemt die er in het Engels zijn. De Imprint-site zelf
  (imprint-engine.nl) is zo tweetalig: elke pagina staat ook onder `/en`. De
  vier pagina's uit de admin (*Gemaakt met*, *Plugins*, *Widgets*,
  *Techniek*) vertaal je daar met het tabblad `en`; de startpagina,
  *Mogelijkheden*, *Over* en *Website laten bouwen* zijn code en worden door
  de ontwikkelaar in beide talen bijgehouden. De Omnium-site
  (omnium.imprint-engine.nl) is ook tweetalig; daar komen alle pagina's uit de
  admin en vertaal je elke pagina met het tabblad `en`.
- **De lijst op een site in meer talen**: elke pagina staat er één keer in,
  in de taal die je boven de lijst kiest bij **Language**. Standaard is dat
  de basistaal van de site. Achter de pagina staan haar andere talen: `nl ✓`
  is er, `nl ⚠` loopt achter op de basistaal en `+ es` is er nog niet. Een
  klik op de titel of op *Edit* opent de pagina in de gekozen taal, een klik
  op een taal erachter opent die taalversie. Heeft een pagina de gekozen taal
  nog niet, dan staat de titel er grijs met *no … version yet* en heet de
  knop *Translate*. *Delete nl* verwijdert alleen die taalversie. **All
  versions** toont de oude lijst, met een regel per taalversie.
- **Een vertaling maken**: in de lijst staat bij elk item de kolom
  *Other languages*, en boven het formulier en in de studio staan tabbladen per
  taal. `+ en` opent het item in het Engels: je begint met een kopie van de
  Nederlandse versie, als concept, en er is niets opgeslagen tot je op Save
  drukt. Vertaal de tekst, haal *draft* weg en sla op. `en ✓` opent een
  vertaling die er al is.
- **Verouderde vertaling**: een vertaling onthoudt van welke versie van de
  Nederlandse pagina ze is gemaakt. Wordt de Nederlandse versie daarna
  gewijzigd, dan staat er *outdated* in de lijst en een melding boven de
  vertaling, met een link naar wat er veranderd is. Alleen opslaan haalt dat
  niet weg: een tikfout in de vertaling verbeteren maakt haar nog niet bij.
  Klopt de vertaling weer met het origineel, klik dan in de melding op
  **Checked: follows the nl version of …**. Onder de tabbladen staat steeds
  welke versie van het origineel de vertaling volgt.
- **Naast elkaar**: heeft een item een vertaling, dan staat rechts naast de
  taaltabs **Side by side**. Dat opent het origineel en de vertaling naast
  elkaar, om de vertaling na te kijken. Een pagina staat er met de echte
  widgets, rij voor rij tegenover elkaar, zodat ook een lange pagina gelijk
  loopt. Is de opbouw van de vertaling anders, dan staan de twee kolommen los.
  Wat er in het origineel veranderd is sinds de versie die de vertaling volgt,
  heeft een gekleurde streep. Een menu of product toont zijn velden naast
  elkaar. Bewerken doe je via *Edit nl* en *Edit en* bovenaan.
- **Een tweede taal naast de editor**: in de studio staat onder de taaltabs
  **Show next to it**, met elke andere taal waarin de pagina bestaat. Kies er
  een en die taal staat links naast de pagina die je bewerkt, alleen-lezen en
  rij voor rij: Engels zien en Nederlands bewerken, of Duits naast Bulgaars —
  elke combinatie van twee talen. Je ziet de opgeslagen versie van die taal.
  Wissel je met de taaltabs van taal, dan blijft de tweede taal staan; klik je
  op de taal die ernaast staat, dan wisselen de twee van plaats. *off* zet het
  uit. Loopt je vertaling achter op de basistaal en staat die ernaast, dan
  heeft wat daar veranderd is een gekleurde streep. Dit is er voor pagina's;
  menu's en andere formulieren hebben alleen *Side by side*.
- **Automatisch vertalen op verzoek**: heeft de site een sleutel voor een
  vertaaldienst, dan staat in de studio bij een vertaling **Translate from en
  with:** met een knop per dienst (Claude, DeepL). Een klik vult het concept
  van deze taal met een vertaling van de *opgeslagen* versie van de basistaal
  — of van de taal die je ernaast hebt gezet, dus elke combinatie kan. De
  opbouw, afbeeldingen en instellingen komen van de bron; alleen de teksten
  voor de lezer worden vertaald, en interne links gaan naar de juiste taal
  (`/events` wordt `/nl/events`). Er wordt niets opgeslagen: lees het na,
  verbeter het en druk op *Save*, of zet het terug met *Undo changes*. Na
  de vertaling staat naast de knoppen wat die gebruikte: **Last translation —
  Claude (…): 2,100 tokens in, 1,800 out, about $0.04**, of bij DeepL het
  aantal tekens. Het totaal staat onder *Statistieken*. De
  tekst van de pagina gaat hiervoor naar de gekozen dienst. Zonder sleutel is
  er geen knop.
- **Alleen je wijzigingen vertalen**: heb je de basistaal van een pagina
  veranderd en opgeslagen, dan lopen de vertalingen achter (⚠ in de
  taaltabs). In de studio staat dan bij de basistaal **Behind this version:
  nl, fr, … Translate my changes with:** met een knop per dienst. Een klik
  maakt voor elke taal die achterloopt een *voorstel*: de vertaling zoals die
  is, met alleen de teksten opnieuw vertaald die jij in de basistaal
  veranderde. Wat een vertaler zelf heeft verbeterd blijft dus staan. Een
  blok dat je verplaatste houdt zijn vertaling; een nieuw blok wordt in zijn
  geheel vertaald. Daarna opent het scherm **Translate my changes**
  (`/admin/page/changes/<pagina>`): per taal een kaart met links wat de
  basistaal zei en nu zegt, en rechts wat de vertaling zei en zou gaan zeggen,
  met de wijziging gemarkeerd. Per taal kies je **Accept** (bewaart een
  nieuwe versie van die taal, die de basistaal weer volgt), **Edit in the
  studio** (het voorstel wordt je concept in de studio; verbeter het, sla op
  en druk daar op *Checked*) of **Discard** (de vertaling blijft zoals ze
  is, en achter). **Accept all** accepteert alles in één keer. Er wordt niets
  opgeslagen tot je accepteert. Voorstellen blijven staan tot je er iets mee
  doet, ook na een herstart van de site; de link *Review the translation
  proposals* in de studio brengt je terug. Verander je intussen de basistaal
  of de vertaling opnieuw, dan zegt het voorstel dat het verouderd is: maak
  de voorstellen dan opnieuw. Werkt voor pagina's, vanaf de *opgeslagen*
  versie van de basistaal.
- **Taal**: een nieuwe pagina krijgt de taal van de site. Het veld **lang** in
  de instellingen is een keuzelijst met de talen die de site heeft. Staat een
  pagina in een taal die de site niet heeft, dan zegt een melding bovenaan dat,
  en of bezoekers de pagina zien. Kies de taal van de site en sla op: de
  pagina verhuist dan naar die taal, de oude versie blijft in de geschiedenis.
- **Default views**: onder **Default views** ontwerp je hoe een producten-,
  componenten- of releasepagina er standáárd uitziet — één keer ontwerpen,
  geldt voor elk item van dat type. Kies "Preview as …" om met een echt
  voorbeeld-item te ontwerpen.


**Notitie voor de redactie.** Onder de instellingen van een widget staat
*Note for editors*: ruimte voor wat collega's moeten weten (hoe iets gemaakt
is, waar je op moet letten). De notitie wordt met de pagina bewaard en staat
in de geschiedenis, maar komt nooit op de site.

## Planning-borden

Onder **Planning** maak je kanban-borden. Een bord hoort bij een product en
heeft **fasen** (de kolommen). De kaarten zijn eigen content, dus ze hebben
een **eigenaar** (een gebruiker), een **rich-text-omschrijving** en een
optionele link naar een **component** waaraan gewerkt wordt.

- **Nieuwe kaart**: "＋ card" onderaan een kolom.
- **Verschuiven**: sleep een kaart naar een andere kolom (= andere fase).
- **Bewerken**: klik een kaart → paneel rechts (titel, fase, eigenaar,
  component + versie, omschrijving). In de omschrijving link je naar andere
  content met gewone markdown, bijv. `[ADC8](/components/adc8)`.

Belangrijk: **elke verplaatsing en wijziging is een nieuwe versie**. Een bord
bewaart dus de volledige geschiedenis van hoe elk kaartje door de fasen liep —
en met **Time travel** (op het dashboard) zie je het bord zoals het op een
gekozen datum was. Verwijderde kaarten zijn via History terug te halen.

Op een pagina toon je een bord met de **Planning board**-widget. Die kan ook
een ánder contenttype als bord tonen (bijv. componenten gegroepeerd op een
fase-veld) — dan is het een read-only weergave.

## Tekst opmaken

Overal waar je opgemaakte tekst schrijft (de Text-widget, de paginatekst,
callouts, tabs, wiki-pagina's, planningkaarten) staat dezelfde editor met twee
tabs: **Visueel** (je ziet de opmaak meteen) en **Markdown** (de brontekst,
voor wat de knoppen niet kunnen). De knoppen: vet, cursief, kop (H2/H3),
gewone alinea, code, opsomming, genummerde lijst, citaat, link (leeg laten
haalt de link weg), **afbeelding uit de bibliotheek** (🖼, met de alt-tekst
uit de bibliotheek alvast ingevuld), scheidingslijn, ongedaan maken en
opnieuw. Ook de gewone sneltoetsen werken (Ctrl+B, Ctrl+I, Ctrl+Z, …) en
markdown-achtig typen (`## ` aan het begin van een regel wordt een kop, `- `
een lijst).

Een afbeelding uit de bibliotheek wordt als verwijzing opgeslagen: vervang of
verbeter je hem in de bibliotheek, dan klopt het in de tekst meteen mee.

## De widget-catalogus

Tekst & structuur: **Text** (opgemaakte tekst; Visueel- en Markdown-tab),
**Table**, **Accordion/FAQ**, **Callout/CTA** (gekleurd blok met knop),
**Hero** (grote kop met knop; zet één woord tussen `*sterretjes*` voor de
accentkleur, en kies variant "open" voor een kop zónder paneel eromheen),
**Divider** (lijn, stipjes, ruimte — of "scope": een oscilloscoop-achtige
puls-lijn in de tweede accentkleur), **Specs strip** (rij kerncijfers in
monospace: grote waarde + klein bijschrift, zoals "≤ 5 ms · note-on → CV").

**Links in een nieuw tabblad.** Bij elke knop of link van een widget (Hero,
Callout, Media + tekst, Buttons, Cards, Logos, People, Pricing) staat een
vinkje *newTab* of *buttonNewTab*. Aangevinkt opent de link in een nieuw
tabblad, en een schermlezer zegt dat erbij. Niet aangevinkt blijft de bezoeker
in hetzelfde tabblad; dat is de standaard, ook voor links naar andere sites.
Links die je zelf in de tekst (markdown) zet, hebben deze keuze niet.

**Callout met een afbeelding erachter.** Vul bij een Callout *image* in (een
asset uit de bibliotheek, een URL of een pad) en de afbeelding staat gedimd
achter de tekst. *imagePosition*: "right" (standaard) zet de hele afbeelding
tegen de rechterrand, "cover" laat haar het blok vullen. *imageOpacity* is de
sterkte in procenten (standaard 25); kies haar zo laag dat de tekst leesbaar
blijft. Zonder afbeelding verandert er niets.

Beeld & media: **Image**, **Photo gallery** (raster + lightbox), **Photo
carousel**, **External album** (bijv. een Lightroom-share-link — plak de URL
en de foto's verschijnen), **Video** (YouTube/Vimeo, of een bestand: een URL of een pad in de
site, bv. `/media/film.mp4`, met desgewenst een posterbeeld dat staat
tot je op afspelen drukt; geef je *alternatives* op, dan kiest de bezoeker
met knoppen boven de speler tussen versies, bv. twee soundtracks, en loopt
de film door op hetzelfde moment; met *playback* op **loop** herhaalt één
videobestand vanzelf en zonder geluid, met een pauzeknop, en voor wie beweging
heeft uitgezet pas na een klik), **Map**
(interactieve kaart met markers).

Data-gedreven (vullen zichzelf): **Products**, **Releases**, **Downloads**,
**Posts** (devlog-feed), **Component itinerary**, **Board spec**, **Board
annotations**, **List** (links die de contentstructuur volgen), **Template**
(tekst met invulvelden zoals `{{name}}` uit een content-item), **Treeview**,
**API content**, **Embed** (een andere pagina in een kader: een webadres, een
pad op de eigen site of een HTML-pagina uit Media; *fullPageLink* zet er een
link onder om hem los te openen), **Kanban board** (statische kaarten),
**Planning board** (levend bord uit Planning-content; zie boven), **Take**
(MusicBrain: een opname uit de patch-editor — kies de wav uit de bibliotheek;
de .mid van dezelfde opname verschijnt als pianorol waarmee je afspeelt,
springt en een lus zet; spatie speelt af als de rol focus heeft; eronder de
duur en downloadlinks).

Sinds 0.11: **Quote** (citaat met bron; "pull" maakt hem groot), **Code**
(syntax-highlighting, licht/donker volgt de site), **Mermaid diagram**
(diagram uit tekst — flowchart, sequence, class, gantt — getekend in de
browser), **V3 model diagram** (een V3-model als schema, getekend door
Omnium — zie hieronder), **Tabs**, **Cards / features** (raster van kaartjes met icoon,
kop, tekst, link), **Buttons**, **Logo cloud**, **Table of contents** (links
naar de koppen op de pagina, uit welke widget ze ook komen), **Breadcrumb**
(Home › sectie › pagina, uit de slug), **Audio**, **PDF**, **File download**,
**Timeline**, **Media & text** (beeld naast tekst), **People / team**,
**Testimonials** en **Pricing**.

**Score** (partituur): een muziekstuk als tekening, met een regel per
instrument, een streepje per noot en een lijn die met de film of de opname
meeloopt. Je vult in:

- *score*: het partituurbestand (JSON), uit de mediabibliotheek. Wie de muziek
  maakt, levert dat aan; zet het als openbaar bestand in *Media*.
- *video* of *audio*: wat er speelt. Vul je beide in, dan wint de video. Een
  video is een bestand (`/media/film.mp4`); YouTube en Vimeo kunnen hier niet.
- *place*: waar de partituur begint bij een film. `below` is onder de film,
  `corner` klein in de hoek, `over` halfdoorzichtig over het beeld, `none` alleen
  de film. De bezoeker kan altijd wisselen; bij *Alleen film* toont volledig
  scherm ook alleen de film.
- *showVoices*: de lijst met klanken eronder, met links naar MusicBrain.

De bezoeker klikt op de tijdsbalk om te springen (of gebruikt de pijltjes), op
een instrument om de klank in MusicBrain te spelen, en op een deel om het als
losse sporen te openen. In de hoek kun je de partituur verslepen; dubbelklikken
zet hem over de film, nog eens dubbelklikken of Esc zet hem terug. Klopt het
bestand niet, dan staat in de studio wat er mis is; de bezoeker ziet dan alleen
de film of de speler.

**Hardware assembly** (MusicBrain): de hardware-unit die zichzelf in 3D in
elkaar zet. Je zet er *onderdelen* in — elk een board-spec (bv. `adc8@v2.0`;
het 3D-model achter de "3D"-tab van dat bord is wat je ziet) met een positie
in millimeters (x naar rechts, y diepte vanaf de paneelvoorkant naar achteren,
z omhoog), de richting van het bord (`normal`: `x` = kaart rechtop in een
slot, `y` = evenwijdig aan het paneel, `z` = plat), een draai om die as
(`spin`, graden — nodig als KiCad het bord liggend tekent) en `flip` om het
om te keren. Per onderdeel kies je waar het vandaan komt (`from`, een
verschuiving in mm) en wanneer het begint en hoe lang het duurt (`start`,
`duration`, als deel van de tijdlijn 0..1). Het **frontpaneel** komt uit een
SVG-tekening (de plaat heeft class `panel`; cirkels en rechthoeken met de
classes hole/pot/enc/btn/din/usb/mnt/disp worden gaten), de **rails** zijn
een vinkje. Met **accessoires** aan (standaard) bouwt de widget uit dezelfde
tekening wat geen bord levert: display (`disp`), MIDI-DIN-bussen (`din`),
USB-C (`usb`), drukknoppen (`btn`) en knoppen op encoder- en potgaten
(`enc`, `pot`); ze zitten aan het paneel en komen ermee mee. Verder: de duur
van één doorloop in seconden, **hold** (hoe lang de unit aan het eind
compleet blijft staan — alleen de camera draait — voor hij in anderhalve
seconde weer uit elkaar gaat en opnieuw begint; standaard 8 s), autoplay,
herhalen en optioneel een **muziekbestand** — dat start pas als de bezoeker
op Play drukt, nooit vanzelf. De bezoeker kan afspelen, pauzeren, door de tijdlijn
schuiven, slepen om rond te kijken en met *Reset view* terug naar het
beginstandpunt; het label linksboven zegt welk onderdeel beweegt.
Onderdelen zonder 3D-model worden onder de scène genoemd, zodat je ziet wat
er nog ontbreekt. Gaten met class `audio` krijgen een paneelbus (jack
zonder bord erachter). De eerste choreografie staat op `/cortex`:
busboard v3.1, zes kaarten, zes fronten en het **48 HP-paneel concept v3**
(besluit 1 okt 2026: het paneel is breder dan de print — console links,
de zes kolommen boven de echte busboard-slots, codec-audio rechts). De
alternatieve 40 HP-schets met staand display staat lokaal op
`/_sketch/40hp` (`public/boards/frontpanel-sketch-40hp-portrait.svg`).
Boven de scène staat de studiofilm (widget *Video*, met een keuze tussen
soundtracks). Dezelfde film verschijnt op de voorpagina van MusicBrain: die
neemt de eerste *Video* van `/cortex` over, dus bewerk hem alleen daar.

**V3 model diagram.** Imprint tekent het model niet zelf: Omnium doet dat
(layout, kleuren, notatie horen bij het model). De sidebar gaat van boven
naar beneden:

1. **Welk model** — kies één van drie:
   - **Model in Omnium**: de *modelnaam* zoals in Omnium, liefst met een
     vaste *versie*. Zonder versie krijg je steeds de nieuwste; de knop
     "vastzetten op …" legt de huidige vast. Als het model in Omnium een
     nieuwe naam krijgt, vindt de pagina het niet meer. *Zoals op* toont het
     model zoals het op dat moment was. Omnium kent alleen gepubliceerde
     modellen (vanuit Studio of de IDE), niet wat alleen in je browser staat.
   - **Code plakken**: de V3-JSON.
   - **Van URL**: een adres waar de modelcode staat (bv.
     `https://musicbrain.nl/api/meta?format=v3`).
2. **Wat tonen** — een keuzelijst met de opgeslagen **diagrammen** van het
   model (eerste keus) en de **domeinen** (alle entiteiten van één domein).
   Een heel model in één plaat wordt een chaos; alleen een model met één
   domein en zonder diagrammen kan "Het hele model". Bij "Van URL" typ je
   diagram of domein zelf; kies je niets, dan toont de widget op het canvas
   welke er zijn.
3. **Kleuren** — *licht* (standaard, als een figuur, ook op een donker thema)
   of *kleuren van de site*; de elementen houden hun eigen kleur.
4. **Meer** (ingeklapt) — alleen bepaalde entiteiten, links→rechts in plaats
   van boven→onder, velden in de kaarten, datatypes en «use»-lijnen, en een
   maximale breedte.

Gaat er iets mis, dan staat Omniums melding in de widget, met het foute
element — de rest van de pagina werkt gewoon.

Heeft de site nog geen Omnium-koppeling, dan tekent Imprint geplakte of
opgehaalde modelcode tijdelijk zelf (eenvoudiger); een model in Omnium kan
dan niet.

Bij elke widget staat in de sidebar een korte uitleg (ⓘ) en zijn versienummer.

## De beeldbibliotheek (Media)

Onder **Content → Media** staan alle beelden, geluiden en documenten van de
site op één plek.

- **Uploaden**: klik **Upload** of sleep bestanden op het raster. Ze komen in
  de map die open staat (en krijgen de tags waarop je op dat moment filtert).
  Toegestaan: foto's (JPEG, PNG, WebP, GIF, AVIF, TIFF), SVG, PDF, **audio**
  (WAV en MP3), **video** (MP4 met H.264, en WebM), **data** (MIDI, SysEx/.syx,
  JSON en zip) en **HTML-pagina's**. Het type wordt aan de inhoud herkend, niet
  aan de bestandsnaam. Standaardlimieten: foto en PDF 50 MB, SVG 5 MB, audio en
  video 200 MB, data 20 MB, HTML 5 MB (per site in te stellen).
- **Video** wordt niet omgezet: je ziet duur, afmetingen en of er geluid in
  zit. Een MP4 in een ander formaat (HEVC, van veel telefoons) wordt geweigerd,
  want niet elke browser speelt dat; exporteer hem dan als H.264.
- **Een HTML-pagina** (een interactieve bijlage) kan alleen een beheerder
  toevoegen. Het is één bestand met alles erin: scripts, stijl en beelden. Alleen
  lettertypen van Google Fonts mogen van buiten komen. De pagina draait
  afgeschermd en kan niet bij de rest van de site. Toon hem met de widget
  **Embed**. Geef links naar andere sites `target="_blank"`, anders openen ze
  binnen het kader.
  - **Check**: na het uploaden staat in het detailpaneel wat Imprint in de
    pagina vond. *Look at this* moet je zelf beoordelen, zoals een
    wachtwoordveld of code die de bezoeker wegstuurt. *Will not work* houdt de
    afscherming tegen, zoals een plaatje van een andere site. *Could be better*
    werkt wel, maar kan netter. De controle houdt niets tegen. Een pagina van
    voor deze controle krijgt een rapport als je hem opnieuw uploadt.
  - **Have Claude read it** (beheerders, alleen als de site een Claude-sleutel
    heeft): Claude vertelt wat een bezoeker ziet en wat aandacht vraagt. Dat
    duurt meestal minder dan een halve minuut en kost iets; het bedrag staat
    erbij. De tekst van de pagina gaat daarvoor naar Anthropic, de beelden
    erin niet. Vervang je het bestand, dan vervalt de beoordeling.
  - Geen van beide bewijst dat een pagina veilig is; ze kunnen iets missen.
- **Groepen**: bestanden die bij elkaar horen (een opname: wav + mid + patch;
  of RAW + JPEG) upload je samen met het vinkje **as one group**. Ze staan dan
  als één kaart in het raster ("3 files"); in het detailpaneel zie je de
  bestanden van de groep. Verplaatsen naar een andere map verplaatst de hele
  groep; **Delete group** verwijdert ze samen.
- **Webversies**: van elke foto worden meteen kleinere versies gemaakt (400,
  800, 1600 en 2400 px breed, nooit groter dan het origineel). De site toont
  die; het **origineel blijft onaangeroerd** bewaard.
- **EXIF**: de keuzelijst naast Upload bepaalt wat de webversies van de
  EXIF-gegevens houden: *alles* (ook de locatie), *cameragegevens zonder
  locatie* (standaard) of *niets*. Het origineel houdt altijd alles. Je keuze
  wordt in je browser onthouden. Camera, lens, belichting, opnamedatum en
  fotograaf worden bij het uploaden uitgelezen en staan in het detailpaneel;
  de locatie alleen als je *alles* koos.
- **Mappen**: een beeld staat in precies één map, zoals een bestand op je
  computer. **＋ Folder** maakt een nieuwe; verplaatsen doe je met het veld
  *Folder* in het detailpaneel. Pagina's merken niets van verplaatsen.
- **Beschrijven**: titel, **alt-tekst** (wat er te zien is, voor wie het niet
  kan zien), bijschrift, credit, licentie en bron. Bij audio zie je duur,
  samplerate, bitdiepte en kanalen en kun je het meteen afspelen; bij MIDI het
  formaat, aantal sporen en de resolutie.
- **Taglijsten en tags**: links onder *Tags* staan de **taglijsten** (bv.
  *Onderwerp*, *Project*, *Gebruik*), elk met hun tags. **＋ Tag list** maakt
  een nieuwe lijst, **＋** naast een lijst voegt een tag toe. In het
  detailpaneel kies je per lijst een tag (*＋ Onderwerp…*), of typ je een
  **vrije tag** + Enter; vrije tags staan links onder *Other*. De inhoud van
  de lijsten is per site anders.
- **Taglijst bewerken**: klik ✎ naast de naam van een lijst. Klik dan op een
  tag om hem te **hernoemen** (typfout verbeteren): alle bestanden met die tag
  gaan mee, als nieuwe versie in History. Hernoem je hem naar een tag die al
  bestaat, dan worden de twee **samengevoegd**. Met × **verwijder** je een tag
  (hij gaat ook van de bestanden af; je ziet vooraf hoeveel). *rename* en
  *delete* bovenin doen hetzelfde voor de hele lijst. ✓ sluit de bewerkmodus.
- **Filteren**: klik tags aan (alle aangeklikte tags moeten kloppen), kies een
  soort (foto, audio, data…), camera of lens, of alleen beelden **met
  locatie**. Zoeken werkt op titel, alt-tekst, bestandsnaam, credit, lens en
  tags.
- **Toegang per formaat**: *public* of *restricted* voor het hele beeld, en
  **Public up to**: tot welke breedte een bezoeker het mag zien. Grotere
  versies zijn dan alleen voor redacteuren. Het **origineel is nooit
  openbaar**. Onder *Formats* zie je per versie wie hem mag zien.
- **Focuspunt**: klik in het detailpaneel op de foto, op het deel dat in beeld
  moet blijven (een gezicht, het onderwerp). Waar de site een beeld bijsnijdt —
  de achtergrond van een hero, de vierkante tegels van een galerij, de
  rondjes bij personen — blijft dat punt zichtbaar. *Clear* haalt het weg;
  **Save** bewaart het.
- **Snel laden**: de site geeft de browser alle publieke versies van een
  bibliotheekbeeld; die kiest zelf de kleinste die scherp genoeg is (een
  telefoon haalt geen foto van 2400 px op). Dat gaat vanzelf.
- **Verwijderen** kan met Delete; het beeld blijft in History en in oude
  versies van pagina's gewoon bestaan.

**Kiezen uit de bibliotheek.** Elk beeld- of bestandsveld (Image, Hero,
Media & text, Audio, PDF, File download, de foto's van Gallery en Carousel,
productfoto's, het OG-beeld van een pagina) heeft een kiezer: een voorbeeldje,
**Choose from library** (zoeken, per map, en **Upload new** zonder de editor
te verlaten) en **Clear**. Er wordt dan een verwijzing opgeslagen
(`asset:naam`), geen vaste link:

- de site toont altijd de **grootste publieke versie** (rekening houdend met
  *Public up to*);
- de **alt-tekst en het bijschrift** komen uit de bibliotheek — vul je ze in de
  widget zelf in, dan gaan die voor;
- verbeter je de alt-tekst of vervang je iets in de bibliotheek, dan klopt het
  overal meteen.

Een gewone URL (een extern beeld) plakken kan nog steeds in hetzelfde veld.
In het detailpaneel van de bibliotheek zie je onder **Used in** op welke
pagina's en items een bestand staat (met links naar de editor), en de
verwijzing om te kopiëren (`asset:naam`) voor velden zonder kiezer (bv. de
logo's of personen, die nog als JSON bewerkt worden). Verwijder je een bestand
dat ergens gebruikt wordt, dan waarschuwt de bibliotheek eerst.

Staan er in oude content nog links naar bibliotheekbestanden (uit *Formats*
gekopieerd), dan zet `npm run media:refs` ze om naar verwijzingen (eerst
zonder `-- --apply` om te zien wat er verandert).

## Wiki's bewerken

Wiki's en planning zijn plugins: een site die ze niet aanzet, heeft ze niet
in het menu en kent de contenttypen niet.

Onder **Content → Wikis** staat het wiki-overzicht; een nieuwe wiki maak je
op titel (de slug volgt vanzelf). Een wiki open je in de **wiki-studio**:
links de boom (folders en pagina's), rechts de eigenschappen en de tekst
van wat je selecteert — niets geselecteerd = de wiki zelf (titel,
beschrijving, toegang).

- **Verplaatsen**: sleep een pagina naar een andere folder, of een folder
  in een andere folder (of op de wiki-titel voor bovenin). Elke
  verplaatsing is een nieuwe versie — History vertelt het verhaal.
- **Nieuw**: "+ folder" en "+ pagina" maken iets in de geselecteerde
  folder; alleen een titel is nodig.
- **Toegang**: publiek is voor iedereen; beperkt alleen voor wie mag
  (nu: iedereen die ingelogd is). Een beperkte wiki staat op de site onder
  `/members/<wiki>`; de oude URL stuurt daarheen door. Ook één pagina in
  een publieke wiki kan beperkt zijn: hij staat dan niet in de boom voor
  bezoekers.
- **Verwijderen** kan per pagina of lege folder en is herstelbaar via
  History.

### Afdrukken en PDF

Boven elke wikipagina staan twee links. **Deze pagina afdrukken / PDF** opent
het afdrukvenster van de browser; kies daar "Opslaan als PDF" voor een
bestand. **Hele wiki afdrukken / PDF** opent de hele wiki als één document
(`/<wiki>/print`): titel, inhoudsopgave en alle pagina's in de volgorde van
de boom, elk hoofdstuk op een nieuwe bladzijde. Je ziet en drukt alleen af wat
je mag lezen: een beperkte pagina komt er alleen in als je ingelogd bent.

Is de hele wiki te groot, dan druk je **een deel** af: één map met alles wat
eronder hangt (`/<wiki>/print/<map>`). Boven een wikipagina staan de links van
klein naar groot: de pagina, dan **Deel: <mapnaam>** voor de map waar ze in
zit, de map daarboven enzovoort, en als laatste de hele wiki. In de afdrukversie van de hele wiki staat in
de inhoudsopgave achter elke map **alleen dit deel**. Het document van een
deel heeft de map als titel, begint met de inleiding van die map en heeft
een eigen inhoudsopgave.

Welke links er staan, stel je per wiki in: open de wiki in de studio en kies
bij **Afdrukken / PDF**:

- *pagina, elke map erboven, hele wiki* (standaard);
- *pagina, de eigen map, hele wiki*: korter, alleen de map waar de pagina in zit;
- *alleen de pagina*: geen afdrukversie van mappen of de hele wiki;
- *uit*: geen knoppen en geen afdrukversie.

Afdrukken via het menu van de browser (Ctrl+P) blijft altijd mogelijk; de
instelling gaat over de knoppen en de samengestelde documenten.

Reacties en kanttekeningen van leden blijven normaal van het papier. Vink je
bij dezelfde instelling **Reacties en kanttekeningen meeprinten** aan, dan
gaan ze mee: onder de pagina, en in de afdrukversie van een map of de hele
wiki onder elke pagina die ze heeft. Een kanttekening staat dan met de
passage waar ze bij hoort, want op papier is er geen kantlijn. Knoppen en
het invulveld vallen weg, en je ziet alleen wat je mag lezen.

Op papier vallen menu, voettekst, de wikiboom, reacties en knoppen weg, en het
thema wijkt voor zwart op wit. Een link naar buiten krijgt zijn adres erachter.
Dat geldt voor elke pagina van elke site: ook zonder knop geeft Ctrl+P (of
Cmd+P) een nette afdruk.

## Thema's

Onder **Themes** beheer je kleurenschema's (met kleurpickers en een live
voorbeeld). De site levert er vier: **Dark**, **Light**, **Neon** en
**Amber** (het "open brain"-ontwerp: blauwzwart met amber en een cyaan
tweede accent). Bezoekers kunnen zelf wisselen via de keuzelijst in de
header; hun keuze wordt onthouden. Een nieuw thema toevoegen = een nieuw
Theme-item aanmaken — het verschijnt vanzelf in de keuzelijst.

Naast de gewone accentkleur kent een thema een optionele **Accent 2** — een
tweede accent voor sierelementen zoals de scope-divider. Leeg gelaten valt
hij terug op de gewone accentkleur.

Een thema kan ook de **breedte** van de pagina zetten (*Layout → Width*, als
CSS, bijvoorbeeld `1100px` of `1440px`); leeg laat de breedte van de site
staan. Op de Common Ground-showcase zijn er vier: **Common Ground** (smal,
zoals het origineel), **Common Ground breed**, **Donker** en **Zonnig**; de
keuzelijst staat rechtsboven naast het zoeken.

## De Common Ground-showcase

De site `commonground` laat Common Ground op Imprint zien
([ontwerp](design/communities.md)). Voor een redacteur werkt hij als de
andere sites, met een paar dingen van commonground.nl:

- **Het potlood** rechtsonder (alleen als je bent ingelogd en mag bewerken)
  opent de pagina die je bekijkt in de studio.
- **Rechtsboven** staan zoeken, de bel voor mededelingen (die komen met de
  groepen; nu nog leeg) en je avatar met je initialen; die brengt je naar de
  admin. Niet ingelogd staat daar **Inloggen**.
- **Het menu** is het menu `main` onder Menus: een item met onderliggende
  items klapt uit.
- **De footer** is de pagina `_footer`: bewerk hem in de studio zoals elke
  pagina (twee kaarten naast elkaar = twee vakken in één rij).
- **De startpagina** is de pagina `home`.
- Blokken met **"komt uit Pleio"** zijn overzichten (nieuws, agenda,
  communities) waarvan de inhoud nog niet is overgenomen; de knop gaat naar
  commonground.nl.
- **De wiki** (onder `/wiki`) is de wiki van de groep "Common Ground
  publicatiesite"; bewerken gaat onder **Wikis** in de admin, zoals bij
  MusicBrain. De navigatieboom klapt in: alleen de eerste laag en de weg
  naar de pagina die je leest staan open, met **Alles uitklappen** erboven. Een Pleio-wikipagina met onderliggende pagina's is hier een
  map met die pagina als eerste pagina erin.
- **Communities** (groepen): onder **Groups** in de admin staat elke
  community met naam, samenvatting (de kaarttekst), introductie, tekst,
  beeld, tags, of ze besloten is of lid worden op aanvraag gaat, en haar
  wiki. Het overzicht staat op `/groups` (en als widget **Groups** op "Onze
  communities"); elke community heeft een eigen pagina op `/groups/<slug>`
  met daarop haar wiki en pagina's. **Lid worden** staat er al, maar doet
  nog niets: leden komen in de volgende stap.
- **Account en lid worden**: bezoekers maken zelf een account
  (**Registreren** rechtsboven, of `/account/register`): gebruikersnaam,
  e-mailadres en een wachtwoord van minstens 12 tekens. Ze krijgen een mail
  met een bevestigingslink (24 uur geldig); pas met een bevestigd adres
  kunnen ze lid worden. Inloggen kan met naam of e-mailadres; op
  `/account` staan je gegevens, je communities en de knop om de
  bevestigingsmail opnieuw te sturen. Wachtwoord kwijt? **Wachtwoord
  vergeten?** op de inlogpagina mailt een link (2 uur geldig) om een nieuw
  wachtwoord te kiezen. Op een community-pagina staat **Lid
  worden**: bij een open community ben je meteen lid, bij "op aanvraag"
  keurt een beheerder je goed. **Verlaten** kan altijd, behalve als eigenaar.
- **Zelf schrijven in een community**: ben je lid, dan staat op de
  community-pagina **Schrijf een bericht**: een update (kort) of een blog,
  zichtbaar voor de leden van de community of voor iedereen. Je eigen
  berichten kun je **bewerken** (hetzelfde formulier, vooringevuld) en
  verwijderen; de beheerders van de community kunnen elk bericht erin
  verwijderen, maar niet herschrijven (de historie bewaart alles).
- **Een community beheren** (eigenaar, beheerders en de redactie van de
  site): **Beheer** op de community-pagina, of `/groups/<slug>/manage`:
  aanvragen goedkeuren of afwijzen, leden verwijderen, rollen (lid,
  beheerder, eigenaar) en **uitnodigingslinks**: wie zo'n link opent en
  inlogt, is meteen lid of beheerder zonder goedkeuring. Een link is 30
  dagen geldig, wordt één keer getoond en is in te trekken.
- **Blog**: onder **Posts** in de admin staat elk bericht met schrijver,
  datum, samenvatting, tekst, tags en (optioneel) de community waar het bij
  hoort. Alle berichten staan op `/blog`, elk bericht op `/blog/<slug>`, en
  een community-pagina toont haar eigen berichten. Een bericht is een
  **blog**, een **nieuwsbericht** (op `/news`, met het vinkje *Featured* voor
  "Uitgelicht nieuws" en een *Source*-link naar het origineel) of een **update** (het korte bericht in de tijdlijn van een
  community, zoals Pleio's statusupdate): updates staan alleen op de
  community-pagina, niet in `/blog`. De widget **Posts** zet de laatste
  berichten (van de site, een community of een tag; blogs, updates of beide)
  op een pagina.
- **Agenda**: onder **Events** in de admin staat elk evenement met begin en
  einde (datum en tijd), plaats, adres, links, organisatie, of het ook online
  is, een herhalingsregel als tekst, tags en (optioneel) de community. De
  agenda staat op `/events` (komend per maand, daaronder "Eerder"), elk
  evenement op `/events/<slug>`, en een community-pagina toont haar komende
  evenementen. De widget **Agenda** zet de eerstvolgende op een pagina.
  **Op de kaart:** vul bij een evenement *coordinates* in als
  "breedtegraad, lengtegraad", bijvoorbeeld `42.6977, 23.3219` (in Google
  Maps: rechtsklik op de plek en klik op de getallen om ze te kopiëren). Dan
  staat het op een kaart boven de agenda en op zijn eigen pagina. Meer
  evenementen op één plek delen een punt; een klik toont datum en link. De
  widget **Agenda on a map** zet dezelfde kaart op een andere pagina, als je
  wilt ook met wat geweest is. De kaartbeelden komen van OpenStreetMap: de
  browser van de bezoeker haalt ze daar op.
  **Tijd ter plaatse:** in een andere tijdzone vul je *timeZone* in (zoals
  `Europe/Sofia`); de site toont dan de tijd zoals de klok daar staat. Het
  begin schrijf je met het verschil van die plek: `2027-05-08T19:00+03:00`.
  **Tijd nog niet bekend:** zet *timeToCome* aan. De site toont dan alleen de
  dag met "tijd volgt"; de tijd die je bij het begin invult, ziet niemand.
  Zonder *address* laat de kaart op de pagina van het evenement de stad zien,
  met adres de straat. Komt iemand thuis bij een ander samen, laat het adres
  dan leeg en neem de coördinaten van het centrum.
  **Datum en tijd:** *start* en *end* kies je met de datum- en tijdkiezer;
  het is de kloktijd op de plek zelf (zie *timeZone*). Weet je de tijd nog
  niet, kies dan een willekeurige tijd en vink *timeToCome* aan: de site
  toont dan alleen de dag.
  **Agenda per land of thema:** geef bijeenkomsten een tag (bijvoorbeeld
  `germany`) en vul diezelfde tag in bij het blok *Events* en het blok
  *Events map* op een pagina. Kaart en lijst tonen dan alleen die
  bijeenkomsten, en vullen zich vanzelf zodra er een bij komt. Zolang er geen
  is, toont de kaart niets en de lijst de tekst uit *emptyText*.
  **Talen:** de vaste teksten zijn er in Engels, Nederlands, Frans, Duits,
  Bulgaars, Spaans en Pools. Titel en beschrijving verschijnen zoals je ze invult.
  **Tickets verkopen** (als je site de betaalplugin heeft): voeg onder
  *tickets* per soort een rij toe met *code* (kleine letters, bijvoorbeeld
  `regular`), *name*, *price* in euro's (`25` of `25.00`; `0` is gratis) en
  eventueel *quantity*, het aantal dat er is. *maxAttendees* geldt voor alle
  soorten samen. Op de pagina van het evenement kiest de bezoeker aantallen,
  vult naam en e-mailadres in en betaalt bij Mollie; daarna staan de tickets
  met QR-code op het scherm en in de mail. Wie niet afrekent, houdt de plaatsen
  ruim een uur bezet. De verkoop stopt als het evenement begint. Verander de
  *code* niet meer als er al verkocht is, want daarop telt de site; naam en
  prijs mag je wel wijzigen (al gekochte tickets blijven zoals ze waren). Staat
  er "testmodus" bij, dan gaat er geen echt geld om en zijn de tickets niet
  geldig. Verkoop je ergens anders, gebruik dan *ticketLink*.
  **Aangeboden plekken** (als je site de plugin voor locatie-aanmeldingen
  heeft): zet de widget *Offer a place (form)* op een pagina. Bezoekers vullen
  in wie ze zijn (naam, e-mailadres en als ze willen een telefoonnummer), waar
  de plek is (straat en huisnummer, postcode, plaats en een land uit de lijst;
  zoeken op de kaart vult die velden in, en een klik zet het punt), wanneer
  hij vrij is, hoeveel mensen er passen en wat het kost. Onder **Agenda →
  Offered places** in de admin zie je alle aanmeldingen op een kaart en in een
  lijst. De lijst sorteer je op prioriteit, datum, land, status of eerste
  vrije dag, en je kunt hem beperken tot één status. Klik op een plek (of op
  *Open*) om hem te openen: daar zet je een **status** (nieuw, contact gehad,
  geschikt, afgevallen) en een **prioriteit**, houd je **notities** bij (wie
  er belde of mailde en wat er is afgesproken) en verbeter je wat de bezoeker
  invulde. Notities ziet alleen de redactie; ze verdwijnen samen met de
  aanmelding. Een aanmelding verdwijnt vanzelf na een jaar; met *Remove* haal
  je hem eerder weg, en dat is definitief. Je krijgt geen mail bij een nieuwe
  aanmelding: kijk zelf af en toe in het overzicht.
  **Bestellingen bekijken:** onder **Tickets → Orders** in de admin staat per
  evenement hoeveel kaarten er betaald zijn en wat er is ontvangen, en
  daaronder elke bestelling met datum, bestelnummer, naam, e-mailadres en
  status. *Tickets* bij een betaalde bestelling opent de pagina met de
  QR-codes, handig als een koper de mail kwijt is. Proefaankopen staan apart
  onder *Test orders*. Het scherm is er voor redacteuren en beheerders, niet
  voor lezers. Terugbetalen doe je in je Mollie-account.
  Staat bij een evenement **Aanmelding** aan (het vinkje *rsvp* in de
  admin, eventueel met een maximum), dan kiezen ingelogde leden met een
  bevestigd adres *ik kom / misschien / ik kom niet*; de pagina telt mee,
  zegt "vol" bij het maximum, en intrekken kan altijd. Bij de keuze staat
  waar ze mee instemmen: de organisatie ziet naam en e-mailadres voor dit
  evenement. Wie het evenement organiseert (de redactie, of de beheerders van
  de community van het evenement) ziet onder **Aanmeldingen bekijken** wie
  komt, met adres en een knop om iedereen te mailen. Eigen aanmeldingen
  staan onder **Mijn evenementen** op `/account`.
- **Wie mag wat zien**: elke pagina, wikipagina, term en groep heeft een
  veld **Toegang**: *public* (iedereen), *restricted* (alleen ingelogde
  leden van de site) of *group: …* (alleen de leden van die community; de
  redactie ziet alles). Iets breder zichtbaar maken is gewoon opslaan met
  een andere waarde: de historie laat zien wie dat wanneer deed. Niet-publieke
  pagina's staan voor leden onder `/members/…`; wie niet is ingelogd, komt
  eerst bij de inlogpagina.
- **Zoeken**: het vergrootglas (of `/search`) doorzoekt alles wat je mag
  zien: pagina's, blogs, nieuws, updates, evenementen, communities, termen en
  wikipagina's. Wil je één soort, typ een voorvoegsel met een dubbele punt:
  `community: archi` (ook `groep:` of `group:`), `blog: togaf`, `term: api`,
  `agenda: fieldlab`, `wiki: register`, `nieuws: …`, `pagina: …`. Treffers in
  de titel staan bovenaan; elk resultaat draagt zijn soort.
- **Adressen**: de vaste routes heten Engels (`/groups`, `/terms/…`,
  `/search`); de Nederlandse namen (`/groep/…`, `/term/…`, `/zoeken`) zijn
  aliassen in de site-instellingen en sturen door.
- **Termen**: onder **Terms** in de admin staat elke term met een titel, een
  **samenvatting** (de tekst op de kaart; leeg = het begin van de tekst), de
  **tekst** en **tags** (bijvoorbeeld `afkorting`). Elke term heeft een eigen
  pagina op `/terms/<slug>`; verwijs ernaar met een gewone link. Het overzicht
  is de widget **Glossary** in een pagina (`termen`, en `afkortingen` met de
  tag `afkorting`): kaarten met een zoekveld dat filtert terwijl je typt.

## De Omnium-site

De site `omnium` (omnium.imprint-engine.nl) vertelt in het Nederlands wat
Omnium is en hoe ver het staat. Alles is content: de startpagina is de
pagina `home`, het menu is het menu `main`, en de andere pagina's
(Waarom Omnium, Canoniek model, Modelleren, Register, Samenwerken, Diagrammen, Stand
van zaken, Over) bewerk je in de studio. De teksten zijn een concept;
plaatshouders staan in gele vakken. Schermafbeeldingen van de Studio
gebruik je met een pad als `/shots/uml-overzicht.png` in een Image-widget.
Zolang de teksten concept zijn, vragen de pagina's zoekmachines om ze niet
op te nemen.

Op de voorpagina staat de animatie *dienstverlening* (widget
`dienstverlening`, instelling `stijl`: tekening of foto's). Bezoekers wisselen
zelf van stijl, zetten de muziek aan met 🔈 en zetten hem met ⛶ op volledig
scherm om te presenteren: spatie pauzeert, ← → gaan naar de vorige of
volgende scène, Esc sluit.

**Presentaties** staan onder *Content → Presentations*: per presentatie de
titel, de hoofdstukken en de slides, elk met hun html en de
sprekersnotities. De notities zie je alleen in de admin; de site toont ze
nooit. Op een pagina toon je een presentatie met de widget *Presentation*
(kies het deck bij `deck`): bezoekers bladeren met ← → of de knoppen, en ⛶
zet hem op volledig scherm. Een slide heeft zijn eigen adres
(`/presentatie#studio`). Een deck uit Claude (Slides) komt binnen met het
importscript; de beelden moeten dan als bestand in de site staan.

## De taaltraining

De site `taal` (taal.imprint-engine.nl) is een site waarop je Nederlands
leert, vanuit het Pools of vanuit het Engels. Dezelfde site heeft een tweede
pakket: Pools voor Nederlandstaligen (`/nl/polski`, ook
jezyk.imprint-engine.nl), een eigen cursus van 45 lessen met een eigen
grammatica, en een derde: Hindi voor Nederlandstaligen (`/nl/hindi`, ook
bhasha.imprint-engine.nl), 20 lessen in twee fasen, nog in opbouw. Het adres zegt wat je ziet:
`/pl/nederlands/dit-en-dat` is de les *Dit en dat* uit het pakket Nederlands,
met de site in het Pools; `/en/nederlands/dit-en-dat` is dezelfde les met
Engelse vertaling, uitleg en oefenvragen. Rechtsboven wissel je de taal van de
site (PL, EN of NL); je blijft op dezelfde les.

**Een ingang per taal.** Elke taal van de lezer heeft een eigen startpagina en
een eigen menu, allebei gewoon te bewerken in de admin:

| lezer | startpagina | pagina | menu |
|---|---|---|---|
| Pools | `/` | `home` | `main` |
| Engels | `/en` | `home-en` | `main-en` |
| Nederlands (leert Pools) | `/nl` | `home-nl` | `main-nl` |
| Nederlands (leert Hindi) | `/hindi` | `home-hi` | `main-hi` |
| Nederlands (leert Punjabi) | `/punjabi` | `home-pa` | `main-pa` |

Een losse pagina (zoals *The method*, `/about-the-method`) hoort bij de ingang
waarvan het menu ernaar linkt: daar krijgt hij dat menu en die voettekst.
Nederlands leren in het Nederlands, zonder vertaling (`/nl/nederlands`), heeft
geen eigen ingang en gebruikt die van het Pools. De Poolse cursus heet in de
kop *Powoli, ale do przodu* en heeft geen taalkeuze: hij is er alleen voor de
Nederlandse lezer. De Hindi-cursus heet *Dhīre-dhīre* en heeft ook geen
taalkeuze.

**De Poolse cursus.** De lessen staan in de admin tussen de Nederlandse, met
een id dat met `pl-` begint (`pl-0-01`), `taal: pl` en `steuntaal: nl`. Alles
werkt hetzelfde, met de talen omgekeerd: de dialoog en de antwoorden zijn
Pools, de vertaling, de uitleg en de vragen Nederlands. Wie een antwoord typt
hoeft geen Poolse tekens te gebruiken: *l* telt als *ł*, *a* als *ą*. De
grammatica heeft een eigen groep *Naamvallen*.

**De Hindi-cursus.** Ook deze lessen staan tussen de andere, met een id dat
met `hi-` begint (`hi-0-01`) en `taal: hi`. Het Hindi staat in het eigen
schrift, het Devanagari. De leerling kan dat in het begin nog niet lezen, dus
onder elke Hindi-zin, bij elk brokje en bij de oefeningen staat hoe je het
uitspreekt, in Latijnse letters: नमस्ते met *namaste* eronder. Die
romanisering maakt de site zelf; je hoeft haar niet te schrijven. Waar de
machine het mis heeft (meestal een naam: *Rāhul* met een hoofdletter), zet je
het goede onder *Uitspraak* in de les: het Hindi-woord of de hele zin, met
daarnaast hoe het moet. De controle meldt een uitspraak die niet bij het
schrift past. Bij een typoefening telt het antwoord in het Devanagari, maar
ook gewoon in Latijnse letters, zonder streepjes en puntjes: *mujhe chai
chahiye* is goed. De grammatica begint met de groep *Schrift en uitspraak*;
het menu heeft *Het schrift* als apart punt. Fase 0 (10 lessen) gaat over
overleven: kennismaken, de markt, de weg. Fase 1 (lessen 11–20) brengt de
tijden: gewoonlijk (*maiṁ roz uṭhtī hūṁ*), nu bezig (*kar rahī hūṁ*), de
toekomst, de verleden tijd zonder en met **ने**, plus *kā/kī/ke*, de verbogen
vorm, *kunnen* en **को**. Fase 2 (lessen 21–30) maakt het praten rijker: de
gebiedende wijs bij **तुम** en **मत**, *zou moeten* (**चाहिए** met een
infinitief), moeten (**है**, **पड़ना**), *-kar* (nadat), samengestelde
werkwoorden (**बैठ जाइए**), **वाला**, vergelijken, de voltooide tijd, de
aanvoegende wijs (**चलें?**) en **अगर … तो**. Fase 3 (lessen 31–40) leert
vertellen en een mening geven: **लगना** (vinden, voelen, duren), **मिलना**,
vroeger (**करती थी**), **के बाद** en **से पहले**, **कि**, **जो … वह**,
**चुकना**, de lijdende vorm, laten doen (**सिलवाना**) en het onwerkelijke
**अगर … होता**. Fase 4 (lessen 41–50) maakt het vertellen vloeiender:
**करते हुए** (terwijl), **बैठा हुआ** (de toestand), beginnen (**-ने लगना**),
toelaten (**-ने देना**), blijven doen (**करते रहना**), het beleefde meervoud
over één persoon (**वे**, **उन्होंने**), **अपना**, **तू** en spreektaal om
te herkennen, **चाहना कि** en **ताकि**, en de partikels **ही**, **भी**,
**तो**. Elke les linkt naar zijn grammatica.

**De Punjabi-cursus** (`/punjabi`, ook boli.imprint-engine.nl; lessen
onder `/nl/punjabi/…`) heet
*Haulī-haulī* en werkt als de Hindi-cursus: id's met `pa-` (`pa-0-01`),
`taal: pa`, het Punjabi in het Gurmukhi met de uitspraak in Latijnse letters
eronder, en typen mag in gewone letters (*mainu chah chahidi hai*). Fase 0
heeft 10 lessen (kennismaken, de markt, de riksja, de weg, familie, eten,
afspreken) en 11 grammatica-onderwerpen. Punjabi heeft tonen; de
romanisering laat ze niet zien, de grammatica (*Uitspraak*) legt ze uit. Een
woordzoeker is er nog niet. De opnamen maak je in de admin (Taal → Audio)
met de stem `pa-IN-VaaniNeural`.

**Zoek een woord in het Hindi** (`/nl/hindi/woorden`, menu *Woorden*). Typ
een zelfstandig naamwoord of werkwoord, in het Devanagari of gewoon in
Latijnse letters en in welke vorm ook: *ghar* vindt घर, *kiya* en *karenge*
vinden करना, *ladka* vindt लड़का. Bij een zelfstandig naamwoord zie je het
geslacht en de vormen (gewoon, voor een achterzetsel, als je iemand aanspreekt),
bij een werkwoord *gewoonlijk*, *nu bezig*, de verleden tijd, de toekomst en de
gebiedende wijs, voor een man en voor een vrouw. Onder elke vorm staat de
uitspraak; klik erop om hem te horen. De betekenis staat er in het Engels, zoals
bij het Pools. Ruim 200 concrete woorden hebben een plaatje (कुत्ता 🐕, चाय 🍵).

**Wat de leerling ziet.** Het pakket Nederlands heeft 45 lessen in zes
fasen, van losse brokken (fase 0) tot beleefd vragen en bijzinnen (fase 5).
Een les heeft deze delen:

- de situatie: één zin die zegt waar je bent (vanaf fase 1);
- de dialoog, met per zin twee knoppen: ▶ speelt de zin af, 🐢 speelt hem
  langzaam af. De vertaling staat ernaast;
- *Zag je dat?*: het ene patroon van deze les, in hoogstens drie zinnen
  (vanaf fase 1);
- de brokken: vaste stukjes om zo te gebruiken, ook met afspeelknoppen;
- de ombouw-opdracht;
- de oefeningen, één tegelijk: luisteren en kiezen, kiezen, vertalen en typen,
  woorden op volgorde zetten, en hardop zeggen.

Bij typen tellen hoofdletters, leestekens en accenten niet mee. Bij *zeg*
luistert de browser mee (Chrome, Edge en Safari) en heeft de leerling drie
pogingen. Kan de browser niet meeluisteren, of kiest de leerling *Zonder
microfoon*, dan luistert hij naar het voorbeeld en beoordeelt hij zichzelf;
de eindscore zegt hoeveel antwoorden zelf beoordeeld zijn. De score blijft in
de browser van de leerling en staat daarna bij de les in het overzicht.

Staat de site in het Nederlands (`/nl/nederlands`), dan vallen de vertalingen
weg en blijven alleen de oefeningen *kies* en *orden* over. De andere vragen
iets in het Pools.

**Lessen bewerken.** Onder *Taal → Lessen* staat elke les. `id` is de sleutel
(`nl-0-01`: taal, fase, nummer) en bepaalt de volgorde. `slug` is de naam in
het adres. Dialoog, brokken en oefeningen zijn vakken met JSON, in dezelfde
vorm als in de lesbestanden. `situatie` en `patroon` hebben een tekst per taal
van de site (`pl`, `en` en `nl`), en elke regel van de dialoog een vertaling
per lezer (`pl`, `en`); `patroon` mag Markdown bevatten (vet, cursief). Een oefening heeft een `type`:

| type | velden |
|---|---|
| `luister` | `tekst` (wordt voorgelezen), `opties`, `antwoord` (nummer van de goede optie, vanaf 0) |
| `kies` | `vraag`, `opties`, `antwoord` |
| `typ` | `vraag`, `antwoorden` (alles wat goed is; het eerste is het voorbeeld) |
| `orden` | `zin` |
| `zeg` | `vraag`, `antwoorden`, `voorbeeld` (true = eerst laten horen) |

De `vraag` en de `opties` staan in de steuntaal van de les (Pools). Voor de
Engelse lezer staat hetzelfde onder `vertaald`:
`"vertaald": { "en": { "vraag": "I was in Poland." } }`, of bij *luister*
`{ "en": { "opties": ["…", "…", "…"] } }`. Een *typ*, *zeg* of *luister*
zonder Engels krijgt de Engelse lezer niet te zien; een *kies* met een
Nederlandse vraag is voor iedereen.

Opslaan maakt een nieuwe versie; de oude vind je onder *History*.

**Mannelijk of vrouwelijk.** Op de Poolse site staat bovenaan het overzicht
en elke les de keuze *Formy: on / ona / on/ona*. Poolse zinnen die over de
leerling zelf gaan, volgen die keuze ("Pracowałem" of "Pracowałam"); zonder
keuze staan beide vormen er ("Pracowałem/am"). De keuze blijft in de browser
bewaard. In een les schrijf je zo'n zin als `Pracował{em|am}`: eerst de
mannelijke, dan de vrouwelijke uitgang.

**Voortgang.** Het overzicht toont per les het beste resultaat. Dat staat in
de browser van de leerling. Wie ingelogd is, heeft het ook in zijn account:
op een ander toestel staat het er dan weer, samen met de keuze *on/ona*. Wat
al in de browser stond, gaat bij het inloggen mee naar het account.

**Een account (optioneel).** In de kop staat *Zaloguj się*. Een leerling maakt
een account met een gebruikersnaam, een e-mailadres en een wachtwoord van
minstens 12 tekens, en krijgt een mail met een link om het adres te
bevestigen. Inloggen kan meteen, ook voor de bevestiging. Op *Moje konto*
staan naam en adres, het aantal gedane lessen, uitloggen en *Usuń konto*:
daarmee verwijdert de leerling zelf zijn account en alles wat erbij bewaard
is, na nog één keer het wachtwoord. Uitloggen wist ook de voortgang in die
browser, zodat een volgende leerling op hetzelfde toestel schoon begint; in
het account blijft ze staan. Wat de site bewaart, staat op de pagina
*Prywatność* (`/pl/account/privacy`). Een leerling die er niet meer in komt,
gebruikt *Nie pamiętasz hasła?*; als redacteur kun je onder `/admin/users`
een account verwijderen.

**Voorpagina.** De voorpagina is de pagina `home`: bewerk haar in de studio
(`/admin/page/edit/home`). De widget *Continue where you left off* (`verder`)
toont hoeveel lessen de bezoeker heeft gedaan en een knop naar de volgende;
voor een nieuwe bezoeker is dat "Zacznij od lekcji 1". Bestaat de pagina
`home` niet, dan opent de site op het lessenoverzicht.

**Contact.** In de voet staan *Kontakt* en *Prywatność*. Een bericht via het
contactformulier komt per mail bij het adres dat op de server is ingesteld;
naam en e-mailadres zijn niet verplicht. Wie een adres invult, kun je met
*Beantwoorden* direct terugschrijven. Berichten worden niet op de site bewaard.
Komt een bericht niet aan, kijk dan eerst in de spammap van de mailbox die het
ontvangt. De server houdt per inzending alleen bij wat ermee gebeurde
(verstuurd, mislukt, tegengehouden), niet wie schreef of wat.

**Grammatica.** Naast de lessen staat een naslagwerk: *Gramatyka* in het
menu, `/pl/nederlands/grammatica`. Elk onderwerp geeft de vormen op een rij:
een tabel, de regel, de uitzonderingen, kort gehouden. Vetgedrukte
Nederlandse woorden zijn gestippeld onderstreept; een klik laat ze horen (met
de stem van de browser). Onder *Inaczej niż po polsku* staat hoe het Pools
het anders doet, en onderaan in welke lessen het onderwerp voorkomt. Een
onderwerp over een verschil tussen de talen als geheel (het Pools heeft geen
lidwoorden) staat in het overzicht in een eigen groep. Een les met een
onderwerp linkt ernaar onder *Zauważyłeś?*: "Więcej na ten temat".

De onderwerpen staan onder *Taal → Grammatica*. Elk heeft een `soort`
(`regel` of `verschil`), een `groep` (werkwoorden, naamwoorden,
voornaamwoorden, zinsbouw) en `volgorde`, en per taal van de site (`pl`,
`nl`) een `titel`, een zin `kort` voor het overzicht, de `tekst` (Markdown,
met tabellen) en eventueel `anders`. Een les wijst naar een onderwerp met
`grammatica: [nl-tegenwoordige-tijd]`. Een onderwerp verschijnt pas als het
in de taal van de site een titel en een tekst heeft.

**Een woord opzoeken.** *Słowa* in het menu (`/pl/nederlands/woorden`) is
een zoekveld voor Nederlandse woorden. Al tijdens het typen verschijnen de
woorden die passen: "hu" geeft *het huis · de huizen*, *de hulp*, *huilen*…
Een zelfstandig naamwoord toont *de* of *het*, het meervoud en het
verkleinwoord. Een werkwoord toont de tegenwoordige tijd (ik, jij, hij/zij,
wij/jullie/zij), de verleden tijd, het voltooid deelwoord met *hebben* of
*zijn*, en of het regelmatig is. Je kunt ook op een vorm zoeken: "liep" vindt
*lopen*. Elke vorm is aan te klikken om te horen.

De lijst heeft 2000 zelfstandige naamwoorden en 450 werkwoorden, ongeveer tot
niveau B1, gekozen op hoe vaak ze in gesproken Nederlands voorkomen. De
vormen komen uit Wiktionary. Een fout herstel je in
`sites/taal/woorden/nl-aanvullingen.json`: `hulp` (hebben, zijn of beide),
`houd` (een woord dat erin moet) en `weg` (een woord dat eruit moet). Daarna
maak je de lijst opnieuw met `scripts/woorden-maken.ts` (zie het commentaar
bovenin). De lijst staat in de repo, niet in de admin: een wijziging gaat mee
met de volgende uitrol.

**Een Pools woord opzoeken.** De Poolse cursus heeft hetzelfde: *Woorden* in
het menu (`/nl/polski/woorden`). Je typt een Pools woord in welke vorm ook:
"sklepie" vindt *sklep*, "poszłam" vindt *pójść*. Poolse tekens hoeven niet
("poszlam" werkt ook). Wat je ziet:

- bij een zelfstandig naamwoord: *ten*, *ta* of *to* met het woord (dat laat
  het geslacht zien), en een tabel met de zeven naamvallen in enkelvoud en
  meervoud;
- bij een werkwoord: het aspect (onvoltooid of voltooid) met het werkwoord van
  het andere aspect als knop (*robić* ↔ *zrobić*), de vormen voor ja, ty,
  on/ona, my, wy, oni/one, en de verleden tijd voor een man en een vrouw. Bij
  een voltooid werkwoord heet de eerste tabel *Toekomende tijd*, want *zrobię*
  betekent "ik zal doen";
- de betekenis, kort en in het Engels: de lijst komt uit de Engelse
  Wiktionary en heeft geen Nederlandse vertaling.

De lijst heeft zo'n 2500 zelfstandige naamwoorden en 700 werkwoorden: de
meest gebruikte, plus elk zelfstandig naamwoord en werkwoord uit de Poolse
lessen. Een fout herstel je in `sites/taal/woorden/pl-aanvullingen.json`
(`houd`, `weg`, en `sie` voor werkwoorden die alleen met *się* voorkomen);
daarna maak je de lijst opnieuw met `scripts/woorden-maken-pl.ts`.

**Plaatjes bij de woorden.** In de woordzoekers staat bij een concreet
woord een plaatje (de appel 🍎, *rower* 🚲), ook klein in de lijst met
suggesties. Een woord met twee gewone betekenissen krijgt er twee: *bank*
🏦 🛋, *slot* 🔒 🏰, *zamek* 🏰 🔒. Een abstract woord (*tijd*, *probleem*)
heeft geen plaatje. De plaatjes zijn Fluent Emoji van Microsoft (MIT-licentie)
en staan in `sites/taal/public/beeld/`. Welk woord welk plaatje krijgt, staat in
`sites/taal/woorden/beelden.json`. Een verkeerd plaatje herstel je in
`woorden/beelden-aanvullingen.json`, per taal: `weg` (geen plaatje) of `keuze`
(woord → precies deze emoji, met de code uit Fluent, bijvoorbeeld `1f34e` voor
🍎). Daarna maak je de koppeling opnieuw met `scripts/beelden-maken.ts`; met
`hi` erachter alleen die van het Hindi, de andere talen blijven dan zoals ze
zijn. Het Hindi koppelt alleen op de naam van een emoji (`"trefwoorden":
false`): de trefwoorden in het Hindi zijn te ruim (*chintā*, zorg, gaf 🫦).
Wat er verder bij hoort, staat met de hand onder `keuze`.

Hoe je een goede les schrijft, staat in `sites/taal/SCHRIJFWIJZER.md`.

De 45 lessen staan ook als bestand in `sites/taal/lessen`, de
grammatica in `sites/taal/grammatica`. Het importscript zet ze in de database en overschrijft dan wat in de admin is
gewijzigd. Kies dus per les één plek om te bewerken.

**Audio maken.** Onder *Taal → Audio* staat per les hoeveel zinnen een opname
hebben. De knop *Genereer* zegt vooraf hoeveel opnamen en tekens hij gaat
aanvragen. Dat kost geld per teken, dus:

- alleen wat ontbreekt wordt aangevraagd;
- een zin die een andere les al heeft, wordt overgenomen;
- na het wijzigen van een zin ontbreekt alleen die zin.

Elke zin krijgt twee opnamen, normaal en langzaam. Zolang een opname
ontbreekt, leest de browser de zin zelf voor; de knoppen werken dus altijd.
Staat er *Wacht op de sleutel*, dan is op de server geen sleutel voor
tekst-naar-spraak ingesteld.

**Op een andere pagina.** De widgets *Lesson dialogue* en *Lesson exercises*
tonen de dialoog of de oefeningen van één les op een gewone pagina. Vul bij
`les` het id in. `ui` is de taal van de knoppen; leeg is de steuntaal van de
les.

De Poolse teksten zijn een eerste vertaling en moeten nog worden nagelezen.
Tot dan vraagt de site zoekmachines om haar niet op te nemen.

## imprint-engine.nl: de vaste pagina's

Het menu van imprint-engine.nl heeft zes items: Mogelijkheden, Gemaakt met
Imprint, Plugins, Widgets, Website laten bouwen en Over. Mogelijkheden,
Website laten bouwen en Over zijn vaste pagina's in de code; de andere drie
bewerk je in de studio.

**Over** (`/over`) vertelt wie Imprint maakt (een product van Paratmos, het
bedrijf van Mark Westbroek), wat een opdrachtgever zeker heeft (open source,
zelf te hosten, inhoud met historie mee te nemen) en waar het merk vandaan
komt. De oude adressen `/praktijk` en `/merk` sturen door naar de galerij en
naar het merk op de Over-pagina.

## imprint-engine.nl: de galerij "Gemaakt met Imprint"

De pagina **/gemaakt-met** toont de sites die op Imprint draaien, met één widget:
**Gemaakt met Imprint** (`showcase`). Elke site is een item in die widget:

- **naam** en **tagline** (één regel: wat voor site het is);
- **markdown**: wat deze site over Imprint laat zien;
- **url**: het publieke adres. Laat het leeg voor een besloten site; de kaart
  krijgt dan geen link en een slotje in plaats van een schermafbeelding;
- **image**: de schermafbeelding, uit de beeldbibliotheek of een pad onder
  `/showcase/`;
- **plugins**: de namen van de plugins die de site gebruikt. Leeg betekent
  "alleen pagina's en widgets";
- **theme**: het thema in een paar woorden (kleuren, lettertypen);
- **status**: `live`, `besloten` of `in aanbouw`.

Een site toevoegen of de volgorde wijzigen doe je in de studio, in de zijbalk
van de widget. De cijfers in het blok "In cijfers" op dezelfde pagina tel je
zelf bij.

## imprint-engine.nl: de plugincatalogus

De pagina **/plugins** toont de plugins met de widget **Plugincatalogus**
(`plugins`). De pagina heeft er drie, één per groep (Inhoud, Samen,
Vakgebied); elke widget heeft een **title**, een **intro** en per plugin een
item:

- **name**: de korte naam van de plugin, zoals in `plugins:` (bijvoorbeeld
  `wiki`). Dit is ook het anker van de kaart: de plugins in de galerij
  linken naar `/plugins#wiki`. Gebruik in de galerij dus dezelfde naam;
- **title** en **tagline**: de naam die een bezoeker leest en één regel
  over wat de plugin toevoegt;
- **markdown**: wat hij doet;
- **brings**: wat er meekomt (contenttypen, widgets, pagina's, schermen),
  één regel per punt;
- **image** en **imageAlt**: een beeld van de plugin in gebruik (uit de
  beeldbibliotheek of een pad onder `/plugins/`) en wat erop staat. Een klik
  opent het beeld op volle grootte;
- **sites**: de sites die hem gebruiken, met de **name** uit de galerij en
  een **url**: het adres op die site waar de plugin te zien is (bijvoorbeeld
  `https://paratmos.nl/begrippen`). Zonder url gaat de link naar de galerij.
  Geen sites betekent "nog geen live site";
- **source**: het adres van de code;
- **tryUrl**: waar je de plugin zelf kunt proberen, een adres op de demo
  (bijvoorbeeld `https://demo.imprint-engine.nl/groups`). De kaart toont dan
  "Probeer het in de demo".

Komt er een site bij die een plugin gebruikt, werk dan beide pagina's bij:
de plugin bij de site in de galerij, en de site bij de plugin in de
catalogus. De cijfers in "In cijfers" tel je zelf bij.

## imprint-engine.nl: de widgetcatalogus

De pagina **/widgets** toont alle standaardwidgets met één widget:
**Widgetcatalogus** (`widgets`). Die houd je niet bij: hij leest de
bibliotheek uit op het moment dat de site wordt gebouwd. Per widget staan er
de naam, de versie, de regel uitleg (dezelfde als in de zijbalk van de
studio), een voorbeeld dat door de echte viewer is getekend in het thema van
de site, en uitklapbaar de velden.

Wat je in de studio instelt:

- **title** en **intro**: de kop en de regel erboven;
- **exclude**: namen van widgets die je niet wilt tonen;
- **fieldsLabel**, **requiredLabel**, **noExampleLabel**: de vaste teksten.

De uitleg en de voorbeelden komen uit de code en zijn Engels. Een widget
zonder voorbeeld (bijvoorbeeld de kaart of de video) zegt waarom: hij heeft
een bestand, het netwerk of inhoud van de site nodig. Een nieuwe widget
verschijnt na de eerstvolgende uitrol vanzelf; alleen de cijfers in "In
cijfers" tel je zelf bij.

## help.imprint-engine.nl: deze handleiding

Deze handleiding is zelf een imprint: **https://help.imprint-engine.nl**. Elk
`##`-hoofdstuk van `docs/handleiding.md` is daar een pagina, in een map
(Aan de slag, Pagina's en inhoud, Samen, Per site, Voor gevorderden). Een
pagina houdt haar adres zolang de titel van het hoofdstuk gelijk blijft, dus je
kunt er gerust naar linken, ook naar een kopje erin
(`…/inloggen-account#wachtwoord-kwijt`). Linksboven op elke pagina staan de
afdrukknoppen: de pagina, de map of de hele handleiding als pdf.

Bewerken doe je niet op de site maar in het bestand: wie iets aan Imprint
verandert, schrijft het hoofdstuk erbij, en bij de volgende uitrol van de
help-site staat het online. Elke wijziging wordt daar een nieuwe versie van de
pagina, zodat ook de handleiding haar geschiedenis heeft.

- **Een nieuw hoofdstuk** komt vanzelf online. Zonder regel in `FOLDERS`
  (`sites/help/scripts/handleiding.ts`) staat het in de map *Overig*; zet het
  daar in de juiste map.
- **Een titel wijzigen** geeft de pagina een nieuw adres; pas dan ook de regel
  in `FOLDERS` aan (een test wijst je erop).
- **Een hoofdstuk weghalen** haalt de pagina van de site; haar geschiedenis
  blijft bewaard.

## demo.imprint-engine.nl: de demo

De demo is een verzonnen buurttuin, **De Wilg**, waar iedereen Imprint kan
proberen zonder account. Alles wat bezoekers maken, verdwijnt om de zoveel
tijd: dan staat de tuin er weer zoals hij begon. De beheerder maakt de demo leeg
als hij te vol raakt.

imprint-engine.nl verwijst naar **/probeer** vanuit het menu ("Probeer"), de
voorpagina, /mogelijkheden en /widgets (vaste tekst of de pagina `widgets` in
`sites/imprint/content/pages`) en vanuit plugins met een `tryUrl`.

Op **/probeer** kies je:

- **Naar de studio**: je wordt redacteur en komt op de pagina *Speeltuin*.
  Bouw een pagina, sla op, en andere bezoekers zien hem tot de demo weer
  wordt leeggemaakt. Je kunt ook berichten, evenementen, groepen en begrippen
  bewerken. Menu, thema, instellingen, gebruikers en bestanden niet: daar
  zie je "Niet in de demo".
- **Inloggen als Sanne** of **als Joris**: twee leden. Sanne beheert de
  Moestuinploeg en heeft een aanvraag van Joris klaarstaan; Joris beheert de
  Bijenwerkgroep. Meld je aan voor een evenement, zet een kanttekening bij een
  zin in een bericht, of keur als Sanne de aanvraag goed. Open de ander in een
  privévenster om te zien wat die ziet.

Met het palet rechtsboven kies je een van vijf thema's: Buurttuin, Zomer
(warmer en breder), Herfst (met een schreefletter), Avond (donker) en Hoog
contrast. Zo zie je dat een thema kleuren, lettertype en paginabreedte
bepaalt.

Sanne en Joris hebben een bevestigd voorbeeldadres (`@example.org`): zonder
bevestigd adres mag een lid geen kanttekening plaatsen, zich niet aanmelden en
geen lid worden. De demo verstuurt geen mail.

Drie widgets ontbreken in de demo (extern album, API-inhoud en het
modeldiagram via een adres), omdat ze de server iets laten ophalen wat de
redacteur intypt.

Voor de beheerder van de demo is er het account `beheer` (wachtwoord alleen
in `.env` op de VPS). De inhoud waarmee de tuin na het leegmaken begint, staat in
`sites/demo/scripts/demo-content.ts`: wil je iets blijvend veranderen, dan
daar, niet in de admin.

## markwestbroek.nl: de patchbay

De voorpagina van markwestbroek.nl is één widget, **Patchbay**: links de
bronmodule met je naam, daarnaast per activiteit een module, met een
patchkabel van uitgang naar module. Je bewerkt hem in de studio zoals elke
widget.

- **Module toevoegen of weghalen**: in de lijst *modules*. Per module: titel,
  een regel tekst, de URL (leeg = geen link, bijvoorbeeld voor iets dat nog
  komt; een volledige URL naar een andere site opent in een nieuw tabblad,
  zodat het rack openblijft), het adres zoals het op de module staat, het label bij de uitgang op de
  bronmodule (een paar hoofdletters) en de kabelkleur.
- De kabels tekenen zichzelf; je hoeft niets te plaatsen. Vier modules per rij
  naast de bron; een negende module begint een derde rij.
- De kop en de inleiding boven het rack zijn velden van dezelfde widget.

**Contactformulier.** De widget *Contactformulier* zet een formulier op de
pagina (naam, e-mailadres, bericht). Het bericht komt per mail bij jou aan; je
adres staat nergens op de site. Het veld *anker* is de naam waar een knop naar
kan springen (`#contact`); *taal* zet de labels en meldingen in het Nederlands
of het Pools.

**Een pagina in een andere taal.** Een vertaling is een eigen pagina onder de
oorspronkelijke, met de taalcode als laatste deel van de slug: `woonwagen/pl`
is de Poolse versie van `woonwagen`. Zo'n pagina wordt als Pools (of `en`,
`de`) gemarkeerd, zodat een schermlezer hem goed uitspreekt.

De woonwagen staat als gewone pagina onder `/woonwagen`; het adres
woonwagen.markwestbroek.nl stuurt daarheen door.

## lichtdraad.nl: films en liedjes

Op lichtdraad.nl is elke film een gewone pagina onder `films/`, met een
video-widget, een tekst en bij een liedje een audio-widget met de muziek zonder
melodie. De site heeft vier eigen widgets:

- **Film in de lijsten**: staat op de pagina van de film zelf, met de korte tekst,
  het beeld en het *jaarfeest*. De voorpagina, *Films* en *Liedjes* halen hun
  gegevens hieruit. Op de filmpagina zie je alleen de regel met soort en feest.

- **Opening**: een filmbeeld over de volle breedte, met titel, tekst en knop.
  Bedoeld als eerste widget; *onderKop* schuift het beeld onder het menu door.
  Laat je de titel leeg, dan toont hij de film die nu aan de beurt is.
- **De draad**: films onder elkaar, het beeld om en om links en rechts. De
  lichtdraad tekent zichzelf, ook als je films toevoegt, weghaalt of verplaatst.
  Laat je de lijst leeg, dan staan alle films erin; *zonderEerste* laat de film weg
  die al in de opening staat.
- **Liedjes**: de donkere strook met liedjes. Een lege lijst vult zich met de films
  waar *liedje* is aangevinkt. Vul je zelf in, laat dan de URL leeg als een liedje er
  nog niet is, en zet in *noot* bijvoorbeeld "komt nog".

**De volgorde volgt het jaar.** Bovenaan staat het liedje van het jaarfeest dat nu
of als eerste komt, daarna de volgende feesten. Films zonder feest staan achteraan.
De dag na het feest schuift het volgende naar voren (de pagina's verversen elk
uur). Alles blijft het hele jaar te bekijken. Pasen, Pinksteren en de andere
bewegende feesten rekent de site zelf uit.

**Proeven.** Experimenten staan apart, onder `proeven/`. Ze komen niet vanzelf op de
voorpagina, bij *Films* of bij *Liedjes*, en niet in het menu; de link staat op *Over*.
Een nieuwe proef zet je zelf in de widget *De draad* op de pagina *Proeven*. Zit er
flitsend licht in, zet dan een waarschuwing (widget *Callout*) boven de film en noem
het ook in het overzicht. Meer dan drie flitsen per seconde plaatsen we niet.

**Een film toevoegen.** Een film upload je niet in de admin: het bestand moet
eerst op de server staan (zie de README van de site). Daarna:

1. Zet een stilstaand beeld uit de film in *Media*.
2. Maak een pagina `films/<naam>` met een video-widget: de URL is
   `/media/<bestand>.mp4`, de *poster* is het beeld.
3. Zet op die pagina de widget *Film in de lijsten*: tekst, beeld, een breed
   *openingBeeld* zonder tekst, het jaarfeest, en vink *liedje* aan bij een liedje.
   De film staat dan vanzelf op de voorpagina, bij *Films* en bij *Liedjes*.
4. Sluit de pagina af met een tekst-widget *Bronnen*: wie de tekst en de muziek
   maakte en waar je ze vond, wie de film maakte, en met welke instrumenten het
   is gespeeld. Een MusicBrain-klank heeft een eigen adres om naar te linken:
   `musicbrain.nl/patches/<naam>`.

Vervang je een film, geef het nieuwe bestand dan een andere naam; anders zien
bezoekers nog een tijd de oude.

## paratmos.nl: pagina's, blog, kennisbank en begrippen

De site van Paratmos bestaat uit vier soorten inhoud, elk met een eigen plek
in de admin:

- **Pagina's** (Werkwijze, Diensten, Ervaring, de cases, Over, Contact):
  onder *Pages*, te bewerken in de studio. Een case is een pagina onder
  `ervaring/`, bijvoorbeeld `ervaring/kvk`.
- **Blog**: onder *Posts*. Een post heeft een titel, een samenvatting (voor
  de lijsten), de tekst, een datum en tags. Hij verschijnt op `/blog` en in
  het blok "Van het blog" op de voorpagina. Er is geen conceptstatus: wat je
  opslaat, staat er.
- **Kennisbank**: onder *Wikis*. Mappen zijn de onderwerpen (Tijd in
  gegevens, Gegevensmodelleren, …), pagina's de artikelen; slepen verandert
  de volgorde. Het adres is `/kennisbank/<map>/<pagina>`. Verwijs vanuit een
  blogpost naar het artikel in de kennisbank voor de verdieping.
- **Begrippen**: onder *Terms*. Een korte omschrijving voor het kaartje en
  eventueel een langere uitleg; het overzicht staat op `/begrippen`.

De voorpagina bestaat vooral uit beeld, met drie eigen widgets:

- **Doorbraak (opening)**: het beeld uit het logo, groot op een donker vlak:
  de boog van de atmosfeer en de koers die erdoorheen breekt. Je vult de kop,
  één regel tekst en een knop in, en eventueel drie korte labels langs de
  koers (aan de voet, op de boog, bij het baken).
- **Drie-eenheid**: processen (boven), gegevens (linksonder) en regels
  (rechtsonder) als gelijkzijdige driehoek, in dezelfde indeling als de
  Common Ground-rolbanner. Per aspect een titel, een regel tekst en de notatie
  (UML, BPMN); langs elke zijde een woord voor het verband; en een lijst
  *omgeving* voor de ring eromheen, met de klok mee vanaf boven. Bij vijf
  namen: boven, rechtsboven, rechtsonder, linksonder, linksboven; op
  paratmos.nl dus diensten bovenaan tussen doelen en visie, en onderaan de
  externe opgave en de externe regels, met daartussen de klanten en
  ketenpartners (een zesde naam komt recht onder de driehoek). Lange namen
  komen op twee regels.
- **Afleiding**: links één model, getekend als een klasse met attributen, en
  rechts wat eruit wordt afgeleid. Je vult de naam van het model, de
  attributen en per afgeleide een label, een titel en een regel tekst in; met
  een URL wordt een afgeleide een link.

**Twee talen.** De site is Nederlands, met een Engelse versie onder `/en`.
Een Engelse pagina heeft dezelfde slug als de Nederlandse (`/diensten` en
`/en/diensten`). Met NL · EN in de kop wisselt de bezoeker van taal; bestaat
de pagina niet in de andere taal, dan gaat de link naar de startpagina van
die taal (de taal staat dan gedempt). Een Engelse pagina bewerk je in de
studio via `/admin/page/edit/<slug>?lang=en`. Let op: in het formulier de taal
van een pagina wijzigen *verhuist* de pagina naar die taal, het maakt geen
vertaling. Het Engelse menu is een eigen menu (`main` in het Engels). Blog,
kennisbank en begrippen zijn alleen Nederlands.

Bezoekers zoeken over alles heen op `/search` (ook bereikbaar als `/zoeken`).
Zolang de teksten concepten zijn, vraagt de site zoekmachines om haar niet op
te nemen.

## pi-utrecht.nl: de praktijksite

De site van de praktijk voor Postural Integration heeft alleen pagina's:
*Over PI* (de startpagina), *Waarom PI*, *Een traject*, *Kennismaken*, *Over
mij*, *Links* en *Contact*. Je bewerkt ze onder *Pages* in de studio.

- **Twee talen.** Elke pagina bestaat in het Nederlands en het Engels, met
  dezelfde slug (`/traject` en `/en/traject`). De Engelse versie bewerk je via
  `/admin/page/edit/<slug>?lang=en`; het Engelse menu is een eigen menu
  (`main` in het Engels). Met NL · EN in de kop wisselt de bezoeker naar
  dezelfde pagina in de andere taal.
- **Opening**: de bovenkant van de startpagina. Een brede foto over de hele
  breedte, met daaronder op een zandkleurige band de kop, één regel en één
  knop. De foto kies je uit de beeldbibliotheek of geef je als pad op
  (`/beeld/handen.jpg`); geef ook een korte beschrijving (alt-tekst).
- **Contactformulier**: berichten komen per mail binnen op het adres dat op de
  server is ingesteld; het adres staat nergens op de site. Kies per formulier
  de taal van de labels (nl of en).
- **Levensloop** op *Over mij* is een tijdlijn: per regel een periode, een
  titel en een korte tekst (met links).
- **Leeftijden die vanzelf kloppen**: schrijf in een tekst
  `{{leeftijd:1969}}` en de bezoeker ziet de leeftijd. Met een
  maand (`{{leeftijd:1969-03}}`) of een hele datum (`{{leeftijd:1969-03-15}}`)
  klopt hij ook rond de verjaardag; met alleen een jaar telt 1 januari. Alleen
  het getal komt op de pagina, nooit de datum zelf (ook niet in de broncode).
  De site werkt de pagina's één keer per dag bij, dus op een verjaardag kan de
  nieuwe leeftijd tot een dag later verschijnen.

Oude adressen van de WordPress-site (bijvoorbeeld
`/over-postural-integration/hoe-lang-duurt-een-traject`) sturen vanzelf door
naar de nieuwe pagina. Zolang de site nog niet op pi-utrecht.nl staat, vraagt
hij zoekmachines om hem niet op te nemen.

## De inrichting (Omnium-register)

Een site met de plugin **Omnium** laat de inrichting van e-diensten zien uit
het Omnium-register: e-diensten, hun versies, artefacten, uitrollen en
componenten. Op de inrichtingssite
(https://inrichting.fundament.common-ground-lab.nl) is de **uitleg openbaar**:
de pagina `home` en andere gewone pagina's. Alles onder **`/inrichting`** staat
achter de login. Zet je een registerwidget op een openbare pagina, dan ziet een
bezoeker zonder login daar alleen "zichtbaar na inloggen". Je **leest** hier alleen. Wijzigen gebeurt in Omnium; Imprint
toont wat het register nu weet.

- **Adressen** gebruiken namen, geen nummers, en blijven daardoor geldig als
  het register opnieuw wordt gevuld:
  - `/inrichting/ediensten/<code>` (zolang een e-dienst nog geen code heeft:
    zijn naam; een oude link op naam blijft werken), met daaronder
    `/versies/<versienummer>/uitrollen/<starttijd>`;
  - `/inrichting/artefacten/<soort>/<component>/<identifier>`;
  - `/inrichting/componenten/<naam>`.
- **Opbouw per soort pagina**: maak in de studio een pagina met de slug
  `_view/omnium-ediensten` (of `-edienstversies`, `-artefacten`, `-uitrollen`,
  `-componenten`). Alle pagina's van die soort gebruiken dan die opbouw. Zonder
  zo'n pagina zie je een ingebouwde weergave.
- **Widgets**:
  - *Omnium: gegevens* toont alle gegevens van het record op de pagina;
  - *Omnium: tekening* toont de tekening van een tekening-artefact, of alle
    tekeningen van een bron (logisch model, BPMN, DMN);
  - *Omnium: lijst* toont een tabel met alle records van een soort, of alleen
    de records die bij deze pagina horen (de *koppeling*, bv.
    `artefact_edienstversies` voor de artefacten van een versie), of een lijst
    binnen het record (*veld*, bv. `artefact_traceregels` of
    `uitrol_resultaten`). Met *richting* toon je alleen de **resultaten**
    (`gegenereerd`) of de **bronnen** (`bron`, elk met links naar zijn
    tekeningen). Met *groepeer: component* staan de resultaten per component,
    in de volgorde van de keten.
  - *Omnium: dienstoverzicht* zet de e-diensten tegenover de omgevingen uit
    het register. In elke cel staat de versie die daar het laatst is
    uitgerold, met de uitslag en de datum van die uitrol. De versie (of
    *Niet uitgerold*) opent het paspoort; de uitslag opent de uitrol.
    *Niet uitgerold* betekent alleen dat het register
    geen uitrol naar die omgeving kent. De tabel zegt wat er is uitgerold,
    niet of de dienst er nu werkt. Een nieuwe omgeving of e-dienst in het
    register verschijnt vanzelf als kolom of rij.
- **Inrichtingspaspoort**: één e-dienst op één omgeving
  (`/inrichting/ediensten/<e-dienst>/omgevingen/<omgeving>`, te openen vanuit
  het dienstoverzicht). Het houdt vier dingen uit elkaar:
  - *Gewenst*: nog niet vastgelegd; het register kent geen gekozen versie per
    omgeving.
  - *Laatst uitgerold*: de versie, de uitslag en het tijdstip van de laatste
    uitrol, en wie haar uitvoerde.
  - *Werkelijk waargenomen*: niet gecontroleerd; niets leest terug wat er in
    de componenten staat.
  - *Beschikbaar*: alle versies van de e-dienst. Een nieuwere versie dan de
    uitgerolde is een aanbod, geen fout.

  Daarnaast staan de componenten die de versie vraagt tegenover wat er volgens
  het register op die omgeving draait (*onbekend* = het register weet het
  niet), wat de laatste uitrol per artefact deed en waar het terechtkwam, en
  alle uitrollen naar die omgeving. Meldde de uitrol bij een artefact meer
  stappen, dan staan die als lijst; bij meer dan drie ingeklapt achter het
  aantal (*19 stappen*), te openen met een klik. Onder de naam van een
  artefact staat de *generatie*: het label dat het artefact nu in het
  register draagt. Zo zie je dat de inhoud is vernieuwd terwijl het
  versienummer van de e-dienst gelijk bleef. Het is het label van nu: is het
  artefact na de uitrol opnieuw gemaakt, dan staat de nieuwe er.
- **Live**: bij een formulier staat een link naar het formulier zoals
  inwoners het zien, in Open Formulieren.
- **Beslistabel**: op de pagina van een DMN (de bron en het resultaat voor
  GZAC) staat de beslistabel als tabel: links de invoer, rechts van de dikke
  lijn de uitkomst, per regel een rij met toelichting. Een streepje betekent
  "elke waarde"; boven de tabel staat welke regel telt (de hit policy).
- **Wat draait waar**: bij de componenten, op de pagina van een component en
  boven elk blok resultaten staat welke versie op welke omgeving draait (bv.
  "1.31.0 (cg-test)"). Een vervangen versie blijft in de lijst staan, zonder
  omgeving.
- **Tekening bij het formulier**: op de pagina van een formulier opent een
  klik in de kolom *Uit het model* de tekening in een venster boven het
  formulier, ingezoomd op het veld. Esc (of een klik naast het venster)
  sluit het.
  - Klik je in de tekening op een ander veld, dan spring je naar de vraag
    die daaruit komt. Heeft dat veld geen vraag in dit formulier, dan staat
    dat erboven.
  - Zoomen en schuiven gaat vrij: met het muiswiel zoom je rond de muis, en
    door te slepen schuif je de tekening. Met de knoppen − en + (of de
    toetsen − en +) zoom je ook. *Element* zoomt weer in op het veld, *hele
    tekening* (of 0) toont alles. *Als pagina* opent de losse pagina.
  - Het venster zelf versleep je aan de kop. Met de hoek rechtsonder maak je
    het groter of kleiner. Opnieuw geopend staat het waar je het liet.
- **In de tekening**: klik bij een formuliervraag op het model-element, of in
  de traceregels op "bekijk". Je komt in de kleinste tekening van de bron
  waarin dat element staat (het logisch model, of de BPMN of DMN).
  - Het element krijgt een rode rand en is in beeld gezoomd; de rest wordt
    lichter.
  - Het veld zelf krijgt een gele balk. "Hele tekening" toont alles weer.
  - Een tekening die beëindigd is (een einddatum in het register) telt na
    die dag niet meer mee en staat ook niet meer in de lijsten.
- **Werkplaats** (bij een e-dienstversie: *Open de werkplaats*): de dienst in
  zeven stappen, met bovenaan de stappenbalk. Een groen vinkje betekent dat
  het register voor die stap al iets heeft. Elke stap heeft drie panelen:
  - **Model van deze dienst**: de delen van het model die deze dienst
    gebruikt, met hun velden. Doorgestreept is wat wel in het model staat
    maar door deze dienst is weggelaten. Een klik opent de tekening; *Toon in diagram*
    licht alle delen tegelijk op.
  - **De stap** in het midden. Bij *Velden en vragen* staan de vragen per
    formulierstap, met verplicht, voorwaarde en het modelveld waar ze
    vandaan komen. Klik op een vraag om te zien wat hij raakt. Onder
    *Niet in het formulier* staan de velden die het model wel heeft maar
    deze dienst (nog) niet vraagt.
  - **Effect**: het formulier zoals de inwoner het ziet (probeer de keuzes:
    een voorwaarde werkt meteen; een vraag die nog niet verschijnt staat
    grijs, met wanneer hij verschijnt), de schermen van de behandelaar, en
    *Deze keuze raakt*: alle artefacten die uit dat modelveld komen.
  - *Proces en regels* toont de processen, hun tekeningen en de beslistabel;
    *Voorbeeld* het hele formulier en de behandelschermen naast elkaar;
    *Genereren* de artefacten per generatie en wat er sinds de vorige is
    veranderd; *Uitrollen* de uitrollen (nieuwste bovenaan) en waar het
    draait.
  - **Proefbewerken** (stap 3, *Probeer het formulier te bewerken*): voeg
    vragen toe uit het model (*+ vraag uit het model*: de velden van de
    aanvraag zelf die nog niet gevraagd worden), laat ze weg (✕),
    verplaats ze (↑ ↓, *naar stap…*), zet *verplicht* of een voorwaarde,
    wijzig een label (✎) of voeg een stap toe. Rechts zie je het formulier
    meteen veranderen, met de lijst *Wijzigingen* (ongedaan maken, alles
    terug). Er wordt niets opgeslagen: verlaat je de pagina, dan is het weg.
    Een veld dat het model verplicht stelt, kun je niet weglaten of
    optioneel maken.
  - **Opslaan** (redacteur, zodra het schrijfaccount er is): *Opslaan in de
    eigen versie* zet je wijzigingen in een eigen versie van deze
    dienstversie in de Studio. De eerste keer maakt hij die versie aan.
    Daarna bewerk je verder vanuit die versie; de melding bovenaan zegt
    welke. Het model zelf verandert niet: wat je opslaat, voeg je in de
    Studio samen (*Verschil met MAIN*), en het is nog niet gegenereerd.
    Gaat een wijziging niet meer (iemand anders veranderde het formulier),
    dan staat er hoeveel er wel zijn opgeslagen, en blijft de rest in de lijst.
  - Verder is alles alleen-lezen. *Basis kiezen* en *Specialiseren* kunnen nog
    niet: er is nog geen catalogus van bases en patronen.
  - Het formulier is een eigen weergave, geen ingebed Open Formulieren. Zo
    zie je wat er gegenereerd is, ook als het nog niet is uitgerold.
- **Formulier**: op de pagina van een formulier staat per stap een tabel met
  de vragen. Per vraag zie je wanneer hij verschijnt, uit welk deel van het
  model hij komt en waar het antwoord in het objecttype terechtkomt. Daaronder
  staan de vaste waarden en de logica. De widget heet *Omnium: formulier*.
- **JSON** (een formulierdefinitie, het e-dienstmodel) klap je open als boom.
- **Bronnen en tekeningen** horen bij een versie:
  `/inrichting/ediensten/<code>/versies/<nummer>/bronnen/<soort>/<identifier>`.
  Een resultaat linkt naar de bron waaruit het is gemaakt.
- **Ziet je een melding dat het register het leestoken weigert?** Dan is het
  token verlopen (na hoogstens een jaar) of ingetrokken. De lijsten zijn dan
  niet leeg: ze zijn onleesbaar. Laat het token vernieuwen
  ([deploy-fundament.md](deploy-fundament.md)).

### Omgeving inrichten (wizard)

Via **Omgeving inrichten** in de kopregel kijk je welke componenten in een
omgeving draaien en hoe ze aan het model hangen. Het enige wat de wizard
schrijft zijn koppelingen (stap 5), en alleen als je redacteur bent en de site
een schrijfaccount voor het register heeft; de rest is bekijken.

1. **Installatie**: wat de plugin op het cluster vond (registers, de
   inrichtingstool, databases) en welke ze gebruikt, met de fase van de
   installatie. Kiezen en installeren gebeurt in de plugin, niet hier.
2. **Omgeving kiezen**: vink een of meer namespaces aan (een omgeving kan over
   meer namespaces verspreid zijn) of "Alle", en kies *Scannen*.
3. **Omgeving in beeld**: per laag een kaart per component, met versie, adres,
   of het bereikbaar is en de onderdelen (worker, redis…). Wijkt de versie af
   van wat het register weet, dan staat die ernaast. Met het vinkje *doel voor
   uitrol* kies je de doelen; dat onthoudt alleen je eigen browser.
   Niet-herkende onderdelen staan onderaan. Met *Opnemen als component…* geef
   je zo'n onderdeel een naam, weergavenaam en laag, en de regel waaraan de
   plugin het voortaan herkent: een patroon op de image (zonder tag) of de
   chart. Het formulier begint met het voorstel van de plugin. Het
   controleert of de naam nog vrij is, of er een laag gekozen is en of het
   patroon klopt; herkent het patroon dit onderdeel zelf niet, dan staat er
   een waarschuwing. *Bewaren* onthoudt de keuze in je browser; met *In het
   register opnemen* zet je het onderdeel als nieuwe component in het register
   (naam, laag en herkenningsregel in één keer). Dat kan een redacteur zodra
   de site een schrijfaccount heeft. Bij de volgende scan herkent de plugin
   het onderdeel dan zelf. Weigert het register, dan staat de reden bij de
   kaart, bijvoorbeeld dat de naam al bestaat of dat het schrijfaccount dit
   niet mag.
   Onder de kaarten staat **Opgenomen, nog nergens aan gekoppeld**: componenten
   waar in het register nog niets naar verwijst (geen koppeling, geen artefact,
   geen componentversie) en die alleen een naam, laag en herkenningsregel hebben,
   zoals de wizard ze opneemt. Een verkeerd of proefonderdeel haal je daar weg
   met *Uit het register halen…*; de wizard vraagt eerst of het zeker is, en
   meldt daarna dat hij weg is (ook als het blok daarmee leeg is en verdwijnt).
   Componenten die iemand verder heeft uitgewerkt, staan er nooit tussen.
   Bovenaan staat of de plugin herkende volgens het register of volgens
   haar eigen tabel.
4. **Model koppelen**: nu kan alleen de actuele modelversie.
5. **Koppelingen**: links het model, rechts de doelen met hun koppelingen.
   Lijnen lopen van het stuk model naar de koppeling die het gebruikt; is
   een tak ingeklapt, dan hangt de lijn aan de tak. Wijs een lijn, een
   eindpunt of een modelelement aan en de andere kant licht op; klik een
   koppeling of lijn aan om te zien uit welk deel van het model ze komt.
   *Vastgelegd* is een koppeling die in het register staat; *afgeleid* volgt
   uit de artefacten en kun je hier niet veranderen. Op een smal scherm staan
   de kolommen onder elkaar, zonder lijnen.

   **Lijnen leggen** (redacteur): kies boven het model aan welke e-dienstversie
   een nieuwe lijn hangt (een koppeling geldt voor die versie, voor elke
   gemeente gelijk). Sleep vanaf het bolletje achter een entiteit,
   gegevenselement of veld naar een doel (een veld telt als zijn
   gegevenselement, met het veld in het naampad): de wijziging komt onder *Wijzigingen*, waar je de naam aanpast en op
   *Opslaan* klikt. Een vastgelegde lijn verleg je door een van haar
   eindpunten naar een ander modelelement of een ander doel te slepen; wissen doe
   je met *Lijn wissen…* bij de gekozen koppeling. Verleg je het doel van een
   lijn die je vandaag hebt gelegd, dan telt dat als herstel van een vergissing:
   het oude doel verdwijnt helemaal. Bij een oudere lijn blijft zichtbaar dat
   het doel tot gisteren het oude was. Elke wijziging is één
   registratie in het register; pas *Opslaan* schrijft, *Weg* laat haar vallen.
   Een koppeling die er al is (zelfde e-dienstversie, entiteit en doel) legt de
   wizard niet nog eens.
6. **Transformaties**: wat een koppeling uitvoert. Per transformatie haar
   versies, waar de code staat en voor welke componentversies ze geldt, met
   wat er in deze omgeving draait. Kiezen of maken komt later.

De scan is live: de plugin kijkt op het moment dat je op *Scannen* klikt.
Staat er **Voorbeeld** bovenaan, dan is de scan niet van nu: een opgenomen
scan of een afleiding uit het register. Dat gebeurt alleen als de live scan
niet antwoordt; de melding daarboven zegt dan waarom.

### Diensten: product kiezen en voorstel bekijken

Onder **Diensten** in de kopregel staan twee schermen voor de dienstenmodule.
Daarin maakt een AI-agent later bij een product een modelvoorstel. Allebei
alleen lezen.

**Product of dienst kiezen.** Je zoekt in de landelijke lijst van
productnamen (UPL). Standaard zie je alleen wat een gemeente aanbiedt; met het
vinkje ook de rest. Klik je een product aan, dan zie je:

- wie het aanbiedt, voor wie, en of het een aanvraag, melding of verplichting
  is;
- de **grondslag volgens de UPL**: per grondslag de omschrijving, de link, het
  BWB-nummer en het artikel als die in de link staan, en het begrip (IRI) uit
  de waardelijst. Een grondslag zonder link of zonder artikel staat er ook,
  in de volgorde van de lijst. EU-recht heeft geen BWB-nummer, maar is wel een
  wettelijke grondslag. BWB-nummer en artikel staan er alleen als de link ze
  noemt. De UPL noemt niet altijd alle wetgeving: een regeling
  of verordening die het uitwerkt, ontbreekt vaak.

Vul je een gemeente in, dan zie je wat die gemeente zelf over het product
publiceert (Samenwerkende Catalogi), in drie groepen: beschrijvingen die naar
dit UPL-product verwijzen, beschrijvingen met een UPL-naam die niet meer
bestaat (verouderd), en beschrijvingen zonder UPL-koppeling met de productnaam
in de titel. Veel gemeenten koppelen weinig aan de UPL. De keuze staat in het
adres (`?upl=…&gemeente=…`); er wordt nog niets opgeslagen.

**Voorstel bekijken.** Vul het project-id van een branch in (of volg een link
met `?project=`). Je ziet:

- de diagrammen van het voorstel als plaatje, met daaronder de beschrijvingen
  van wat erin staat (daar zet de agent ook zijn aannames). In een
  beslissingsdiagram staan rechts de verwijzingen van de regels als gele
  kennisbronnen, met een stippellijn naar hun beslissing, bijvoorbeeld
  "Gemeentewet art. 225 (regels 1, 3)". Die tekent alleen deze pagina erbij:
  in de Studio staan ze niet als element in het diagram;
- de **beslistabellen**: de regels van de beslissingen in het diagram en van
  de beslissingen die het voorstel toevoegt of wijzigt, zoals ze nu in de
  branch staan. De kolom **Komt voort uit** zegt per regel waar hij vandaan
  komt, meestal een wetsartikel; de naam linkt naar de wettekst. Heeft een
  regel geen verwijzing, dan staat er *geen verwijzing*. Onder de tabel staat
  hoeveel regels nieuw, gewijzigd of weg zijn ten opzichte van het
  hoofdproject (welke precies, zegt het verschil niet);
- de verschillen met het hoofdproject: wat het voorstel toevoegt, wijzigt of
  weghaalt; wat buiten zijn eigen deel valt; wat alleen in het hoofdproject
  veranderde. Een pijl heet hier "A → B", een verwijzing "regel komt voort uit
  artikel";
- een knop **Open in de Studio**. Elke naam in de lijst opent dat element in
  de Studio.

De plaatjes tonen de actuele stand van de branch, ook diagrammen die net zijn
gemaakt. Lukt dat een keer niet, dan komt het plaatje uit de laatst opgeslagen
stand en staat dat erbij. Bijwerken: open de branch in de Studio en deel daar
een diagram als plaatje; de Studio slaat dan eerst de stand op. Samenvoegen doet de modelleur in de
Studio, niet hier. Mag de site het project niet lezen, dan staat dat er.

## Berichten schrijven als lid

Als lid van een community schrijf je op de community-pagina een **update**
of een **blog** (*Schrijf een bericht*). Het formulier heeft een rijke
editor — tabblad *Visueel* met knoppen voor vet, koppen, lijsten, links en
beelden, tabblad *Markdown* voor wie liever typt — en je kunt een **beeld
bovenaan het bericht** kiezen. Beelden upload je vanaf je eigen apparaat
(jpg, png, webp of gif, hooguit 10 MB); ze komen in de beeldbibliotheek in
de map van je community.

Je eigen bericht bewerk of verwijder je op de community-pagina én op de
pagina van het bericht zelf: daar staat bovenaan "Dit is jouw bericht" met
*bewerken* en *verwijderen*. Beheerders van de community kunnen elk
bericht verwijderen. Een bewerking is een nieuwe versie; wie op je bericht
reageerde krijgt een mededeling dat het gewijzigd is.

## Wie zit er in je community

Als lid zie je op de pagina van je community de sectie **Leden**: de
namen en wie eigenaar of beheerder is (geen e-mailadressen). Niet-leden
zien die lijst niet. Op het overzicht *Communities* staan je eigen
communities bovenaan onder **Jouw communities**.

## Evenementen plannen als lid

Onder **Agenda** op de pagina van je community staat *+ Evenement plannen*.
Vul titel, begin (en eventueel einde), plaats en een beschrijving in; kies
of het online bij te wonen is, of leden zich kunnen aanmelden, en of
iedereen het ziet of alleen de leden. Tijden zijn Nederlandse tijd. De
andere leden krijgen een mededeling. Op de pagina van het evenement zelf
kun je het bewerken of verwijderen; beheerders van de community kunnen elk
evenement verwijderen.

## Een moment prikken (prikker)

Op een site met de prikker staat onder **/prik** een formulier om samen een
moment te kiezen, zonder advertenties en zonder dat deelnemers een account
nodig hebben (een site kan dat adres anders noemen; op agendaas.nl is het **/a**). Op agendaas.nl heet zo'n peiling een *agendaas* (meervoud
*agendazen*); hieronder staat het algemene woord *prikking*.

**Een prikking maken.** Geef een titel, eventueel een toelichting en een
plaats. Kies *Dagen met tijden* (met een duur) of *Hele dagen*. Voeg dagen
toe; een nieuwe dag neemt de tijden van de vorige over, dus "dezelfde tijden
op een andere dag" is één klik. Onder *Instellingen* kies je ja/nee of
ja/misschien/nee, of deelnemers elkaars antwoorden zien, of ze een
e-mailadres moeten geven, tot wanneer antwoorden kan en hoeveel mensen er
per moment maximaal 'ja' kunnen zeggen (voor inschrijven op een tijdslot).
Tijden voer je in je eigen tijdzone in.

**Bevestigen.** Zonder account krijg je een mail met je **beheerlink**.
Door die te openen bevestig je de prikking; pas daarna kunnen anderen
antwoorden. Een prikking die niet binnen twee dagen bevestigd wordt,
verdwijnt vanzelf. Ben je ingelogd met een bevestigd e-mailadres, dan staat
de prikking meteen klaar en zie je beide links direct.

**Rondsturen en antwoorden.** Op de beheerpagina staat de **link voor de
deelnemers**. Wie die opent, ziet de momenten in de eigen tijdzone, vult een
naam in en kiest per moment ja, misschien of nee. Een e-mailadres is
optioneel, tenzij je erom vroeg. De browser onthoudt het antwoord, zodat
de deelnemer het later kan aanpassen of intrekken. Wie een adres gaf, krijgt
ook een eigen wijziglink per mail.

**Invullen vanuit je agenda.** Een deelnemer kan op de pagina om mee te
doen kiezen voor *Vul in vanuit mijn agenda* en een export van de eigen
agenda kiezen (een `.ics`-bestand uit Outlook, Google Agenda of Apple
Agenda; uitleg staat erbij). Bij elk moment staat dan een antwoord klaar:
**nee** als er een afspraak overlapt, **misschien** bij een afspraak onder
voorbehoud (bij een agendaas zonder "misschien": nee), anders **ja**. Bij een
moment van een hele dag: nee bij een afspraak die de hele dag beslaat,
misschien als er overdag iets staat. Vrij gemarkeerde en geannuleerde
afspraken tellen niet mee. Onder elk moment staat wat de agenda zei; dat ziet
alleen de deelnemer. Het bestand wordt niet verstuurd: de browser leest het,
en pas als de deelnemer op *Versturen* drukt, gaan de antwoorden weg. Een
volle plek krijgt geen automatisch "ja". Outlook exporteert standaard alleen
vandaag: momenten buiten de periode van de export krijgen geen antwoord en
"buiten de periode van je export", en vallen ze er allemaal buiten, dan zegt
de pagina dat (met de periode) in plaats van overal "ja" te zetten. Bij
Outlook dus het *Datumbereik* opgeven.

**Of met het adres van je agenda.** In hetzelfde blok kiest de deelnemer
*Agenda-adres* en plakt het gepubliceerde adres van de agenda (Outlook op
het web en de nieuwe Outlook: *Een agenda publiceren* met *Kan zien wanneer
ik bezet ben*; Google: *Geheim adres in iCal-indeling*; uitleg staat erbij).
De server haalt de agenda één keer op en geeft alleen de bezette tijden rond
de momenten terug, zonder onderwerpen; adres en agenda worden niet bewaard.
Met *Onthoud dit adres op dit apparaat* staat het adres in de eigen browser,
zodat de volgende keer één klik genoeg is. Een organisatie kan publiceren
hebben uitgezet; dan blijft het bestand over.

**Achteraf bewerken.** Op de beheerpagina staat onder *Beheer* het blok *De
agendaas bewerken*: titel, toelichting, plaats, "ook online", de sluitdatum
(leeg = geen) en *Momenten toevoegen*. Bestaande momenten blijven staan en
schuiven niet: daar is al op geantwoord. Nieuwe momenten komen op hun plek in
de tijd te staan; wie al antwoordde, heeft daar nog geen antwoord op (in het
overzicht een streepje) en kan dat met de eigen wijziglink aanvullen. De
deelnemers krijgen geen bericht; stuur ze zelf de link opnieuw. Is er al een
moment gekozen, dan kun je alleen de tekst nog wijzigen.

**Uitnodiging versturen.** Heb je een moment gekozen, dan staat op de
beheerpagina het blok *Uitnodiging*. Met *Uitnodiging versturen* krijgt elke
deelnemer die een e-mailadres opgaf een eigen mail met de afspraak voor de
agenda (accepteren kan in het mailprogramma; het antwoord komt bij jou).
Niemand ziet het adres van een ander. Jij krijgt een kopie voor je eigen
agenda. Wie geen adres opgaf, krijgt niets; het blok zegt om hoeveel
deelnemers dat gaat. Versturen gebeurt nooit vanzelf.

Kies je daarna een ander moment, dan heet de knop *Wijziging versturen*: de
afspraak verschuift in ieders agenda in plaats van dat er een tweede bij
komt. Maak je de keuze ongedaan nadat de uitnodiging is verstuurd, dan
verschijnt *Afzegging versturen*; die haalt de afspraak bij de deelnemers
weg.

**Herinnering.** Heeft je agendaas een sluitdatum, dan krijg je een dag van
tevoren één mail met hoeveel deelnemers hebben geantwoord, zodat je de link
nog eens kunt rondsturen. Deelnemers krijgen geen herinnering: wie nog niet
antwoordde, heeft ook geen adres achtergelaten.

**Afspraakpagina: anderen plannen op jouw vrije plekken.** Onder
`/a/afspraakpagina` (link onderaan *Maak een agendaas*) maak je een pagina
waar iemand zelf een moment in jouw agenda kiest. Je geeft op: een titel, het
gepubliceerde adres van je agenda (Outlook: *Een agenda publiceren* met *Kan
zien wanneer ik bezet ben*; alleen bezet/vrij is genoeg), de duur van een
afspraak, de dagen en tijden waarop het mag, de ruimte voor en na een
afspraak, en hoe ver vooraf en vooruit er gepland mag worden. Het adres wordt
bij het maken één keer gelezen; klopt het niet, dan hoor je dat meteen. Net
als bij een agendaas bevestig je de pagina door de gemailde beheerlink te
openen; op de beheerpagina staat de link om te delen.

Een bezoeker met die link ziet alleen de vrije plekken, niets uit je agenda,
kiest er een en vult naam, e-mailadres en eventueel een onderwerp in. Jij
krijgt het verzoek als **uitnodiging in je mail**: Outlook en andere
mailprogramma's tonen *Accepteren / Voorlopig / Weigeren*. Accepteer je, dan
staat de afspraak in je agenda en krijgt de aanvrager jouw antwoord. De site
schrijft dus nooit in je agenda en heeft daar ook geen rechten voor nodig.

Een gepubliceerde agenda loopt soms uren achter. Daarom houdt de
afspraakpagina een aangevraagde plek zelf vast tot de afspraak voorbij is.
Weiger je een verzoek, klik dan op de beheerpagina op *Plek vrijgeven*. De
pagina blijft 90 dagen staan (*90 dagen verlengen* op de beheerpagina);
instellingen wijzigen kan nog niet: maak een nieuwe pagina en verwijder de
oude. Het adres van de aanvrager is niet gecontroleerd; per pagina kunnen er
hooguit 12 verzoeken per dag binnenkomen.

**Kiezen.** De beheerpagina toont de beste momenten bovenaan en het hele
overzicht als tabel. Het beste moment is het moment met de meeste "ja"; bij
gelijke stand telt het aantal "misschien", daarna het minste aantal "nee".
Eén zeker ja weegt dus zwaarder dan twee keer misschien. Zijn er meer
momenten even goed, dan krijgen ze allemaal het label *Beste* en hetzelfde
plaatsnummer, met de melding dat de keuze aan jou is. *Dit moment
kiezen* sluit de prikking voor nieuwe antwoorden; je kunt de keuze
ongedaan maken en de prikking weer openzetten. *Definitief verwijderen*
haalt alles meteen weg.

**Privacy.** Uitleg voor deelnemers staat op **/prik/privacy**. Kort: geen
advertenties of trackers, e-mailadressen van deelnemers ziet niemand op het
scherm, en dertig dagen na het laatste moment is alles echt weg. Er is
geen archief. Bewaar je beheerlink goed: wie hem heeft, beheert de
prikking.

## Mededelingen

De bel in de balk telt wat er nieuw voor je is; klik erop voor je
**mededelingen** (ook via *Mijn account*). Je krijgt er een als:

- iemand reageert op je bericht of een kanttekening bij je tekst maakt;
- iemand je reactie of kanttekening beantwoordt;
- een bericht wijzigt waar je op reageerde of een kanttekening bij maakte
  (kijk of je kanttekening nog klopt);
- iemand in je community een bericht schrijft;
- je verzoek om lid te worden is toegekend of afgewezen; beheerders horen
  het als iemand lid wil worden.

De lijst openen is lezen: daarna staat de teller weer op nul.

**Dagelijkse mail.** Eén keer per dag krijg je een mail met wat er nieuw
voor je is (alleen als je e-mailadres bevestigd is) — nooit een mail per
gebeurtenis. Uitzetten: het vinkje op *Mijn account*, of de afmeldlink
onderaan de mail (één klik, geen inloggen). De mededelingen op de site
blijven dan gewoon staan.

## Reacties (annotaties)

Onder een bericht, een evenement, een term en een wikipagina staat een draad
**Reacties**. Wie mag reageren is per type ingesteld (op de showcase:
leden); een gewone pagina doet standaard niet mee en zet het per pagina aan
met het veld *Annotations* in de pagina-eigenschappen (`off`, `members`,
`public`).

- **Reageren** kan als ingelogd lid met bevestigd e-mailadres; Markdown mag:
  `**vet**`, `_schuin_`, `~~doorgehaald~~`, lijstjes, citaten (`>`), `code`
  en links. Een Enter blijft een nieuwe regel. Koppen, plaatjes en HTML
  worden niet getoond (alleen hun tekst), en links openen in een nieuw
  tabblad. Hetzelfde geldt voor kanttekeningen.
  **Beantwoorden** maakt een antwoord onder de reactie (tot vier niveaus
  diep).
- **Je eigen reactie** kun je bewerken en verwijderen. Een bewerking is een
  nieuwe versie: er staat "bewerkt" bij, en wie de draad mag lezen kan de
  eerdere versies openklappen.
- **Beheerders** (redactie, en de beheerders van de groep waar het item in
  staat) kunnen een reactie **verbergen**; ze blijft bewaard en alleen voor
  beheerders en de schrijver zichtbaar, en kan weer getoond worden.
- **"De tekst is sindsdien gewijzigd"** verschijnt bij een reactie als het
  item ná de reactie een nieuwe versie kreeg: lees de reactie dan met een
  korrel zout, ze ging over een eerdere tekst.
- Wie het item mag lezen mag de draad lezen: reacties onder een
  groepsbericht zien alleen de groepsleden.

### Kanttekeningen bij een passage

Bij berichten, wikipagina's en termen kun je ook **op een stuk tekst**
reageren: selecteer de passage, klik op **Annoteren**, schrijf en kies
**Plaats**. De passage krijgt een markering en je kanttekening staat als
ballon in de kantlijn ernaast; op een smal scherm staan de kanttekeningen
onder de reacties, elk met het citaat erbij. Klik op een gemarkeerde
passage om haar ballon op te lichten. Beantwoorden, bewerken, verwijderen
en verbergen werken als bij gewone reacties.

Verandert de tekst later, dan wordt de kanttekening opnieuw bij haar
passage gezocht: staat de passage er nog (ook als er tekst vóór of na is
bijgekomen), dan blijft de ballon ernaast — met de melding "de tekst is
sindsdien gewijzigd". Is de passage zelf veranderd of weg, dan staat de
kanttekening onder **Bij een eerdere versie van de tekst**, met het citaat
waar ze over ging. Er wordt nooit gegokt.

Alle reacties staan ook in de admin onder **Annotations**, voor moderatie.
Technisch zijn reacties en kanttekeningen *annotaties* (W3C Web
Annotation): één model, met of zonder passage.

## Modules (MusicBrain)

De firmwaremodules (componenten van het soort *software* met een slug die
met `sw-` begint) staan op **/modules**, gegroepeerd per **familie**, met
**tags** om op te filteren. Beide zijn velden van de component (*Content →
Components*): `family` is één naam ("Filters & shapers"), `tags` een lijst in
kleine letters met streepjes ("mutable-instruments"). Meestal zet het
publicatiescript van de firmware ze; je kunt ze ook in het formulier
aanpassen. De volgorde van de families staat in de site
(`src/lib/modules.ts`).

## De patch-pool (MusicBrain)

Patches uit de editor staan op de site als content: onder **Patches** in de
admin, en openbaar op `/patches` (de centrale set), `/patches/lab`
(experimenteel) en `/patches/vragen`. Elke patch heeft een eigen pagina
met beschrijving, het **front** (de speelkant van de patch zoals de editor
hem tekent: de belangrijkste knoppen en aansluitingen, zonder kabels; als
de editor er een meestuurt), demo (de take-widget: audio met pianorol),
downloads (`.patch.json`, `.syx`), een knop **Open in de editor**, de vereisten
(editorversie, firmwarecontract, moduletypen) en de stamboom (afgeleid
van, afgeleiden).

**Voorstellen** komen binnen via de editor (knop *Voorstellen*; een
persoonlijk API-token met de scope *propose patches*). Een voorstel is
**privé**: alleen de inzender en de redactie zien het, ook op de site.
Modereren is het veld **pool** wijzigen in het bewerkscherm; luisteren doe
je op de patchpagina zelf (als redactie zie je ook voorstellen). Naar
`centraal` kan alleen met licentie **CC0** — het formulier weigert anders.
Een **vraag** ("lukt niet, wie helpt?") heeft een vraagtekst en een vinkje
*beantwoord*.

Op een patchpagina opent **▶ Play** de patch meteen in de speelmodus van de editor, **Open in the editor** in de bewerkmodus.

**Beoordelen** doe je onder *Content → Patches → Beoordelen*: per pool
(eerst de voorstellen) een kaart met het front, de demo om te beluisteren,
wat de patch nodig heeft en de downloads. Daaronder de knoppen *Naar
centraal*, *Naar het lab*, *Beantwoord* (bij vragen), *Terug naar voorstel*
en *Afwijzen*. Bij afwijzen geef je een reden op; de inzender ziet die (ook via de API). De patch gaat naar het tabblad *Afgewezen* en blijft daar, zodat hij niet opnieuw wordt ingestuurd; *Terug naar voorstel* zet hem terug.
Centraal is CC0: koos de inzender CC BY, dan kan de patch naar het lab, of
de inzender kiest eerst CC0. Je eigen patch kun je bij het verplaatsen
naar centraal meteen CC0 maken.

**Privé** is een vijfde pool: patches die je vanuit de editor voor jezelf
bewaart, zonder ze voor te stellen. Alleen jij (en de redactie) ziet ze. Met
één statuswijziging vanuit de editor worden ze alsnog een voorstel of een
vraag.

**Een patch bijwerken**: de inzender kan vanuit de editor een nieuwe versie
van zijn eigen patch insturen — dezelfde patch, dezelfde pagina, dezelfde
link; onder *Geschiedenis* staan alle versies naast elkaar. Wat hij niet
meestuurt blijft staan, dus een nieuwe beschrijving laat de tags met rust.
Belangrijk: **een inhoudelijke wijziging zet de patch terug op `voorstel`**,
ook een patch die al in `centraal` of in het lab stond. Hij verdwijnt dus
even uit de openbare lijsten en komt opnieuw langs *Beoordelen* — zo geldt
je oordeel voor de inhoud die er nu staat, en niet voor een naam die ooit
goedgekeurd werd. Verandert er niets, dan gebeurt er niets (een script mag
dus twee keer draaien). Een pool kan de editor nooit zelf zetten, en CC0
kan niemand terugnemen.

**Mappen en tags**: een patch staat in één **map** (het veld *folder*, bij
MusicBrain bijvoorbeeld *Klassiekers*, *FM* of *Drums*); de map is de
indeling. **Tags** zijn zoektermen, en een patch kan er zoveel hebben als
je wilt, in de vorm `as/woord`: `klank/pad`, `sfeer/rustig`,
`tijdperk/jaren-80`. Op `/patches`, in het lab, bij de vragen en in
*Beoordelen* staan de patches per map onder een kopje, met het aantal
erachter; patches zonder map staan onderaan onder *Overig* (op de site:
*Other*). Zolang geen enkele patch een map heeft, staan er geen kopjes.
Boven de lijst staat een **zoekveld** (zoekt in titel, beschrijving, tags,
map, maker en moduletypen; elk woord moet voorkomen) en per as een rij
**tagknoppen**. Twee knoppen binnen één as betekent "of" (pad of lead),
knoppen uit verschillende assen betekent "en" (pad, en uit de jaren 80).
Een knop die met je huidige keuze niets meer zou opleveren wordt grijs en
is niet aan te klikken, zodat je nooit op een lege lijst uitkomt.
*Wissen* zet alles terug. Tags die boekhouding zijn van een script
(MusicBrain: `basisset` en alles wat met `mmb-` begint) staan wel op de
patch en in de API, maar niet als label of knop op de site; in
*Beoordelen* zie je ze nog op de kaart, en zoeken op zo'n tag werkt gewoon.
De map is vrije tekst: een tikfout maakt een
nieuwe map, die je dan vanzelf als apart kopje ziet. De volgorde van de
bekende mappen staat in de configuratie van de site; een onbekende map
komt daarna, op alfabet.

**Een dubbele patch opruimen**: wijs de patch af onder *Beoordelen* en vul
bij **Dubbel van** de slug in van de patch die blijft. De afgewezen patch
verdwijnt uit de openbare lijsten, maar zijn adres blijft werken: de
pagina `/patches/<oude-slug>` stuurt door naar de patch die blijft, en de
editor krijgt die patch als hij om de oude vraagt. Links naar de oude
patch gaan dus niet dood. De andere patch moet openbaar zijn (centraal,
lab of vraag). *Terug naar voorstel* maakt het ongedaan. De oude slug blijft
bezet. Wil je de slug echt terug, dan kun je de patch in het bewerkscherm
**verwijderen**: hij verdwijnt dan van de site (onder *Geschiedenis* terug
te halen), zijn adres bestaat niet meer en een nieuwe patch met dezelfde
titel krijgt die slug weer. Doe dat alleen als je zeker weet dat niemand
naar de patch linkt.

**Hernoemen zonder opnieuw beoordelen**: wijzigt de redactie (rol admin of
editor) alleen de **titel**, de **beschrijving**, de **tags** of de **map**
van een patch, dan blijft hij in zijn pool staan — ook via een script met een
API-token. Je oordeel ging over wat de patch doet, niet over zijn naam. De
link verandert niet mee: het adres van een patch (de slug) blijft wat het
was. Stuurt hetzelfde verzoek ook een nieuw patchbestand, andere vereisten
of een andere licentie mee, dan gaat de patch wél terug naar `voorstel`,
ook voor de redactie. Voor een gewone inzender verandert er niets: ook een
nieuwe titel komt opnieuw langs *Beoordelen*.

Tags: `klank/pad`, `techniek/fm` uit een taglijst (maak de lijsten
*klank*, *techniek* en *stemmen* aan onder Media → taglijsten), of losse
woorden.

## Wachtwoorden invullen

Achter elk wachtwoordveld staat een oogje: klik erop om te zien wat je
typte, nog een keer om het weer te verbergen. Een nieuw wachtwoord vul je
twee keer in (bij een gebruiker toevoegen, je eigen wachtwoord wijzigen,
registreren en herstellen); zijn ze niet gelijk, dan staat dat er meteen
onder en gaat het formulier niet weg. Bij *Add user* mag je het wachtwoord
leeg laten: dan maakt de admin er een en toont het één keer.

## Statistieken

Onder **Overzicht → Statistieken** in de admin staat wat bezoekers doen:

- **Top zoekopdrachten**: wat er in de zoekfunctie van de site is gezocht,
  per periode (7 dagen, 30 dagen, een jaar), met het aantal resultaten.
  Zoekopdrachten die door scanners en bots zijn ingetypt (willekeurige
  lettercodes, pogingen om bestanden van de server te lezen) worden geteld
  maar niet getoond.
- **Zonder resultaat**: wat mensen zochten en niet vonden. Dat is de
  nuttigste lijst: kandidaten voor nieuwe inhoud, of voor een woord dat in
  een bestaande pagina ontbreekt.
- **Automatische vertalingen** (onderaan, zodra de vertaalknop is
  gebruikt): per periode en per dienst het aantal vertalingen, het verbruik
  en bij Claude de kosten in dollars. Dat bedrag is een schatting: tokens
  maal de catalogusprijs. De rekening zelf staat in de Claude Console. DeepL
  rekent per teken binnen een abonnement; daar staat het aantal tekens.
- **Bezoek**: hoeveel bezoekers, welke pagina's, waar ze vandaan komen,
  welke browsers. Het komt uit het logboek van de webserver; er staat
  niets in de pagina's en er zijn geen cookies, dus bezoekers hoeven
  nergens toestemming voor te geven. Het rapport wordt elk uur bijgewerkt.

Er wordt niet bijgehouden wie er zocht of bezocht.

**Exporteren.** Bij de zoekopdrachten staan *Afdrukken / PDF* (kies in het
afdrukvenster "Opslaan als PDF"; de menu's vallen weg) en *CSV (Excel)*
voor de gekozen periode. Bij *Bezoek* opent *Open in nieuw tabblad* het
rapport los; daar druk je het af of bewaar je het als PDF.

## Voor gevorderden

- **Menu's**: onder Menus bewerk je de navigatie; een item wijst naar een
  pagina (kieslijst) of een URL en kan subitems hebben.
- **Relations**: welke verwijzingen tussen contenttypen worden afgedwongen.
  Je kunt kiezen uit alle contenttypen die op deze site actief zijn.
- **Site**: naam, tagline, motto (het regeltje onder het logo; leeg =
  tagline) en links van de site zelf. Op MusicBrain staan die links in de
  footer, elk met een eigen label: `github` → *source*, `docs` → *docs*,
  `releases` → *firmware*, `issues` → *issues*, `editor` → *editor*,
  `discord` → *discord*; een andere sleutel verschijnt onder haar eigen
  naam. Een link weghalen = de sleutel leegmaken.
- Machine-koppelingen (hardware-toolkit die borden publiceert, andere
  systemen die content lezen/schrijven): zie
  [mmb-ingest-guide.md](mmb-ingest-guide.md) en de API-sectie in de README.
