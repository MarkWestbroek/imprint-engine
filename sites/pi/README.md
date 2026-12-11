# pi-utrecht.nl

Marks praktijk voor Postural Integration (PI) in Utrecht. Vervangt de
WordPress-site op pi.markwestbroek.nl; die blijft voorlopig als reserve
draaien. Tot pi-utrecht.nl naar de VPS wijst en de teksten zijn nagelopen,
staat de site op `noindex` (`src/app/layout.tsx`).

- **Pagina's en menu** komen uit de contentstore (`content/pages`,
  `content/menus/main.json` en `main.en.json`); de startpagina is de pagina
  `home`. Geen plugins.
- **Twee talen**: Nederlands zonder voorvoegsel, Engels onder `/en` met
  dezelfde slugs (`/traject` en `/en/traject`). Elke pagina bestaat in beide
  talen (`<slug>.en.json`).
- **Oude adressen**: de WordPress-adressen onder `over-postural-integration/`
  sturen via `aliases` in `content/site.json` door naar de nieuwe pagina's;
  `over-mij`, `links` en `contact` hebben hun oude slug gehouden.
- **Eigen widgets** (`src/components/`, stijlen in `globals.css`): `opening`
  (de opening van de voorpagina: brede foto, daaronder kop, regel en knop;
  `.op-*`) en `contact` (het contactformulier, mailt naar `CONTACT_TO`). De
  widget `text` heeft hier een eigen, open viewer zonder kader; die maakt van
  `{{leeftijd:1969}}` (of `1969-03`, `1969-03-15`) een leeftijd
  (`src/lib/leeftijd.ts`). Die wordt alleen op de server uitgerekend: een
  geboortedatum komt nooit in de pagina (geen client-component, want die krijgt
  zijn props in de broncode mee). De paginaroutes hebben `revalidate = 86400`,
  zodat de leeftijd zonder rebuild meeloopt.
- **Huisstijl**: papier, zand, warme inkt en klei; Lora voor koppen, Nunito
  Sans voor tekst. Het beeldmerk (drie bogen om één punt) staat als SVG in
  `src/components/site-chrome.tsx` en `src/app/icon.svg`. Tokens in
  `src/app/globals.css`. De foto staat in `public/beeld/` (verkleind, zonder
  EXIF).

Telefoonnummers en het e-mailadres staan bewust niet in de repo: het
contactformulier mailt naar `CONTACT_TO` op de server. Een nummer op de site
zetten kan in de admin; dan staat het alleen in de database.

Lokaal, zonder database:

```bash
npm run dev:pi           # http://localhost:3980
```

Met een eigen database (eenmalig aanmaken in de lokale Postgres):

```bash
docker exec -it imprint-engine-pg-1 psql -U imprint -d postgres -c "CREATE DATABASE pi"
export DATABASE_URL=postgres://imprint:imprint-dev@localhost:5434/pi
npm run db:migrate:pg
npm run db:seed -- --site=pi --only=site,page,menu --lang=nl
npm run user -- add <naam> admin
```

Zet daarna dezelfde `DATABASE_URL` en een `SESSION_SECRET` in
`sites/pi/.env.local` (voorbeeld: `.env.example`).
