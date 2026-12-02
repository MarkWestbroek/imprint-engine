# Architectuur van Imprint als Omnium-project

De architectuur van Imprint staat als model in Omnium, in het project
**Imprint architectuur** op de Omnium-instantie van Mark. Dat project is de
bron; deze map is de back-up en het recept waarmee het is gemaakt. De
lopende tekst met mermaid-diagrammen blijft [architecture.md](../architecture.md).

Het model beschrijft de huidige werking (code van 2 december 2026, v0.16.0),
niet de ontwerpen uit `docs/design/`.

## Wat erin staat

| Map | Taal | Inhoud |
|---|---|---|
| **1 Use cases** | Use case | Vier diagrammen: *Publiek: lezen en meedoen*, *Redactie: beheren en bewerken*, *Bouwen: samenstellen en uitrollen*, *Koppelen: systemen rond een site*. 37 use cases, primaire actoren links, systemen die meedoen rechts. |
| Uitwerkingen (onder hun use case) | Sequence, Activity | Pagina tonen; besloten pagina tonen (PEP en PDP); pagina bewerken in de studio (activity) en opslaan (sequence); item opslaan; inloggen; board-spec ingest; uitrol met deploy.sh; plugin aanzetten. |
| **2 Architectuur** | ArchiMate | *Lagen en hoofdcomponenten* (Engine, Bibliotheek, Backend, Site), zes functionele views (publiceren, beheren, opslag, toegang, samenstellen, koppelingen), *Imprints en hun plugins*, en drie technologieviews (gebruik op de VPS, uitrol op de VPS, uitrol op Fundament). |
| **3 Gegevens** | UML, State machine | *Contentmodel: item, pagina en widgets*, *Gebruikers en toegang (AuthZEN)* en de *Levensloop van een versie van een content-item*. |

Elk element staat één keer in het model en op meer views. Vanaf het hoofdbeeld
klik je door naar de functionele view van een hoofdcomponent. Hostnamen,
accounts en geheimen staan niet in het model.

## Bestanden

- `imprint-architectuur.studio-project.json`: export van de stand in Omnium
  (werkbestand `studio-project` v3). Terugzetten in een Studio: *Project →
  Importeer project…*.
- `plannen/`: de plannen waarmee het model is opgebouwd, in volgorde.
  `NN-*.json` met `diagrammen`/`elementen`/`connectoren` zijn plannen voor
  `model_wijzigen`; `02-views.json` en `05-views-technologie.json` zijn
  invoer voor `views-ops.mjs`.

## Bijwerken

Het gereedschap staat in de Omnium-repo (`tools/omnium-mcp`): de MCP-tool
`model_wijzigen`, of `arch-driver.mjs` met een API-token uit een
omgevingsvariabele. Draai een plan altijd eerst als voorstel en lees wat er
onder "Weggelaten" of "NIET GEDAAN" staat.

```
node tools/omnium-mcp/arch-driver.mjs <basis> <gebruiker> <token-env> plan "Imprint architectuur" "<map of />" <plan.json>            # voorstel
node tools/omnium-mcp/arch-driver.mjs <basis> <gebruiker> <token-env> plan "Imprint architectuur" "<map of />" <plan.json> toepassen
node tools/omnium-mcp/arch-driver.mjs <basis> <gebruiker> <token-env> export "Imprint architectuur" docs/architectuur/imprint-architectuur.studio-project.json
```

Wat we onderweg leerden:

- **Een relatie tussen twee views sleept het doel mee** naar de view van de
  bron, en `model_wijzigen` kan niets van een diagram halen. Daarom zet
  `plannen/views-ops.mjs` per view precies de bedoelde elementen
  (`02-views.json`); daarna draait een opstelplan de layout.
- **Aggregatie is in ArchiMate voorbehouden aan groupings** (lidmaatschap van
  een container). Tussen gewone componenten: compositie.
- **Sequence**: per diagram elk paar levenslijnen per berichttype één keer, en
  geen zelf-berichten; de plancontrole laat de rest vallen. De volgorde in het
  plan is de volgorde van boven naar beneden.
- **Layout**: draai een opstelplan (`03`, `06`) niet opnieuw als de layout in
  de Studio met de hand is verfijnd.
- Na elke wijziging: een verse export in deze map.
