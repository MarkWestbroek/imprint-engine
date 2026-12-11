# help.imprint-engine.nl: de handleiding als imprint

Status: gebouwd 11 december 2026 (`sites/help`). Besluit van Mark op die dag:
**`docs/handleiding.md` is leidend**; de help-site toont álle hoofdstukken,
gegroepeerd.

## Waarom

De redacteurshandleiding stond dubbel: `docs/handleiding.md` (in git, bij elke
wijziging bijgewerkt volgens CLAUDE.md) en een Help-wiki op musicbrain.nl/help
(sinds juli niet bijgewerkt: 12 van de ~38 hoofdstukken). Een bestand op
GitHub leest prima, maar je kunt er slecht naar één onderdeel wijzen, en een
redacteur zoekt er niet in. Een eigen site wel: een pagina per hoofdstuk, een
zoekvak, een vast adres per kopje, en een afdrukversie.

## Opzet

```mermaid
flowchart LR
  MD["docs/handleiding.md<br/>(git, bij elke wijziging)"] -->|npm run build:<br/>import-handleiding.ts| DB[(Postgres help<br/>wiki · folders · pagina's)]
  DB -->|wiki-plugin,<br/>SSG| S["help.imprint-engine.nl<br/>/handleiding/&lt;map&gt;/&lt;pagina&gt;"]
  A["admin van elke site<br/>knop Help"] --> S
```

- **Een imprint zonder admin.** `sites/help` zet alleen `wikiPlugin()` aan.
  Wat er staat, staat in het bestand; een admin zou wijzigingen toelaten die
  de volgende build overschrijft.
- **De build importeert.** `npm run build` is `import-handleiding.ts && next
  build`. Op de VPS heeft de build de database (BuildKit-secret), dus een
  gewone `SITES=help ./deploy.sh` publiceert de handleiding zoals hij in git
  staat. Zonder `DATABASE_URL` (CI, lokaal zonder database) slaat de import
  over en bouwt de site een lege start. `.dockerignore` sluit `docs` uit, behalve
  `docs/handleiding.md` (een test bewaakt die uitzondering).
- **Via de store, met historie.** Het script schrijft met `putItem`, en alleen
  waar iets veranderde: de geschiedenis van een pagina is die van haar
  hoofdstuk. Een hoofdstuk dat uit het bestand verdwijnt, wordt verwijderd
  (`deleteItem`; de historie blijft).
- **Indeling.** Elk `##`-hoofdstuk is een pagina; de tekst vóór het eerste
  hoofdstuk is *Over deze handleiding*. De map staat in `FOLDERS`
  (`sites/help/scripts/handleiding.ts`); een hoofdstuk zonder regel komt in
  *Overig*, zodat niets verloren gaat. Een test faalt als `FOLDERS` een titel
  noemt die niet meer bestaat (een hernoemd hoofdstuk).
- **Adressen.** De slug komt uit de titel (`slugify` van de wiki-plugin), dus
  een pagina houdt haar adres zolang de titel gelijk blijft. Kopjes krijgen een
  id van de engine (`Markdown`); `#anker`-links in het bestand wijzen naar de
  pagina met dat kopje, links naar andere repo-bestanden naar GitHub.
- **Zoeken** is de standaardzoekpagina van de engine over `wiki-page`.
- **Huisstijl** van imprint-engine.nl (palet, Fraunces/Manrope, merkteken);
  het accent is het donkere koraal, voor contrast van links in lopende tekst.

## Wat bouwers doen

Niets extra: het hoofdstuk in `docs/handleiding.md` schrijven, zoals al
afgesproken. Alleen bij een nieuw hoofdstuk één regel in `FOLDERS` als het niet
in *Overig* hoort, en bij een hernoemd hoofdstuk die regel aanpassen.

## musicbrain.nl/help

De oude Help-wiki op musicbrain.nl/help verwijst sinds 11 december 2026 door
(Caddy, `deploy/vps/Caddyfile.snippet`): elke oude pagina naar haar hoofdstuk
op help.imprint-engine.nl, andere adressen onder `/help` naar de voorpagina.
Caddy vangt het af voordat MusicBrain het verzoek ziet; de wiki-content blijft
in de database staan, met haar historie.

## Niet gedaan (nog)

- **Oude adressen bij een nieuwe titel**: een hernoemd hoofdstuk krijgt een
  nieuw adres; het oude geeft 404 (met zoekvak). Een aliaslijst kan later.
- **Contextuele hulp** in de admin (veldhulp, "Meer…"-links naar een pagina):
  backlog, "Hulp in de admin".
