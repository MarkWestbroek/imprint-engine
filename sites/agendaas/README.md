# agendaas.nl

Samen een moment kiezen, zonder advertenties: de zelfstandige site van de
prikker (`@imprint/plugin-prikker`, plan in
`docs/design/prikker-en-agenda-delen.md`, fase 3). Staat op `noindex` tot de
livegang (`src/app/layout.tsx`).

- **De prikker** staat onder `/a` (maken), `/a/meedoen`, `/a/beheer`
  en `/a/privacy` (`src/lib/paths.ts`). Statische pagina's; de codes staan achter de `#` van de
  links en gaan via de plugin-dispatcher (`pluginAction`) naar de server.
- **Pagina's en menu** (home, "Hoe werkt het") komen uit de contentstore
  (`content/pages`, `content/menus/main.json`).
- **Huisstijl**: voorlopig sober (`globals.css`, `site-chrome.tsx`); het
  ontwerp van AGENDAAS-DESIGN komt daar.

## Lokaal

```sh
npm run dev --workspace=agendaas    # http://localhost:3950
```

Zonder `DATABASE_URL` draait de site op `content/` en houdt de prikker zijn
prikkingen in het geheugen (weg na een herstart). Zonder mail staat de
beheerlink na het maken op het scherm.

Met Postgres (`npm run db:up`): maak eenmalig de database `agendaas` aan, zet
`DATABASE_URL` in `.env.local` en draai vanuit de root

```sh
DATABASE_URL=… npm run db:migrate:pg
DATABASE_URL=… npm run db:migrate:plugins -- --site=agendaas
DATABASE_URL=… npm run db:seed -- --site=agendaas --only=site,page,menu
```
