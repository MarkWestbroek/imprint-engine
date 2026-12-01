# Content-API

Dezelfde `ContentStore` als de pagina's, maar dan als JSON over HTTP: voor
externe consumenten (andere sites, scripts, productprojecten). De voorbeelden
komen van MusicBrain; welke typen een site aanbiedt hangt af van de
contenttypen in haar `imprint.config.ts`.

## Lezen (GET, publiek, alleen gepubliceerde content)

```
GET /api/content                    index van endpoints
GET /api/content/site               site-config
GET /api/content/products[/slug]    producten
GET /api/content/components[/slug]  componenten (herbruikbaar, kunnen nesten)
GET /api/content/board-specs[/slug] bord-documentatie (?component=…)
GET /api/content/releases           releases (?project=… of ?product=…)
GET /api/content/itinerary/<prod>   afgeleide component-itinerary van een product
GET /api/content/pages[/slug]       pagina's incl. widget-layout (?prefix=posts/)
GET /api/content/menus/<naam>       menu
```

Overal bruikbaar: `?lang=nl` (fallback EN), `?asOf=2026-01-01` (tijdreizen,
S5) en `?drafts=1` (alleen met admin-sessie).

## Schrijven (POST, voor productprojecten)

Stuur `Authorization: Bearer <INGEST_TOKEN>` (zie `.env.example`). De
write-API staat **standaard uit**: zolang `INGEST_TOKEN` leeg is, wordt elke
POST geweigerd. Zet het token in de omgeving van de draaiende app (lokaal
`.env.local`, op de VPS het env-bestand van de site) en herstart de app.

```
POST /api/content/<type>/<slug>   één item (body = de content)
POST /api/content                 bundle: { product?, components?, releases? }
POST /api/ingest/board-spec       multipart: doc (JSON) + de asset-bestanden
```

Ingestbare typen bij MusicBrain: `product`, `component`, `board-spec`,
`release`, `page`. Elke post loopt door de zod-validatie en wordt een nieuwe
bitemporale versie (dus volledige historie en rollback, ook voor
machine-posts). Voorbeeld: een hardware-repo post in één keer zijn product,
zijn (geneste) componenten en een release met per component de meegeleverde
versie.

De how-to voor consumers staat in [mmb-ingest-guide.md](mmb-ingest-guide.md).

## Assets

Bord-renders en pinout-SVG's gaan via de multipart-ingest: de `doc`-JSON
verwijst naar bestandsnamen, de backend slaat elk bestand op via de
**AssetStore** en herschrijft de namen naar URL's. De AssetStore
**content-hasht** de bestandsnaam (`render-top.<sha8>.png`), dus opnieuw
publiceren met nieuwe bytes geeft een nieuwe URL. De lange `immutable`-cache
blijft daardoor correct én vers.

Er zijn twee backends achter dezelfde sleutels: schijf (`ASSET_ROOT`,
geserveerd via `/api/assets/...`) en S3-compatibele opslag (`ASSET_S3_*`).
Staan de S3-variabelen gezet, dan gebruikt de site die; anders de schijf. Zet
`ASSET_ROOT` op een map buiten de app, anders overleeft een upload de volgende
deploy niet. Details in [architecture.md](architecture.md) en, voor productie,
[deploy-vps.md](deploy-vps.md) §"Assets naar MinIO".
