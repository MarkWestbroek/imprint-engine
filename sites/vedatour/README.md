# vedatour.org

De tour van Vedaji door Europa: satsang en kirtan. Eerste schets, met
`noindex` (`src/app/layout.tsx`) tot de data en teksten vaststaan.

- **Vijf talen**: Engels zonder voorvoegsel (de bijeenkomsten zijn in het
  Engels), en `/nl`, `/fr`, `/de` en `/bg` met dezelfde slugs. Eén route
  (`src/app/(site)/[[...slug]]`) bedient ze allemaal. Een taal erbij: de code in
  `imprint.config.ts`, de vaste teksten in `src/lib/texts.ts`, en de pagina's
  en het menu in de admin. De agenda-plugin heeft haar eigen teksten.
- **De bijeenkomsten** zijn evenementen van `@imprint/plugin-events`
  (`/events`, admin → Events). Ze staan alleen in de database; de eerste zes
  komen uit `content/items/event/`. Titel en beschrijving zijn in het Engels.
- **Bijeenkomsten bij mensen thuis**: alleen de plaatsnaam, op de site en op de
  kaart (coördinaten van het centrum). Geen adres en geen naam van de gastheer
  of gastvrouw, ook niet in deze openbare repo.
- **Tickets**: `@imprint/plugin-betalingen` (`docs/design/betalingen.md`). Soorten
  en prijzen staan bij de bijeenkomst; betalen gaat via Mollie met
  `MOLLIE_API_KEY`. Zonder sleutel is er niets te koop, met een testsleutel
  staat er bij dat het een test is.
- **Uiterlijk**: nacht (aubergine), saffraan en papier; tokens in
  `src/app/globals.css`. Lettertypen met Cyrillisch. Er staan geen foto's op.

Lokaal, zonder database (dan is de agenda leeg):

```bash
npm run dev:vedatour     # http://localhost:3990
```

Met een eigen database (eenmalig aanmaken in de lokale Postgres):

```bash
docker exec -it imprint-engine-pg-1 psql -U imprint -d postgres -c "CREATE DATABASE vedatour"
export DATABASE_URL=postgres://imprint:imprint-dev@localhost:5434/vedatour
npm run db:migrate:pg
npm run db:migrate:plugins -- --site=vedatour
npm run db:seed -- --site=vedatour --only=site,page,menu --lang=en
npm run put:content --workspace=vedatour -- event
npm run user -- add <naam> admin
```

Zet daarna dezelfde `DATABASE_URL` en een `SESSION_SECRET` in
`sites/vedatour/.env.local` (voorbeeld: `.env.example`).
