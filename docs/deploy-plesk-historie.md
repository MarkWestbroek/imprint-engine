# Deploy naar Plesk (musicbrain.nl) — historie

> Niet meer in gebruik. Tot 1 september 2026 draaide MusicBrain op shared
> hosting met Plesk; toen zette de hoster Node.js uit. Productie is sinds
> 19 september 2026 de VPS, zie [deploy-vps.md](deploy-vps.md). Deze tekst
> stond tot december 2026 in de hoofd-README en is bewaard als naslag: de
> valkuilen rond env, seed, assets en de volgorde van migreren en bouwen
> gelden ook elders.

De npm-commando's die hieronder genoemd worden staan in de
[hoofd-README](../README.md#commandos-referentie).

Model: **dezelfde repo als lokaal**, maar de app draait onder Passenger
(Plesk Node.js-extensie) tegen een MariaDB op de server. De secrets komen uit
`.env`-bestanden die je **éénmalig op de server** zet — die zijn git-ignored en
blijven dus staan bij elke `git pull`, precies zoals lokaal.

Passenger kan geen npm-scripts starten; het start één JS-bestand
(`sites/musicbrain/server.js`), dat een gebouwde `.next` nodig heeft. De build
gebeurt daarom op de server, als deployment-action na de git-pull.

**Eenmalig instellen** (volgorde is belangrijk — DB en env moeten er zijn
vóór de eerste migrate):

1. **Database** — Plesk → *Databases* → MariaDB-database + gebruiker aanmaken.
   Noteer db-naam, gebruiker en wachtwoord.
2. **Env-bestanden op de server** (Plesk File Manager of SSH), buiten git —
   maak in de deploy-map zowel `/.env` (root, voor migrate/seed) als
   `sites/musicbrain/.env.local` (voor de app), met:
   - `DATABASE_URL=mysql://<db-user>:<pass>@localhost:3306/<db-naam>`
   - een verse `SESSION_SECRET`
     (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - optioneel `INGEST_TOKEN` (write-API) en `ASSET_ROOT` (map **búiten** de
     app, zodat uploads een redeploy overleven).
3. **Git** — Plesk → *Git* → koppel déze repo, branch `main`, in een map
   (bijv. `imprint/`). Zet als *additional deployment action* (draait na de
   pull, vanuit de repo-root):
   ```
   export PATH="/opt/plesk/node/21/bin:$PATH" && \
     npm ci --include=dev && npm run db:migrate && npm run build && \
     mkdir -p sites/musicbrain/tmp && touch sites/musicbrain/tmp/restart.txt
   ```
   **Volgorde is essentieel:** `db:migrate` moet vóór `build` — de publieke
   pagina's zijn SSG en `next build` bevraagt tijdens de build de database
   (`generateStaticParams`). Bestaan de tabellen nog niet, dan faalt de build
   met `Table '…content_items' doesn't exist`.
   De `export PATH=...` is nodig omdat de deploy-shell `npm` niet op PATH heeft
   (je krijgt anders `nodenv: npm: command not found` of `npm: command not
   found`). Plesk zet z'n Node-binaries in `/opt/plesk/node/<major>/bin/` —
   gebruik dezelfde major als in het Node.js-paneel (hier `21`).
   `npm ci` draait in de repo-root (npm-workspaces hoisten `node_modules`
   daarheen). `--include=dev` is nodig omdat `next build` én
   `db:migrate`/`db:seed` de devDependencies gebruiken (typescript/tailwind
   resp. drizzle-kit/tsx); zonder die vlag slaat een `production`-omgeving ze
   over en faalt de build.
   **Eerste deploy:** voeg éénmalig `&& npm run db:seed` ná `db:migrate` toe
   (vóór `build`), zodat de build met echte content prerendert; haal het er
   daarna weer af (anders voegt elke deploy een nieuwe content-versie toe).
4. **Node.js-extensie** — Plesk → *Node.js*: Application root =
   `imprint/sites/musicbrain`, startup file = `server.js`, Node ≥ 20,
   mode `production`. **Document Root** moet ónder de Application Root liggen,
   dus zet 'm op `imprint/sites/musicbrain/public` (niet `httpdocs` — anders:
   "document root is not a subchild of application root").
   (Env-vars mag je hier óók zetten i.p.v. `.env.local` — kies één plek.)
   Deploy de git-repo naar een eigen map (`imprint/`), **niet** in `httpdocs`;
   de Node-app zit in de submap. Gebruik **niet** Plesk's per-app *"NPM
   install"*-knop: dat installeert alleen in de submap, terwijl de workspaces
   hun `node_modules` in de repo-root hoisten — de `npm ci` uit de
   deployment-action (stap 3) doet dat correct.
5. **Seed** (eenmalig) — startcontent + admin-user (heeft
   `SEED_ADMIN_PASSWORD` nodig):
   - **met SSH:** `npm run db:seed` vanuit de repo-root.
   - **zonder SSH:** Plesk → *Scheduled Tasks* → een eenmalige taak
     `cd <repo-root> && npm run db:seed` (of plak `&& npm run db:seed` één keer
     aan de deployment-action en haal het er daarna weer af).

**Servercommando's zonder SSH — het Scheduled-Task-patroon** (in de praktijk
bewezen bij de 0.9.0-update): elk npm-commando uit deze README is op de server
te draaien als taak van het type *Run a command*, met Notify **Every time**
(anders zie je de uitvoer niet) en de knop **Run Now**:

```
cd imprint && export PATH="/opt/plesk/node/21/bin:$PATH" && npm run db:seed -- --only=themes
```

De `cd imprint` (het deployment-pad, relatief vanaf home) én de
`export PATH=...` zijn allebei verplicht: een scheduled task start in je
home-directory en heeft npm niet op het pad. Zet de taak daarna op inactief
(of verwijder hem) — als "Yearly" blijven staan betekent één overbodige
(onschuldige) run per jaar. Zelfde patroon werkt voor `npm run user -- passwd
<naam>` (wachtwoord-reset) en `npm run db:migrate`.

**Volgende deploys:** `git push` → Plesk pullt, bouwt, migreert, herstart
(de nieuwe `restart.txt` triggert Passenger). Content blijft in de DB; de seed
is eenmalig, de productie-DB is de bron van waarheid. Controleer daarna met
`npm run smoke -- https://<domein>` (read-only checks: home, admin, API).

Dat automatische pullen hangt aan een **webhook**: kopieer de *Webhook URL*
uit Plesk (Git-repo-instellingen, `…/modules/git/public/web-hook.php?uuid=…`)
naar GitHub → repo → *Settings* → *Webhooks* (push events, content type json).
Zónder die webhook doet "Automatic" niets uit zichzelf en moet je in Plesk op
**Pull now** klikken — de map `…/imprint` is géén git-checkout (Plesk pullt
naar een eigen repo-kopie en kopieert de bestanden), dus `git pull` in die map
werkt niet.

> **Niet dubbel bouwen.** Nu de webhook actief is, start elke push al een
> deploy (npm ci + build). Draai er dus **geen** handmatige build-taak
> doorheen: twee gelijktijdige `next build`-runs vreten het geheugen op en
> geven een Turbopack-`FATAL`-panic. De `&&`-keten stopt dan vóór de
> `restart.txt`-touch, dus de vorige goede build blijft draaien (de site
> blijft heel) — maar de rebuild is mislukt. Wachten tot de deploy klaar is
> en dan pas eventueel opnieuw.

**Nieuwe seed-content na een update** (bijv. de thema's van 0.9.0): seed
gericht bij met `npm run db:seed -- --only=themes` — dat raakt alleen dat
type en laat je bewerkte productie-content met rust. **Volgorde telt:** seed
vóór de build, want de publieke pagina's zijn prerendered en `db:seed`
schrijft rechtstreeks in de DB zónder de Next-cache te legen. Kwam de build
er toch eerder (zoals bij een push-deploy): draai de deployment-action
nogmaals, óf doe een willekeurige **Save in de admin** (die revalideert de
cache) — dan verschijnt de nieuwe content pas.

**Als de site de Passenger-foutpagina toont** ("We're sorry, but something went
wrong") — kijk in Plesk → *Logs* (of het Passenger-log) en check op volgorde:
- **Build ontbreekt** (`.next` niet gebouwd) of verkeerde startup-file → is de
  deployment-action gedraaid en geslaagd? Staat `server.js` als startup file?
- **DB-connectie faalt** → is `DATABASE_URL` zichtbaar voor de app
  (`.env.local` of Node-env) en kloppen de creds?
- **`next build` valt om (out of memory)** → shared hosting heeft soms te
  weinig geheugen voor een Next-build. Dan is `output: "standalone"` in
  `next.config.ts` + lokaal/CI bouwen het alternatief (lichter voor Passenger).

**Schema-sync dev → Plesk:** migraties staan in git (`drizzle/`); op de
server was bijwerken `git pull` + `npm run db:migrate`. Content werd niet
gesynct: de productie-DB is de bron van waarheid, de seed is eenmalig.
