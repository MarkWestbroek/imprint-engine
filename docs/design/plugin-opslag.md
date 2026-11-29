# Plugin-opslag — eigen tabellen naast de content

Status: **gebouwd**, 30 november 2026, met `plugin-prikker` als eerste gebruiker.
Besluit van Mark (29-11): generiek mechanisme, migreren bij deploy, eerst alleen Postgres
waar een plugin dat zo kiest.

## 1. Waarom

Een plugin kan sinds fase 5 eigen **contenttypen** aan de bitemporele kern toevoegen
(`event`, `wiki-page`, `term`, …). Die content staat in `content_items`, met historie, studio,
relaties en toegang. Dat blijft zo en is voor de meeste plugins genoeg.

Sommige gegevens zijn geen redactionele content: persoonsgegevens met een bewaartermijn die
**echt weg** moeten kunnen. Een prikking met antwoorden, of de bezet-blokken van een gedeelde
agenda. In de bitemporele store is elke wijziging een nieuwe rij. Dat is precies wat je daar
niet wilt.

Tot nu toe kwamen zulke tabellen in het kernschema van content-core (`attendances`,
`member_values`). Dan krijgt elke site ze, en de kern weet van elke plugin. Plugin-opslag is
de **optionele** haak waarmee een plugin zijn eigen tabellen meebrengt.

## 2. Hoe het werkt

```mermaid
flowchart LR
  subgraph plugin["plugin-package (bv. plugin-prikker)"]
    S["src/db-schema.pg.ts<br/>drizzle-tabellen, prefix prikker_"]
    M["drizzle-pg/<br/>eigen migraties + journal"]
    E["./storage (React-vrij)<br/>pluginStorage = { name, storage }"]
    P["prikkerPlugin()<br/>storage: { migrations: { postgres: 'drizzle-pg' } }"]
  end
  subgraph deploy["deploy.sh per site"]
    K["db:migrate:pg<br/>(kernschema)"] --> R["db:migrate:plugins --site=x<br/>scripts/migrate-plugins.ts"]
  end
  subgraph runtime["site in bedrijf"]
    I["imprint.pluginDatabase('prikker')"] --> ST["PgPrikkerStore"]
  end
  E --> R
  M --> R
  R -->|"journal drizzle.plugin_prikker_migrations"| DB[(Postgres)]
  P --> I
  ST --> DB
```

- **Declareren.** `ImprintPluginCore.storage?: PluginStorageSpec` geeft per dialect de map met
  migraties, relatief aan de package-root. Een dialect dat ontbreekt, ondersteunt de plugin niet.
- **Migraties maken.** De plugin heeft een eigen `drizzle.config.pg.ts` met als uitvoer zijn
  eigen map (`npm run db:generate --workspace=@imprint/plugin-prikker`). De migratiereeks van de
  kern blijft onaangeroerd.
- **Migreren.** `npm run db:migrate:plugins -- --site=<naam>` draait na `db:migrate:pg`, in
  dezelfde stap van `deploy.sh` (ook bij `deploy.sh migrate <site>`). Elke plugin heeft een eigen
  journal (`plugin_<naam>_migrations`), dus een plugin ziet alleen zijn eigen migraties.
  Herhalen kan zonder gevolgen.
- **Welke plugins.** Het script leest de `@imprint/plugin-*`-dependencies uit de `package.json`
  van de site en neemt elk package dat een `./storage`-entry exporteert. Het leest niet
  `imprint.config.ts`, omdat die de React-kant van alle plugins meetrekt. Een plugin waarvan de
  site afhangt maar die niet aanstaat, krijgt dus ook (lege) tabellen. Dat is onschuldig.
- **Gebruiken.** `imprint.pluginDatabase(naam)` geeft de verbinding van de instantie alleen
  terug als de plugin aanstaat, `storage` declareert en het dialect ondersteunt. Anders krijg je
  `null`, ook in file-modus. De plugin bouwt daar zijn eigen store op.

## 3. Regels

- Tabellen van een plugin beginnen met de pluginnaam (`prikker_polls`, …). Zo botsen ze niet
  met de kern of met elkaar.
- De verbinding is **alleen voor de eigen tabellen**. Content lezen en schrijven gaat altijd via
  de `ContentStore`, anders klopt de historie niet (CLAUDE.md). Dat wordt nog niet technisch
  afgedwongen, alleen afgesproken.
- Een uitgezette plugin laat zijn tabellen staan. Weggooien gebeurt alleen bewust, nooit
  vanzelf. Een opdracht daarvoor bestaat nog niet (backlog).
- Een plugin met bewaartermijnen ruimt zelf op. De prikker verwijdert verlopen prikkingen bij
  het aanmaken van een nieuwe, en `PrikkerService.purge()` staat klaar voor een cron (fase 2).

## 4. Bewust (nog) niet

- **Plugins laden zonder build.** Een plugin is code in de monorepo en wordt in het image van de
  site meegebouwd. Een plugin aanzetten is dus een configregel plus een nieuwe build. Er is geen
  engine-release voor nodig.
- **Migreren bij het opstarten.** Gekozen is migreren bij deploy, zoals de kern. Migreren bij
  het opstarten vraagt een slot tegen gelijktijdige starts.
- **MariaDB voor de prikker.** Het mechanisme kent beide dialecten. De prikker levert alleen
  Postgres-migraties, omdat Agendaas een Postgres-site wordt.
