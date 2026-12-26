# Imprint

**Imprint is een publicatieplatform voor meerdere zelfstandige merk- en
productsites.** Zoals een uitgever verschillende imprints heeft, kan één
Imprint-installatie meerdere sites aandrijven: elk met een eigen naam,
vormgeving, navigatie en inhoud, maar met dezelfde betrouwbare motor eronder.

De eerste site op Imprint was [MusicBrain](https://musicbrain.nl), een
productsite voor een modulair muziekinstrument. Inmiddels draaien er negen
sites op: productsites, een persoonlijke site, een community, een
taaltraining en een datumprikker. Imprint is nog volop in ontwikkeling
(pre-1.0) en is geen kant-en-klaar SaaS-product.

## Wat kun je ermee?

Met Imprint kan een klein team zonder code te wijzigen:

- pagina's samenstellen uit rijen, vakken en herbruikbare widgets;
- producten, componenten, releases, downloads en technische documentatie
  publiceren;
- wiki's, menu's, thema's en planning-borden beheren;
- publicatie vooruit plannen en de site bekijken zoals die vroeger was of in
  de toekomst zal zijn;
- elke wijziging als een nieuwe versie bewaren, vergelijken en terugzetten;
- content via een API laten aanleveren door andere projecten.

Pagina's worden in een visuele studio bewerkt, in de echte vormgeving van de
site. De onderliggende contentregels genereren de beheerformulieren en bewaken
verwijzingen tussen bijvoorbeeld producten, componenten en releases. Zo kan
een imprint zijn eigen inhoud en uitstraling hebben zonder een eigen CMS te
hoeven bouwen.

Wat een site verder nodig heeft, zet zij aan als plugin: wiki, begrippenlijst,
blog, evenementen, groepen, planning, annotaties, presentaties en meer.

## Een voorbeeld

MusicBrain gebruikt Imprint voor meer dan losse webpagina's. Producten bestaan
uit herbruikbare hardware- en softwarecomponenten; releases leggen vast welke
versie van elk component is meegeleverd. Een hardwaretool kan automatisch
borddocumentatie, afbeeldingen en 3D-modellen publiceren. Redacteuren kunnen
diezelfde informatie vervolgens gebruiken in productpagina's, wiki's en
samengestelde pagina's.

Bekijk de [live site](https://musicbrain.nl) om het publieke resultaat te zien.
De beheeromgeving staat achter een login en is beschreven in de
[handleiding voor redacteuren](docs/handleiding.md).

## Waar begin je?

| Je wilt... | Begin hier |
|---|---|
| begrijpen wat redacteuren kunnen | [Handleiding voor redacteuren](docs/handleiding.md) |
| het project lokaal bekijken of eraan ontwikkelen | [Lokaal draaien](#lokaal-draaien-from-scratch) |
| begrijpen hoe Imprint technisch werkt | [Architectuur](docs/architecture.md) |
| content aanleveren of uitlezen vanuit een ander project | [Content-API](docs/content-api.md) |
| een site uitrollen of bijwerken | [Deploy naar de VPS](docs/deploy-vps.md) |
| alle documentatie per onderwerp vinden | [Documentatieoverzicht](docs/README.md) |
| zien wat af is en wat nog openstaat | [Changelog](CHANGELOG.md) en [backlog](docs/backlog.md) |
| de oorspronkelijke doelen en eisen lezen | [Website-requirements](docs/website-requirements.md) |

## Hoe zit de repository in elkaar?

Imprint is een npm-workspaces-monorepo in vier lagen. De motor kent geen
concrete widgets of sites; een site kiest wat zij gebruikt.

```text
packages/content-core/      contentmodel, validatie, historie en opslag
packages/extension-api/     de composition root: defineImprint
packages/runtime-admin/     renderer, gedeelde admin en studio
packages/widgets-standard/  bibliotheek van standaardwidgets
packages/plugin-*/          plugins: wiki, blog, planning, events, ...
sites/<naam>/               één imprint: merk, content, eigen widgets
drizzle/, drizzle-pg/       database-migraties (MariaDB, Postgres)
deploy/                     uitrol: vps/ en k8s/
docs/                       functionele en technische documentatie
```

Elke site is een Next.js-app met een publieke website en een beheeromgeving
op `/admin`. In haar `imprint.config.ts` staat wat zij kiest: de opslag, de
widgetcatalogus, de plugins en de contenttypen. Een pagina is een layout van
rijen, cellen en widgets; een nieuwe widget is één schema plus één viewer.

Pagina's spreken altijd dezelfde `ContentStore` aan. Daarachter zit Postgres,
MariaDB of, zonder database, bestanden in de repository. Daardoor kan de
opslag veranderen zonder dat een sitepagina wordt herschreven. Elke wijziging
is een nieuwe rij, dus historie en tijdreizen zitten in de opslag zelf.

De sites:

| Site | Wat het is |
|---|---|
| `musicbrain` | productsite met producten, releases, wiki's en planning |
| `imprint` | de productsite van Imprint zelf |
| `markwestbroek` | persoonlijke site |
| `paratmos` | bedrijfssite met wiki, begrippen en blog |
| `commonground` | community-showcase met groepen, evenementen en annotaties |
| `taal` | taaltraining |
| `agendaas` | datumprikker |
| `pi` | praktijksite (Postural Integration), tweetalig |
| `vedatour` | toursite met agenda en kaart, vijf talen |
| `lichtdraad` | korte films, en films bij liedjes |
| `omnium` | informatiesite met presentaties |
| `inrichting` | wizard en overzichten voor de inrichting van e-diensten |

De technische uitwerking, met de afhankelijkheidsregels tussen de lagen, staat
in de [architectuurdocumentatie](docs/architecture.md).

## Lokaal draaien (from scratch)

Onderstaande volgorde brengt MusicBrain van niets naar een draaiende site met
content en een admin-login. Duurt een paar minuten. MusicBrain draait lokaal
op MariaDB; de andere sites en productie draaien op Postgres (zie verderop).

**Vereisten**

- **Node ≥ 20** (`node -v`).
- **Docker Desktop** geïnstalleerd én *draaiend*: de lokale databases zijn
  containers. Check: `docker info` mag geen fout geven. Geen Docker? Dan kan
  de site nog steeds zonder database draaien (zie onderaan), maar zonder admin.

**Stappen**

```bash
# 1. Dependencies (eenmalig, vanuit de repo-root)
npm install

# 2. Env-bestanden. Er zijn er twee: de root-.env voor de db-tooling
#    (drizzle-kit, seed) en .env.local voor de Next.js-app zelf.
cp .env.example .env
cp .env.example sites/musicbrain/.env.local
```

Open daarna beide bestanden en vul in (in *allebei* hetzelfde):

- `DATABASE_URL`: de default past al bij docker-compose, lokaal onveranderd
  laten. Het schema kiest de backend: `mysql://` is MariaDB, `postgres://`
  is Postgres.
- `SESSION_SECRET`: genereer er een:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `SEED_ADMIN_PASSWORD`: **verplicht als je wilt inloggen.** Blijft dit leeg,
  dan maakt de seed géén admin-user aan (`user ! ...` in de output) en kun je
  niet in `/admin`. `SEED_ADMIN_USER` is de bijbehorende naam (default `mark`).
  Beide zijn **alleen** voor `db:seed`; de draaiende app leest ze niet. Na de
  eerste seed mag je ze weer weghalen (de user staat dan in de DB).

```bash
# 3. Database-containers starten (MariaDB 10.11 en Postgres 17). Dankzij de
#    healthcheck blokkeert dit tot de databases écht klaar zijn.
npm run db:up

# 4. Tabellen aanmaken. Er is géén los SQL-script: dit past de gecommitte
#    migraties in drizzle/ toe (schema komt uit db-schema.ts).
npm run db:migrate

# 5. Content (uit sites/musicbrain/content/) + de admin-user importeren.
npm run db:seed

# 6. Dev-server. → http://localhost:3000 en http://localhost:3000/admin
npm run dev
```

Log in op `/admin` met `SEED_ADMIN_USER` / `SEED_ADMIN_PASSWORD`. Elke save is
een *nieuwe versie* (transaction time); niets wordt overschreven. "History"
bij elk item toont alles en kan terugrollen. "Validity" plant publicatie (valid
time, S6). Verdere gebruikers beheer je daarna onder **/admin → Users**;
wachtwoord kwijt? Zie [Wachtwoord kwijt](#wachtwoord-kwijt).

**Zonder Docker of database:** laat `DATABASE_URL` leeg (of sla stap 2–5
over) en draai alleen `npm install && npm run dev`. De site valt dan terug op
de file-store: content uit `sites/musicbrain/content/`, geen admin.

**Een andere site:** elke site heeft een eigen database, dus eigen gebruikers,
en een eigen `sites/<naam>/.env.local` met een `postgres://`-URL en een echte
`SESSION_SECRET`. Migreren gaat met `npm run db:migrate:pg`, starten met
`npm run dev:<naam>`. De stappen voor de Imprint-productsite staan uitgewerkt
in [overdracht §2.2](docs/overdracht.md#22-de-imprint-productsite-lokaal-sitesimprint).

Handig: `docker compose down` stopt de db-containers, `docker compose down -v`
gooit óók de datavolumes weg (schone lei, daarna weer migrate + seed).

## Commando's (referentie)

```bash
npm run dev        # dev-server musicbrain (http://localhost:3000)
npm run dev:<site> # dev-server van een andere site, bijv. dev:imprint
npm run dev:status # draait er een dev-server, en waar?
npm run dev:stop   # stop wat er op poort 3000 luistert
npm run dev:restart# stop + start in de achtergrond (log: .next-dev.log)

npm run verify     # typecheck, lint, tests en build voor wat er veranderd is (zelfde keuze als CI)
npm run verify -- --site=<naam>   # voor één site; -- --all voor alles
npm run build      # productie-build van alle sites
npm run lint
npm run typecheck
npm test           # grenscontrole op de packages + tests van alle workspaces
npm run test:db    # idem + de databasestores tegen de wegwerp-DB's imprint_test (MariaDB én Postgres)
npm run test:e2e   # browsertests van de admin (Playwright) tegen de wegwerp-DB imprint_e2e; eenmalig: npx playwright install chromium
npm run test:e2e:dev  # dezelfde specs tegen next dev: vangt hydration- en propfouten die een productiebuild verzwijgt
UPDATE_GOLDEN=1 npm test --workspace=musicbrain   # bewust gewijzigde weergave: golden HTML bijwerken

npm run db:up      # lokale MariaDB 10.11 (:3306) + Postgres 17 (:5434) via docker compose
npm run db:generate  # schema gewijzigd? → nieuwe SQL-migratie in drizzle/ (MariaDB)
npm run db:migrate   # migraties toepassen op de DB uit DATABASE_URL (MariaDB)
npm run db:generate:pg / db:migrate:pg   # idem voor Postgres (drizzle-pg/)
npm run db:seed      # contentbestanden + admin-user importeren (idempotent)

# Lokale DB achter op live? Componenten + board-specs (incl. assets) ophalen.
# Leest alleen van de bron, schrijft alleen op het doel; --dry toont het plan.
node scripts/sync-from-live.mjs [--from=https://musicbrain.nl] [--to=http://localhost:3000] [--dry]

npm run user -- list                     # gebruikers + rollen
npm run user -- add <naam> [rol] [ww]    # toevoegen (rol default editor)
npm run user -- passwd <naam> [ww]       # wachtwoord zetten
npm run user -- role <naam> <rol>        # admin | editor | reader
npm run user -- delete <naam>            # verwijderen

npm run release -- <versie>   # versies bumpen, changelog verplaatsen, commit + tag
npm run smoke -- https://<domein>   # read-only controle van een draaiende site
```

Laat `[ww]` weg en er wordt er één gegenereerd en één keer getoond. Dan komt
je wachtwoord niet in je shell-historie terecht. Dagelijks beheer gaat
makkelijker via **/admin → Users**; de CLI is er vooral voor als dat niet
meer kan (zie hieronder). Releasen staat beschreven in
[docs/releasing.md](docs/releasing.md).

### Wachtwoord kwijt

Voor beheerders is er bewust geen "wachtwoord vergeten"-mail: die route zou
een publiek reset-endpoint toevoegen voor een handvol gebruikers. De weg terug
loopt over de plek waar `DATABASE_URL` al staat:

```bash
npm run user -- passwd <naam>                  # lokaal: print een nieuw wachtwoord
./deploy.sh user <site> passwd <naam>          # op de VPS, vanuit deploy/vps
```

Daarna inloggen op `/admin` en bij **Users → Change my password** zelf iets
kiezen. Elke site heeft een eigen database en dus eigen gebruikers; lokaal
geef je voor een andere site dan MusicBrain de `DATABASE_URL` van die site
mee, zie [overdracht §2.2](docs/overdracht.md#22-de-imprint-productsite-lokaal-sitesimprint).
De laatste admin kan zichzelf niet degraderen of verwijderen, dus het scherm
kan je er niet uit sluiten.

**Alle sessies direct verlopen** (bijv. een account is gecompromitteerd): een
sessiecookie is stateless en blijft na een reset nog tot 12 uur geldig.
Vervang `SESSION_SECRET` in de omgeving van de site (lokaal
`sites/<naam>/.env.local`, op de VPS het env-bestand van de site) en herstart.
Elk bestaand cookie valideert dan niet meer, dus iedereen moet opnieuw
inloggen.

## Content-API

Elke site biedt haar content ook als JSON over HTTP aan: publiek lezen, met
tijdreizen (`?asOf=`) en taalkeuze, en schrijven met een token voor
productprojecten die content en assets aanleveren. Zie
**[docs/content-api.md](docs/content-api.md)**; de how-to voor aanleverende
projecten staat in [docs/mmb-ingest-guide.md](docs/mmb-ingest-guide.md).

## Deploy

Productie is de VPS: één container-image per site, Postgres, Caddy ervoor.
Zie **[docs/deploy-vps.md](docs/deploy-vps.md)** (`Dockerfile` + `deploy/vps/`).
De inrichtingssite draait daarnaast op een Kubernetes-cluster, zie
[docs/deploy-fundament.md](docs/deploy-fundament.md).

Tot september 2026 draaide MusicBrain op shared hosting met Plesk. Die
stappen staan als naslag in
[docs/deploy-plesk-historie.md](docs/deploy-plesk-historie.md).

## Op een andere machine verder werken

**[docs/overdracht.md](docs/overdracht.md)** beschrijft hoe je een
ontwikkelmachine opzet (incl. de secrets die niet in git staan) en welke
valkuilen ons al een keer pakten.

## Nog te doen

Open punten en nog te nemen beslissingen staan in
**[docs/backlog.md](docs/backlog.md)**; wat er per versie is veranderd in de
[changelog](CHANGELOG.md).

## Licentie

Copyright (c) 2026 Mark Westbroek

Licensed under the EUPL (European Union Public Licence) v. 1.2; de volledige
tekst staat in [LICENSE](LICENSE). Imprint stond tot en met v0.15.0 onder de
MIT-licentie; die releases blijven onder MIT beschikbaar.

De licentie geldt voor de code. Inhoud van de sites (teksten, beelden en andere
bestanden onder `sites/*/content` en `sites/*/public`) is van de betreffende
site-eigenaar en valt er niet onder, tenzij daar anders staat. Bestanden van
derden houden hun eigen licentie, zoals de Fluent Emoji in
`sites/taal/public/beeld/LICENSE.txt` (MIT).
