# Help — help.imprint-engine.nl

De handleiding voor redacteuren als imprint. De bron is
[docs/handleiding.md](../../docs/handleiding.md); deze site toont hem als wiki
(`/handleiding/<map>/<pagina>`), met zoeken (`/zoeken`) en een afdrukversie
(`/handleiding/print`). Ontwerp: [docs/design/help-site.md](../../docs/design/help-site.md).

- **Schrijven doe je in het bestand**, niet op de site (die heeft geen admin).
  `npm run build` importeert het eerst (`scripts/import-handleiding.ts`), via
  de store en alleen wat veranderde; daarna rendert Next elke pagina vooraf.
- **Indeling**: elk `##`-hoofdstuk is een pagina. In welke map, staat in
  `FOLDERS` in `scripts/handleiding.ts`; zonder regel komt een hoofdstuk in
  *Overig*. Een test meldt een regel voor een titel die niet meer bestaat.
- Zonder `DATABASE_URL` slaat de import over en is de handleiding leeg.

## Lokaal

```bash
npm run db:up
docker exec imprint-engine-pg-1 psql -U imprint -d postgres -c "CREATE DATABASE help"
# sites/help/.env.local: DATABASE_URL=postgres://imprint:imprint-dev@localhost:5434/help
DATABASE_URL=postgres://imprint:imprint-dev@localhost:5434/help npm run db:migrate:pg
npm run import --workspace=help     # na elke wijziging in docs/handleiding.md
npm run dev --workspace=help        # http://localhost:3150
```
