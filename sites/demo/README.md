# Demo — demo.imprint-engine.nl

Een verzonnen buurttuin, **De Wilg**, om Imprint zelf te proberen: de studio
(een pagina bouwen en publiceren) en de plugins voor leden (groepen, agenda,
reacties in de kantlijn). Ontwerp: [docs/design/editor-demo.md](../../docs/design/editor-demo.md).

- **Geen wachtwoorden.** `/probeer` maakt een wegwerpredacteur
  (`bezoeker-<willekeurig>`, rol editor) of logt in als een van de twee
  demo-leden, Sanne en Joris (`src/lib/demo.ts`, `src/app/(site)/account/actions.ts`).
  Registreren, wachtwoord vergeten en mail bestaan hier niet.
- **Wat een wegwerpredacteur mag:** inhoud (pagina's, berichten, evenementen,
  groepen, begrippen, wiki's), niet de inrichting (menu, thema, instellingen,
  relaties, gebruikers, bestanden). De engine vraagt alleen "mag deze sessie
  bewerken"; de smallere regel staat in deze site: `src/lib/demo-guard.tsx`,
  in de admin-routes en in de `"use server"`-wrappers. Uploads weigert ook de
  PDP in `imprint.config.ts`.
- **Geen widgets die de server laten ophalen** wat een redacteur intypt
  (album, api, v3model): op een site waar elke bezoeker redacteur is, zou dat
  iedereen de server laten aanroepen wat hij wil (SSRF). Zie `src/widgets/registry.ts`.
- **Af en toe schoon.** `./deploy.sh reset demo` (op de VPS, met de hand als
  de demo te vol raakt) gooit de
  database leeg, migreert, vult hem met `scripts/seed-demo.ts` en herstart de
  container. De inhoud staat in `scripts/demo-content.ts`; datums tellen vanaf
  vandaag en reiken zo'n drie maanden vooruit. De site rendert per verzoek
  (`dynamic = "force-dynamic"`), dus na een reset is geen build nodig.
- Opbouw (chrome, accountpagina's, groepen, agenda) komt van de Common
  Ground-showcase; kleuren, logo en inhoud zijn van de demo zelf.

## Lokaal

```bash
npm run db:up
docker exec imprint-engine-pg-1 psql -U imprint -d postgres -c "CREATE DATABASE demo"
# sites/demo/.env.local: DATABASE_URL, SESSION_SECRET, en DEMO_ADMIN_PASSWORD voor de admin `beheer`
DATABASE_URL=postgres://imprint:imprint-dev@localhost:5434/demo npm run db:migrate:pg
npm run seed:demo --workspace=demo
npm run dev --workspace=demo        # http://localhost:3850
```

Opnieuw beginnen: de schema's `drizzle` en `public` weggooien (zie `reset` in
`deploy/vps/deploy.sh`), migreren en opnieuw seeden.
