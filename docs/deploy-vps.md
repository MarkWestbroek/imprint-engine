# Deploy op de VPS

Imprint draait op **vps1.paratmos.nl** (mijn.host, Ubuntu, Docker, Caddy op de
host), naast Omnium. Hoe die machine zelf is ingericht — gebruiker, firewall,
Caddy, backups naar de NAS — staat in het Bitemporal-repo:
`bitemp_register_v06/docs/VPS_DEPLOYMENT.md`. Dit document gaat alleen over
wat Imprint daar bovenop zet. Alles wat je nodig hebt staat in
[deploy/vps/](../deploy/vps/) en de [Dockerfile](../Dockerfile) in de root.

De Plesk-deploy (README §"Deploy naar Plesk") is sinds 1 september 2026
historie: de shared hosting heeft Node.js uitgezet.

**Stand (19 september 2026):** beide sites draaien op de VPS (`/srv/imprint`,
`SITES="musicbrain imprint"`):

- **https://musicbrain.nl** (+ `www`) — sinds 19 september weer online, na
  de verhuizing hieronder. DNS bij Quickhost; `editor.musicbrain.nl` staat daar
  nog (statisch).
- **https://imprint-engine.nl** (+ `www`) — DNS bij mijn.host.
  `imprint.musicbrain.nl` (het tijdelijke adres) stuurt door.

## Het model: git levert de bron, containers draaien hem

```mermaid
flowchart LR
    DEV["dev-machine"] -- "git push (+ tag)" --> GH["GitHub"]
    subgraph vps["VPS — /srv/imprint (git-checkout)"]
        DEPLOY["deploy/vps/deploy.sh"]
        TOOLS["tools-image<br/>migrate · seed · user"]
        MB["musicbrain<br/>127.0.0.1:3000"]
        IM["imprint<br/>127.0.0.1:3100"]
        PG[("Postgres 17<br/>db musicbrain · db imprint<br/>127.0.0.1:5434")]
        VOL[("volumes<br/>assets per site")]
        CADDY["Caddy (host)<br/>TLS, :443"]
    end
    GH -- "git pull / checkout tag" --> DEPLOY
    DEPLOY --> TOOLS --> PG
    DEPLOY -- "docker build<br/>(SSG leest de database)" --> MB & IM
    MB & IM --> PG
    MB & IM --> VOL
    CADDY --> MB & IM
```

| Wat | Waar | Verandert bij |
|---|---|---|
| Engine, widgets, site-code, CSS | de image (één per site) | een deploy |
| Content, layouts, users, historie | Postgres, één database per site | een admin-save |
| Uploads (AssetStore) | named volume per site, `/data/assets` | een upload |
| Secrets | `deploy/vps/.env` op de VPS | met de hand |

**Omnium (diagrammen).** De `v3model`-widget haalt zijn SVG bij de
render-API van Omnium op dezelfde VPS. `compose.yml` geeft `OMNIUM_URL` aan
build (de SSG rendert de diagrammen al) én runtime, standaard
`https://app.omnium-ide.nl` (zonder auth). `OMNIUM_URL=` (leeg) in `.env`
schakelt hem uit. Niet `127.0.0.1:8083` gebruiken: dat bereikt de build
(`network: host`), maar niet de site-containers op `imprint_net`.

**Waarom geen "kern als container, widgets en CSS als losse bestanden"?** De
compositie van een imprint is buildtime: viewers zijn React server components
die via `transpilePackages` worden meegecompileerd, de catalogus wordt
geïmporteerd (niet dynamisch geladen) en Tailwind genereert de CSS uit de
`@source`-paden. Er valt tijdens het draaien niets in te mounten. De scheiding
die wél bestaat is die uit de tabel: code in de image, content in de database.

**Waarom bouwen op de VPS en niet in CI?** Publieke pagina's zijn SSG; `next
build` leest de ContentStore. Een build zonder database valt terug op
`sites/<site>/content` en bakt dan verouderde pagina's in, die pas verversen
bij een admin-save. De build krijgt daarom de database mee: als
BuildKit-secret (komt niet in de image of de history) en via `network: host`
naar de loopback-poort van Postgres. Een secret telt niet mee in de
build-cache, en de content in de database al helemaal niet; `deploy.sh` geeft
daarom een `BUILD_ID` mee dat een verse build afdwingt.

**Eén Postgres, per site een database en een rol** (`pg-init.sh`): de ene site
kan de andere niet lezen. MariaDB blijft een geteste backend
(`npm run test:db`), maar draait niet in productie.

**Eigen Postgres, bewust niet die van Omnium** (besluit Mark, 19 september
2026). Delen scheelt vrijwel niets (de Imprint-Postgres gebruikt ±30 MB), en
kost wel: Omnium draait Postgres 16, Imprint is ontwikkeld en getest op 17; een
upgrade of een `down` van de Omnium-stack (ander repo, andere releases) zou
Imprint meenemen; en Imprint zou het netwerk en het superuser-wachtwoord van
Omnium moeten kennen. Omnium zelf houdt OpenFTV om dezelfde reden op een eigen
Postgres. Eén instantie per project, per site een database daarbinnen.

## Eerste keer

Vereist: SSH-toegang tot de VPS en Docker + Caddy zoals in het
Omnium-runbook. `vps1` in de opdrachten hieronder is de alias uit
`~/.ssh/config` (Bitemporal-handover §4.1): gebruikersnaam en sleutel staan daar,
bewust niet in dit (openbare) repo, en het
**IP-adres** 62.129.142.42 — het A-record van `vps1.paratmos.nl` wijst nog
naar de oude webhosting. Wachtwoordlogin staat uit; alleen sleutels werken.

```bash
# op de VPS
sudo mkdir -p /srv/imprint /srv/imprint-backups && sudo chown "$USER": /srv/imprint /srv/imprint-backups
git clone https://github.com/MarkWestbroek/imprint-engine.git /srv/imprint
cd /srv/imprint/deploy/vps
cp .env.example .env && chmod 600 .env     # invullen: openssl rand -hex 24 per geheim

# De Imprint-site eerst: draait al op Postgres, niets te migreren.
docker compose build tools
./deploy.sh migrate imprint                        # start postgres, maakt het schema
./deploy.sh seed imprint --only=site,page,user   # content/ + eerste admin, in de taal uit site.json (defaultLocale)
SITES=imprint ./deploy.sh                          # bouwt (SSG leest de database) en start
curl -I http://127.0.0.1:3100/
```

Eerst seeden, dan bouwen: de seed leegt de Next-cache niet (backlog §6), dus
na een latere seed is opnieuw `./deploy.sh` nodig. Haal `SEED_ADMIN_PASSWORD`
na de eerste seed weer uit `.env`.

**Een site die een basistaal krijgt** (`defaultLocale` in haar
`imprint.config.ts`, [design/meertaligheid.md](design/meertaligheid.md) §7 B):
haar pagina's staan nog met het etiket `en` in de database. Zet ze eenmalig
om, vóór de build met de nieuwe config:

```bash
./deploy.sh relabel-lang imprint --to=nl --dry-run   # zegt alleen wat het zou doen
./deploy.sh relabel-lang imprint --to=nl
SITES=imprint ./deploy.sh
```

Het script werkt via de store (historie blijft) en doet bij een tweede keer
niets. Wie het vergeet, ziet de pagina's nog wel: lezen valt terug op `en`.
Een latere seed neemt de taal uit `site.json` (`defaultLocale`); `--lang=nl`
meegeven mag, en moet bij een site zonder `defaultLocale` in dat bestand.

Dan Caddy: neem het blok uit [Caddyfile.snippet](../deploy/vps/Caddyfile.snippet)
over in `/etc/caddy/Caddyfile` en `sudo systemctl reload caddy` — **pas als
het A-record naar de VPS wijst**, anders blijft Caddy vergeefs een certificaat
aanvragen. Geen AAAA-record naar een parkeeradres laten staan.

## Bijwerken

```bash
cd /srv/imprint/deploy/vps
./deploy.sh                 # alle sites, git pull op de huidige branch
./deploy.sh v0.11.0         # alle sites, op die tag
SITES=musicbrain ./deploy.sh
```

Per site: migreren → bouwen → herstarten, sites na elkaar (twee gelijktijdige
`next build`-runs lopen uit het geheugen). Faalt de build, dan blijft de
draaiende container op de vorige image staan. **Terugdraaien** = dezelfde
opdracht met de vorige tag.

Contentwijziging uit `sites/<site>/content/` (seedbestanden) live zetten:
het tools-image bevat de werkboom, dus na een pull eerst opnieuw bouwen,
dan seeden, dan de site bouwen — in die volgorde, anders bouwt de SSG met
de oude content of leest de seed de oude bestanden:

```bash
cd /srv/imprint && git pull --ff-only && cd deploy/vps
set -a; . ./.env; set +a; docker compose build tools
./deploy.sh seed musicbrain --only=site,product,release,page,menu
SITES=musicbrain ./deploy.sh
```

Gebruikersbeheer: `./deploy.sh user musicbrain passwd mark` (= `npm run user`).
Eerst `./deploy.sh user <site> list`: elke site heeft een eigen database en
dus eigen gebruikers. Toont die "No users yet", maak dan de eerste admin aan
met `./deploy.sh user <site> add mark admin`; het wachtwoord verschijnt één
keer. Wachtwoorden zijn gehasht en dus niet op te vragen, alleen opnieuw te
zetten.

Faalt `user` met `✗ Failed query: … from "users"`, dan draait de
tools-container nieuwere code dan het schema van die site (bv. alleen een
andere site gedeployd). Eerst `./deploy.sh migrate <site>`: de migraties
voegen toe, de live site blijft gewoon draaien. `SITES=<site> ./deploy.sh`
trekt daarna ook de site zelf gelijk.

## MusicBrain verhuizen (MariaDB → Postgres)

> **Gedaan op 19 september 2026.** Live (dump van Quickhost) en lokaal bleken
> niet gelijk: lokaal had de opgeschoonde componentnamen, het nieuwere
> board-spec-formaat, vier pagina's, de deepdive-wiki en álle assets; live had
> een handvol admin-bewerkingen (menu, wiki `help` → members, planbord
> `cortex` + 4 kaarten, release `modular-mb-v0.2`) en 38 asset-verwijzingen
> met hash-namen die alleen op Quickhost stonden. Gekozen: **lokaal als basis**,
> de acht live-onderdelen er als nieuwe versies bovenop (`putItem`, `by:
> migratie-live`), `mark` met de live-wachtwoordhash, testaccounts weg. Dat
> resultaat (441 rijen, 1 user) is met `db:copy-to-pg` via de tunnel gekopieerd;
> de assets uit `sites/musicbrain/.assets` (389 bestanden) staan in het volume.
> `npm run smoke https://musicbrain.nl` groen. De stappen hieronder blijven als
> recept voor een volgende site.

MusicBrain draaide op MariaDB. De data gaat over met
`npm run db:copy-to-pg` ([copy-mariadb-to-pg.ts](../scripts/copy-mariadb-to-pg.ts)):
`content_items` en `users` rij voor rij, met id's, de hele bitemporale
historie en de wachtwoordhashes, in één transactie, met een controle rij voor
rij achteraf. Lokaal bewezen: 433 rijen en 3 users, en via de stores gelezen
(actuele content, versiegeschiedenis per item, publieke reads op vijf
momenten in juli) geven MariaDB en de kopie dezelfde antwoorden.

**Bron.** Vergelijk eerst de productiedump met je lokale database — beide
kregen content via de ingest, maar hebben elk een eigen historie en kunnen
uiteenlopen (bij MusicBrain deden ze dat, zie hierboven). Vergelijk de
*actuele* rijen per `(type, slug, lang)` met `JSON_EQUALS`, niet de rijen zelf.
De productiedump is het zekerst voor de **users**: wachtwoorden die live zijn
gezet, staan niet lokaal. Laad die dump desgewenst in de lokale container als aparte database
(`musicbrain_live`) en gebruik die als `--from`.

**Tijden.** De store schrijft `datetime` via drizzle, en drizzle zet altijd UTC
in de kolom — ongeacht de tijdzone van de server. Het script leest daarom als
UTC (`--tz` bestaat voor het geval dat ooit niet zo blijkt). Let op: de
`.jsonl`-bestanden van `npm run backup` bevatten verschoven tijden (backlog §6)
en zijn géén bron voor deze kopie.

1. Op de VPS het schema aanmaken: `./deploy.sh migrate musicbrain`.
2. Vanaf je eigen machine een tunnel naar de Postgres van de VPS:
   `ssh -N -L 5435:127.0.0.1:5434 vps1`
3. Lokaal, in een tweede terminal (wachtwoord = `MUSICBRAIN_DB_PASSWORD` uit
   de `.env` op de VPS):
   ```bash
   npm run db:copy-to-pg --      --from=mysql://imprint:imprint-dev@localhost:3306/musicbrain      --to=postgres://musicbrain:<wachtwoord>@localhost:5435/musicbrain --dry-run
   # ziet het er goed uit (aantallen, steekproef): nogmaals zonder --dry-run
   ```
   Het doel moet leeg zijn; `--replace` leegt het eerst (bijv. om later
   opnieuw te kopiëren vanuit de Quickhost-dump).
4. Assets naar het volume: lokaal `sites/musicbrain/.assets` (±80 MB) of de
   asset-map uit de Quickhost-export.
   ```bash
   tar czf assets.tgz -C sites/musicbrain/.assets . && scp assets.tgz vps1:/srv/imprint/
   # op de VPS:
   docker run --rm -v imprint_musicbrain_assets:/data -v /srv/imprint:/in alpine      sh -c 'tar xzf /in/assets.tgz -C /data && chown -R 1000:1000 /data'
   ```
5. (De tabel `api_tokens` voor de media-API komt met de migraties mee die
   `deploy.sh` bij elke uitrol draait; de toegestane origin
   `https://editor.musicbrain.nl` staat in `imprint.config.ts`.)
   `MUSICBRAIN_SESSION_SECRET`, `_INGEST_TOKEN` en `_GITHUB_WEBHOOK_SECRET`
   uit de Plesk-omgeving (of je lokale `sites/musicbrain/.env.local`)
   overnemen in `.env`; `SITES=musicbrain imprint`.
6. `SITES=musicbrain ./deploy.sh` en controleren vóór de DNS om gaat:
   `ssh -N -L 3000:127.0.0.1:3000 vps1` en dan http://localhost:3000 (ook `/admin`).
7. Caddy-blok aanzetten, bij Quickhost het A-record van `musicbrain.nl` en
   `www` naar de VPS zetten (`editor.musicbrain.nl` blijft voorlopig bij
   Quickhost, dat is statisch en werkt nog), `npm run smoke` tegen de
   live-URL. Daarna de Plesk-webhook op GitHub verwijderen.

## Assets naar MinIO

Sinds beeldbibliotheek stap 7 kan een site zijn bestanden in een eigen
MinIO-bucket bewaren in plaats van op het Docker-volume (ontwerp:
[beeldbibliotheek.md](design/beeldbibliotheek.md) §8). De URL's in de content
veranderen niet (`/api/assets/…`): de site serveert ze nog steeds zelf, met
dezelfde toegangsregels. Zolang `<SITE>_S3_*` in `.env` leeg is, blijft alles
op het volume.

**Stand (29 september 2026): uitgevoerd.** Beide sites lezen hun bestanden
uit hun bucket in de eigen MinIO (`imprint-minio-1`); MusicBrain 389
bestanden (78 MB) verhuisd, de Imprint-site had nog niets. De asset-volumes
staan er nog (terugvaloptie) en krijgen niets nieuws meer. `backup.sh` neemt
het MinIO-datavolume mee (`minio-data.tgz`).

▶ **Besluit (Mark): een eigen MinIO-container** in deze compose (dienst
`minio`, volume `minio_data`, alleen in `imprint_net`; console via een
SSH-tunnel naar `127.0.0.1:9011`). Los van de MinIO's van bitemporal en
Omnium, zodat hun upgrades de sites niet raken. De dienst start alleen als een
site een `<SITE>_S3_ENDPOINT` heeft.

Per site (hier MusicBrain; alles vanuit `/srv/imprint/deploy/vps`):

1. In `.env`: `MINIO_ROOT_PASSWORD` (eenmalig) en `MUSICBRAIN_S3_SECRET_KEY`
   invullen (`openssl rand -base64 24`); `MUSICBRAIN_S3_ENDPOINT` nog leeg.
2. Eerst de nieuwe code en het tools-image: `SITES=musicbrain ./deploy.sh`
   (de site blijft dan nog op het volume).
3. `./deploy.sh s3-setup musicbrain` — bucket `imprint-musicbrain` en een
   gebruiker die alleen die bucket mag.
4. `./deploy.sh s3-move musicbrain`, dan met `--apply` — kopieert het volume
   (`imprint_musicbrain_assets`, alleen-lezen gemount) naar de bucket; slaat
   over wat er al staat.
5. `MUSICBRAIN_S3_ENDPOINT=http://minio:9000` in `.env`, dan
   `SITES=musicbrain ./deploy.sh`. Een paar pagina's en `/admin/asset`
   controleren; nog eens `s3-move … --apply` vangt uploads op die tussen
   stap 4 en 5 op het volume landden.
6. Terug kan altijd: `MUSICBRAIN_S3_ENDPOINT` leegmaken en deployen — het
   volume staat er nog. Pas opruimen als de site een tijd goed op de bucket
   draait.

Let op: `npm run backup` en `npm run assets:gc` kennen de bucket nog niet
(backlog); een bucket back-up je met `mc mirror` of restic op de MinIO-data.

## Backups

[backup.sh](../deploy/vps/backup.sh): per site een `pg_dump -Fc` en een tar
van het asset-volume, plus `env.txt` (de secrets, `chmod 600`) en een
manifest, naar `/srv/imprint-backups/<datum>/`; 3 dagen bewaard. **Ook de twee
andere sites op de machine** (volksgebouwzeist.nl, psycholog.pi-utrecht.nl):
die hebben geen database, maar hun docker-volume (uploads, users.json,
evenementen) en hun `.env` staan nergens anders. Dat loopt via de regel `EXTRA`
bovenin het script — een site erbij is daar één vermelding
(`<volume>:<pad naar .env>`). Terugzet-
opdracht staat bovenin het script. `npm run backup` en `npm run assets:gc`
zijn nog MariaDB-only.

- **Vaste kopie in plaats van elke nacht** (sinds 29 december 2026): de
  bestanden van de Common Ground-demo wijzigen niet meer en waren met 569 MB
  per nacht de helft van de backup. Er staat één kopie in
  `/srv/imprint-backups/vast/commonground-assets-<datum>.tgz` (met
  `SHA256SUMS`); `backup.sh` slaat de map over zolang die er is
  (`FIXED_ASSETS` bovenin het script). De database gaat wel elke nacht mee.
  Komen er toch bestanden bij: `FIXED_ASSETS= SITES=commonground KEEP=99
  ./backup.sh` en de nieuwe `commonground-assets.tgz` met de datum in de naam
  naar `vast/` kopiëren.
- **Systeemlogboek**: journald is op de VPS begrensd op 200 MB
  (`/etc/systemd/journald.conf.d/imprint-limiet.conf`, `SystemMaxUse=200M`).
- **Cron** (sinds 19 september 2026, in de crontab van de deploy-gebruiker), een kwartier na
  Omnium: `15 3 * * * /srv/imprint/deploy/vps/backup.sh >>
  /srv/imprint-backups/backup.log 2>&1` — cron rekent in UTC, dus 05:15
  zomertijd. Eerste run met de hand gecontroleerd (dumps leesbaar met
  `pg_restore -l`, assets compleet).
- **Buiten de VPS**: de NAS haalt de map op, zoals bij Omnium
  (Bitemporal-runbook §8): TrueNAS → *Data Protection* → *Rsync Tasks* →
  **Pull**, host `62.129.142.42`, user `omnium`, remote path
  `/srv/imprint-backups/`, dagelijks 06:00, *Delete* uit. Zelfde SSH-sleutel
  van de NAS als voor Omnium. **Nog niet ingesteld** (de NAS stond uit).
  Tussendoor vanaf een eigen machine: `scp -r vps1:/srv/imprint-backups/<datum> …`
  (buiten gesynchroniseerde mappen — `env.txt` bevat de secrets).

## Pleio-bestanden naar de bibliotheek (showcase)

Na `./deploy.sh import-pleio commonground`:

```
./deploy.sh import-pleio-files commonground --dry-run   # telt
./deploy.sh import-pleio-files commonground             # haalt op, zet in de bibliotheek, herschrijft links
SITES=commonground ./deploy.sh                          # bouwen: de statische pagina's krijgen de nieuwe links
```

Het draait in de tools-container als gebruiker `node` met het volume van de
site (`imprint_commonground_assets`), zodat de site wat er landt kan lezen
en aanvullen. Reken op ruim 2 GB (originelen plus WebP-varianten).
Herhaalbaar: een bestand dat er al is wordt overgeslagen.

## Bezoekstatistiek (GoAccess)

Caddy schrijft per site een toegangslog naar `/var/log/caddy/<site>.log`
(JSON, IP's ingekort tot /24 en /48, zonder cookies, Authorization en
`token`-parameters; geroteerd bij 50 MB, 30 dagen bewaard). De blokken staan
in `Caddyfile.snippet`. `stats.sh` maakt daar elk uur met GoAccess een
rapport van in `/srv/imprint-stats/<site>/index.html`, met een eigen
database per site zodat de historie langer blijft dan de logs. De
containers zien die map read-only op `/data/stats` (`STATS_REPORT_DIR`),
en de admin toont het onder Statistieken. Start een site eerder dan haar
eerste rapport, dan maakt Docker de map aan als root en kan `stats.sh` er
niet in schrijven: het script meldt dat, slaat die site over en gaat door
met de rest. Oplossen met `sudo chown <deploy-gebruiker>: /srv/imprint-stats/<site>`.

Eenmalig: `sudo apt install goaccess`, de `log`-blokken in
`/etc/caddy/Caddyfile` (daarna `sudo caddy validate --config
/etc/caddy/Caddyfile && sudo systemctl reload caddy`). Let op: `caddy validate` als root maakt de logbestanden aan als root, en dan schrijft Caddy er stil niets in: daarna `sudo chown caddy:caddy /var/log/caddy/*.log` en nog een reload. En in de crontab van
de deploy-gebruiker:

```
5 * * * * /srv/imprint/deploy/vps/stats.sh >> /srv/imprint-backups/stats.log 2>&1
```

## De dagelijkse mededelingen-mail (cron)

De showcase stuurt leden één mail per dag met wat er nieuw voor ze is
(communities.md §4.4). De site verstuurt zelf (SMTP in `.env`); cron geeft
alleen het sein: `./deploy.sh digest commonground` doet `POST /api/digest`
op de loopback-poort met `COMMONGROUND_INGEST_TOKEN` uit `.env` (zet hem
eenmalig: `openssl rand -base64 24`; de container leest hem als
`INGEST_TOKEN`, dus daarna één keer herstarten). `--dry` telt alleen.
Crontab van de deploy-gebruiker (UTC; 06:30 UTC = 08:30 zomertijd):

```
30 6 * * * /srv/imprint/deploy/vps/deploy.sh digest commonground >> /srv/imprint-backups/digest.log 2>&1
```

## De klok van de prikker (cron)

Een agendaas en een afspraakpagina verdwijnen na hun bewaartermijn. Zonder
klok gebeurt dat pas als iemand een nieuwe maakt; op een rustige site is dat
later dan de privacytekst belooft. Dezelfde klok mailt de organisator een dag
voor een agendaas sluit. `./deploy.sh prikker agendaas` doet
`POST /api/prikker` op de loopback-poort met `AGENDAAS_INGEST_TOKEN` uit
`.env` (zet hem eenmalig: `openssl rand -base64 24`; de container leest hem
als `INGEST_TOKEN`, dus daarna één keer `SITES=agendaas ./deploy.sh` of
`docker compose up -d agendaas`). Het antwoord noemt alleen aantallen.
Crontab van de deploy-gebruiker, elk uur:

```
20 * * * * /srv/imprint/deploy/vps/deploy.sh prikker agendaas >> /srv/imprint-backups/prikker.log 2>&1
```

## Periodieke controle

Alleen lezen, niets wijzigen. Af en toe draaien, of in een nieuwe Claude-sessie
vragen: "doe de periodieke controle uit docs/deploy-vps.md".

```bash
# 1. Backups gemaakt? Verwacht: één dagmap per nacht, ±40 MB (Imprint) en ±760 KB (Omnium).
ssh vps1 'ls -1 /srv/imprint-backups /srv/omnium/backups; tail -5 /srv/imprint-backups/backup.log'

# 2. Heeft de NAS opgehaald? Verwacht: elke ochtend rond 04:00 UTC twee logins.
ssh vps1 'sudo journalctl -u ssh --since "-3 days" | grep tKLj6Xdk | grep Accepted'

# 3. Draaien alle sites? Verwacht: 200, of 301/308 voor de doorverwijzingen.
for u in musicbrain.nl imprint-engine.nl editor.musicbrain.nl volksgebouwzeist.nl          psycholog.pi-utrecht.nl/pl app.omnium-ide.nl/viz/react/ omnide.nl; do
  printf "%-40s " $u; curl -s -o /dev/null -w "%{http_code}
" https://$u; done

# 4. Ruimte en geheugen.
ssh vps1 'df -h / | tail -1; free -h | sed -n 2p; docker system df'
```

**De build-cache van Docker is de grootverbruiker.** Elke deploy laat lagen
achter; op 24 september 2026 stond hij op 15 GB (schijf 61% vol) na een week
met veel builds op de VPS. `ssh vps1 'docker builder prune -f'` gaf 11,5 GB
terug en bracht de schijf naar 32%; de cache die nog actief in gebruik is,
blijft staan, dus de volgende deploy is niet merkbaar langzamer. Loopt de
schijf boven ~70%, dan is dit het eerste dat je doet. Sinds 30 november 2026
ruimt `deploy.sh` na elke deploy zelf op: losgeraakte images
(`docker image prune -f`) en de bouwcache terug tot `BUILD_CACHE_MAX`
(standaard 3 GB, `docker builder prune --max-used-space`); aan het eind meldt
hij hoeveel schijf er vrij is. Toen stond de schijf op 90% (7 GB cache,
1,8 GB oude images); na opruimen 67%. Ongebruikte images met een tag (van een
uitgezette site) ruimt hij niet op: dat blijft `docker image prune -a -f`
met de hand.

**Geheugen.** 7,7 GB werkgeheugen, sinds 30-11 4 GB swap (`/swapfile` en
`/swapfile2`, beide in `/etc/fstab`). De sites samen gebruiken ~3,5 GB; een
`next build` vraagt er tijdelijk een paar GB bij, daarom bouwt `deploy.sh` de
sites na elkaar. Breekt een build af met `Killed` (exit 137), of komen er nog
meer sites bij, dan is 16 GB de volgende stap.

Op de NAS: in **Data Protection** moeten de twee Rsync-taken op SUCCESS staan en
de snapshot-taak (`Pool1/backup/vps1`, 07:00, 2 weken) moet snapshots maken.

## Een site erbij

1. `sites/<naam>/` met `next.config.ts` zoals de andere twee (`output` via
   `NEXT_OUTPUT`, `outputFileTracingRoot`) en `assets` uit de omgeving in
   `imprint.config.ts`; de `package.json` erbij in de [Dockerfile](../Dockerfile)
   (de `COPY`-regels vóór `npm ci`).
2. Service in [compose.yml](../deploy/vps/compose.yml) (kopie van `imprint`,
   eigen loopback-poort en volume), `<NAAM>_DB_PASSWORD` en
   `<NAAM>_SESSION_SECRET` in `.env`.
3. Database + rol met de hand (het init-script draait alleen op een lege
   datamap) — de opdracht staat bovenin [pg-init.sh](../deploy/vps/pg-init.sh).
4. Caddy-blok, DNS, `SITES=<naam> ./deploy.sh`.

**Voorbeeld: de Common Ground-showcase** (`commonground`, op de VPS poort 3400: 3200 en 3300 zijn van volksgebouw en psycholog). De
service, het Caddy-blok (`commonground.imprint-engine.nl`) en de
Dockerfile-regel staan klaar; op de VPS:

```bash
cd /srv/imprint/deploy/vps
# geheimen in .env, zonder ze te tonen
printf 'COMMONGROUND_DB_PASSWORD=%s
COMMONGROUND_SESSION_SECRET=%s
'   "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" >> .env
# SITES in .env aanvullen met commonground
set -a; . ./.env; set +a
docker compose exec -T postgres psql -U postgres   -c "CREATE ROLE commonground LOGIN PASSWORD '$COMMONGROUND_DB_PASSWORD'"   -c "CREATE DATABASE commonground OWNER commonground"
./deploy.sh migrate commonground
./deploy.sh import-pleio commonground --base-url=https://commonground.imprint-engine.nl
./deploy.sh user commonground add <naam> admin
SITES=commonground ./deploy.sh
```

**Mail voor leden** (design/mail.md): zet in `.env` op de VPS
`COMMONGROUND_SMTP_HOST`, `_SMTP_USER`, `_SMTP_PASS` en `_MAIL_FROM` (een
mailbox bij Quickhost, poort 465) en herstart de site (`SITES=commonground
./deploy.sh`). Zonder die vier zegt registreren dat mail niet is ingesteld.
De tabellen voor leden komen met de gewone migratie in `deploy.sh`.

**De Omnium-site** (`omnium`, poort 3500, `omnium.imprint-engine.nl`): zelfde
stappen, met de seed in plaats van de Pleio-import:

```bash
printf 'OMNIUM_DB_PASSWORD=%s
OMNIUM_SESSION_SECRET=%s
' "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" >> .env
set -a; . ./.env; set +a
docker compose exec -T postgres psql -U postgres -c "CREATE ROLE omnium LOGIN PASSWORD '$OMNIUM_DB_PASSWORD'" -c "CREATE DATABASE omnium OWNER omnium"
docker compose build tools   # migrate/seed draaien in het tools-image; alleen een volle deploy bouwt dat opnieuw
./deploy.sh migrate omnium
./deploy.sh seed omnium --only=site,page,menu
SITES=omnium ./deploy.sh
```

**markwestbroek.nl** (`markwestbroek`, poort 3800; live sinds 15 november 2026): zelfde
patroon als de Omnium-site, zonder bucket. Op de VPS:

```bash
printf 'MARKWESTBROEK_DB_PASSWORD=%s\nMARKWESTBROEK_SESSION_SECRET=%s\n' \
	"$(openssl rand -hex 24)" "$(openssl rand -hex 32)" >> .env   # en SITES aanvullen
set -a; . ./.env; set +a
docker compose exec -T postgres psql -U postgres -c "CREATE ROLE markwestbroek LOGIN PASSWORD '$MARKWESTBROEK_DB_PASSWORD'" -c "CREATE DATABASE markwestbroek OWNER markwestbroek"
./deploy.sh migrate markwestbroek
./deploy.sh seed markwestbroek --only=site,page,menu
./deploy.sh user markwestbroek add <naam> admin
SITES=markwestbroek ./deploy.sh
```

Daarna bij de registrar de A-records `markwestbroek.nl`, `www` en `woonwagen`
naar de VPS (geen AAAA naar een parkeeradres laten staan), de drie blokken uit
[Caddyfile.snippet](../deploy/vps/Caddyfile.snippet) erbij en
`sudo systemctl reload caddy`. `pf.markwestbroek.nl` (Adobe Portfolio) en
`pi.markwestbroek.nl` blijven bij hun eigen host: die records niet aanraken.
Let op de zone bij Quickhost: `mail.markwestbroek.nl` heeft geen eigen record
maar valt onder de wildcard `*.markwestbroek.nl` (laten staan!), en
`webmail` was een CNAME naar het hoofddomein; die wijst nu naar
`mail.markwestbroek.nl`. `www` en `woonwagen` kregen een eigen A-record
(zonder AAAA: een eigen record schakelt de wildcard-AAAA voor die naam uit).
De `noindex` is eraf sinds december 2026 (actief na de eerstvolgende deploy). Het
contactformulier mailt pas als `MARKWESTBROEK_SMTP_*`, `MARKWESTBROEK_MAIL_FROM`
en `MARKWESTBROEK_CONTACT_TO` in `.env` staan (zie `.env.example`).

Inhoud uit de repo bijwerken (de woonwagenpagina's komen voorlopig uit de
JSON): niet opnieuw seeden, dat vervangt alle pagina's. Zet alleen de
genoemde pagina's als nieuwe versie; een pagina die sindsdien in de admin is
bewerkt, slaat het script over (tenzij `--force`):

```bash
git -C /srv/imprint pull --ff-only && docker compose build tools
set -a; . ./.env; set +a
docker compose run --rm -e DATABASE_URL="postgres://markwestbroek:$MARKWESTBROEK_DB_PASSWORD@postgres:5432/markwestbroek" 	tools npm run put:pages --workspace=markwestbroek -- woonwagen woonwagen/pl
SITES=markwestbroek ./deploy.sh   # de SSG-pagina's opnieuw bouwen
```

**paratmos.nl** (`paratmos`, poort 3900; **live sinds 26 november 2026**): de zakelijke site
van Paratmos, met blog, kennisbank en begrippen als plugins. Het oude WordPress
blijft bij Exsilia (Plesk) draaien op `oud.paratmos.nl` (gekloond met de WP
Toolkit); daar staan ook de DNS en de mail. Uitrollen kan zonder dat er iets
verandert aan wat bezoekers zien: pas het omzetten van de A-records doet dat.

1. Klaarzetten op de VPS (de site draait daarna alleen op loopback):

   ```bash
   cd /srv/imprint/deploy/vps
   ss -ltn | grep -q ':3900 ' && echo "3900 is bezet: zet PARATMOS_PORT in .env"
   printf 'PARATMOS_DB_PASSWORD=%s\nPARATMOS_SESSION_SECRET=%s\n' \
   	"$(openssl rand -hex 24)" "$(openssl rand -hex 32)" >> .env   # en SITES aanvullen met paratmos
   set -a; . ./.env; set +a
   docker compose exec -T postgres psql -U postgres -c "CREATE ROLE paratmos LOGIN PASSWORD '$PARATMOS_DB_PASSWORD'" -c "CREATE DATABASE paratmos OWNER paratmos"
   ./deploy.sh migrate paratmos
   ./deploy.sh seed paratmos --only=site,menu --lang=nl
   # Pagina's, kennisbank, begrippen en blog: de seed kent de plugin-typen niet.
   docker compose run --rm -e DATABASE_URL="postgres://paratmos:$PARATMOS_DB_PASSWORD@postgres:5432/paratmos" tools npm run put:content --workspace=paratmos
   ./deploy.sh user paratmos add <naam> admin
   SITES=paratmos ./deploy.sh
   ```

2. Bekijken vóór de DNS om is: dat was **https://nieuw.paratmos.nl** (21-26
   november; een eigen A-record bij Exsilia, dat adres stuurt nu door naar
   paratmos.nl), of via een tunnel vanaf je eigen machine:
   `ssh -L 3900:127.0.0.1:3900 <vps>` en dan `http://localhost:3900`
   (ook `/admin`).
3. Overschakelen: in Plesk bij Exsilia (*DNS Settings* van paratmos.nl) alleen
   de A-records van `paratmos.nl` en `www.paratmos.nl` naar de VPS zetten.
   **`paratmos.nl` heeft ook een AAAA-record** (IPv6 naar Exsilia): dat moet
   weg, anders mislukt het certificaat van Let's Encrypt en komen
   IPv6-bezoekers nog bij WordPress uit. `mail`, de MX- en SPF-record, `oud`
   en de wildcard blijven staan (`vps1.paratmos.nl`, de naam van de VPS, valt
   onder de wildcard en heeft geen eigen record). Twee valkuilen die op
   26-11 bleken: `www` had geen eigen record maar viel onder de wildcard (dus
   een nieuw A-record `www`, zonder AAAA), en `webmail` was een CNAME naar
   `paratmos.nl` (omgezet naar `mail.paratmos.nl`, anders gaat webmail mee naar
   de VPS). Daarna de blokken uit
   [Caddyfile.snippet](../deploy/vps/Caddyfile.snippet) erbij en
   `sudo systemctl reload caddy`. Het blok stuurt de oude WordPress-adressen
   (`/?page_id=…`, `/?p=…`) door naar de nieuwe pagina's. Let op: `sudo caddy
   validate` maakt een nieuw logbestand als root aan, waarna de reload faalt
   (`permission denied`); dan `sudo chown caddy:caddy /var/log/caddy/paratmos.log`.
4. Na de omzetting: `noindex` eraf (`sites/paratmos/src/app/layout.tsx`) zodra
   de teksten zijn nagelopen, en het oude WordPress op `oud.paratmos.nl`
   opruimen als het niet meer nodig is.

Het contactformulier mailt pas als `PARATMOS_SMTP_*`, `PARATMOS_MAIL_FROM` en
`PARATMOS_CONTACT_TO` in `.env` staan (zie `.env.example`). Inhoud uit de repo
later bijwerken: dezelfde `put:content`-regel; ongewijzigde items en items die
in de admin zijn bewerkt, slaat hij over (tenzij `--force`). Daarna
`SITES=paratmos ./deploy.sh` voor de SSG-pagina's.

**agendaas.nl** (`agendaas`, poort 3950; **live sinds 30 november 2026**,
vindbaar sinds december 2026): de prikker (`plugin-prikker`, plan in
[design/prikker-en-agenda-delen.md](design/prikker-en-agenda-delen.md)). De
adressen van de prikker staan onder `/a` (`/a/meedoen`, `/a/beheer`,
`/a/privacy`; `sites/agendaas/src/lib/paths.ts`).
De eerste site met een plugin met eigen tabellen: `deploy.sh` draait na
`db:migrate:pg` ook `db:migrate:plugins -- --site=agendaas`
([design/plugin-opslag.md](design/plugin-opslag.md)).

0. **Eerst ruimte maken** (gemeten 29-11: 5,8 GB vrij, geen swap; gedaan
   op 29-11, sindsdien 2 GB swap). Vraagt akkoord van Mark:

   ```bash
   docker builder prune -f      # ~7,6 GB bouwcache
   docker image prune -a -f     # ~4,3 GB ongebruikte images (draaiende blijven)
   sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
   sudo mkswap /swapfile && sudo swapon /swapfile
   echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
   ```

1. Database, geheimen en eerste deploy:

   ```bash
   cd /srv/imprint/deploy/vps
   printf 'AGENDAAS_DB_PASSWORD=%s\nAGENDAAS_SESSION_SECRET=%s\n' \
     "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" >> .env
   # met de hand in .env: SITES aanvullen met agendaas
   set -a; . ./.env; set +a
   docker compose exec -T postgres psql -U postgres -c "CREATE ROLE agendaas LOGIN PASSWORD '$AGENDAAS_DB_PASSWORD'" -c "CREATE DATABASE agendaas OWNER agendaas"
   docker compose build tools           # het tools-image moet de nieuwe site en plugin kennen
   ./deploy.sh migrate agendaas         # kernschema én de tabellen van de prikker
   ./deploy.sh seed agendaas --only=site,page,menu --lang=nl
   ./deploy.sh user agendaas add <naam> admin
   SITES=agendaas ./deploy.sh
   curl -sI http://127.0.0.1:3950/a | head -1   # 200
   ```

   Valkuil: `docker compose run` (dus ook `migrate`, `seed` en `user`) leest
   stdin leeg. In een script via `ssh … bash -s` draait daarna niets meer;
   zet zo'n script met `scp` op de VPS en start het met `bash script.sh`.
   Na de build stond de swap op 1,8 van de 2 GB: een zwaardere build past er
   niet meer naast.

2. **DNS** (bij mijn.host, waar agendaas.nl staat): A-records `agendaas.nl` en
   `www.agendaas.nl` naar het VPS-adres (hetzelfde als `imprint-engine.nl`),
   **geen AAAA**; de wildcard-records van mijn.host zijn weg. De MX-records
   van mijn.host blijven (ontvangen loopt daar). Daarna de blokken `agendaas.nl`, `www.agendaas.nl` (en,
   als dat A-record er ook komt, `afspraak.imprint-engine.nl`) uit
   [Caddyfile.snippet](../deploy/vps/Caddyfile.snippet) erbij en
   `sudo systemctl reload caddy` (zie de valkuil over `caddy validate`).
   Op 30-11 alleen `agendaas.nl` en `www`; `afspraak.imprint-engine.nl` heeft
   nog geen A-record.
3. **Mail** (beheerlink, wijziglink). Zonder `AGENDAAS_SMTP_*` kan in
   productie alleen een ingelogd account met bevestigd adres een agendaas
   maken, en registreren lukt dan ook niet: zonder mail is de site voor
   bezoekers dus niet bruikbaar. De relay is **Scaleway Transactional Email**
   (EU, Parijs; zie [design/mail.md](design/mail.md)): organisatie "Paratmos",
   project "Imprint", domein `agendaas.nl` geverifieerd.
   - DNS bij mijn.host: SPF
     `v=spf1 a mx include:spf.mijn.host include:_spf.tem.scaleway.com ~all`,
     de DKIM-TXT op `<project-id>._domainkey` (waarde uit de Scaleway-console),
     DMARC `p=reject` stond er al.
   - `.env`: `AGENDAAS_SMTP_HOST=smtp.tem.scaleway.com`, `AGENDAAS_SMTP_PORT=465`,
     `AGENDAAS_SMTP_USER=<project-id>`, `AGENDAAS_MAIL_FROM="Agendaas <noreply@agendaas.nl>"`
     en `AGENDAAS_SMTP_PASS` = de secret key van een eigen IAM-application
     (`agendaas-smtp`, alleen `TransactionalEmailEmailFullAccess` op het
     project). Daarna `docker compose up -d agendaas`.
   - Getest op 30-11: DKIM, SPF en DMARC pass.
   - Let op: het VPS-adres valt in een Spamhaus-SBL-vermelding van de hele
     range van mijn.host (SBL701186, 30-11, spam van andere klanten). De
     mail zelf gaat via Scaleway, maar links naar agendaas.nl scoren daardoor
     iets slechter (`URIBL_SBL_A`). Delisting via mijn.host aangevraagd;
     anders een ander IP-adres.
4. De `noindex` is eraf sinds december 2026 (akkoord van Mark op de
   teksten); wordt actief bij de eerstvolgende deploy van de site.

Opruimen van verlopen agendazen gebeurt nu bij elke nieuwe agendaas; een
dagelijkse taak (`PrikkerService.purge()`) volgt in fase 2.

**lichtdraad.nl** (`lichtdraad`, poort 3960; `noindex`; uitgerold op 26-12-2026):
films en liedjes. Zelfde stappen als pi hieronder, met `lichtdraad` /
`LICHTDRAAD_*` en `--lang=nl` bij de seed. De films en geluiden gaan apart, vanaf
de machine waar ze staan:

```bash
ssh <vps> 'sudo mkdir -p /srv/lichtdraad-media && sudo chown "$USER" /srv/lichtdraad-media'
scp sites/lichtdraad/public/media/*.mp[34] <vps>:/srv/lichtdraad-media/
```

Caddy geeft `/media/*` rechtstreeks uit die map (`Caddyfile.snippet`); via de
tunnel op poort 3960 doen de films het dus niet. `backup.sh` neemt de map niet
mee: de bronnen staan op Marks pc. DNS: A-records voor `lichtdraad.nl` en `www`
naar het VPS-adres, zonder AAAA.

Pagina's die in de repo zijn gewijzigd, zet je als nieuwe versie in de database;
wat in de admin is bewerkt, blijft staan (tenzij `--force`). Daarna opnieuw
uitrollen, want de pagina's worden bij de build gemaakt:

```bash
docker compose run --rm -T -e DATABASE_URL="postgres://lichtdraad:$LICHTDRAAD_DB_PASSWORD@postgres:5432/lichtdraad" \
	tools npm run put:content --workspace=lichtdraad -- films/donker-is-de-aarde
```

De partituren bij de films staan niet in git. Zet ze (van de machine waar ze
staan) op de VPS in `/tmp/partituur/` en voeg ze toe aan de mediabibliotheek,
vóór de uitrol die ze laat zien:

```bash
docker compose run --rm -T --user node -e DATABASE_URL="postgres://lichtdraad:$LICHTDRAAD_DB_PASSWORD@postgres:5432/lichtdraad" \
	-v imprint_lichtdraad_assets:/data/assets -e ASSET_ROOT=/data/assets -v /tmp/partituur:/partituur:ro \
	tools npm run put:media --workspace=lichtdraad -- /partituur/partituur-<film>.json
```

Met `--replace` erbij krijgt een bestaande partituur het nieuwe bestand. De losse
sporen en partijen waar een partituur naar verwijst, gaan met `scp` naar
`/srv/lichtdraad-media/songs/` en `/srv/lichtdraad-media/midi/`, vóór de partituur.

**vedatour.org** (`vedatour`, poort 3990; `noindex`): de tour van Vedaji, in
vijf talen. Zelfde stappen als pi hieronder, met `vedatour` / `VEDATOUR_*`,
`--lang=en` bij de seed, en na de seed ook de bijeenkomsten (de root-seed kent
geen evenementen):

```bash
docker compose run --rm -T -e DATABASE_URL="postgres://vedatour:$VEDATOUR_DB_PASSWORD@postgres:5432/vedatour" \
	tools npm run put:content --workspace=vedatour -- event
```

Tickets (`design/betalingen.md`): zet `VEDATOUR_MOLLIE_API_KEY` en de
`VEDATOUR_SMTP_*` in `.env` en maak de container opnieuw
(`docker compose up -d vedatour`). Leeg = niets te koop; `test_…` = proef met
de melding "testmodus"; `live_…` = echt geld, en alleen als de mail is
ingevuld. De tabellen komen mee met `deploy.sh` (`db:migrate:plugins`). De
webhook is `https://vedatour.org/api/payments/webhook`; de site geeft dat adres
zelf bij elke betaling aan Mollie door.

DNS bij mijn.host: A-records voor `vedatour.org` en `www` naar het VPS-adres;
de AAAA-records van de parkeerpagina weg, anders mislukt het certificaat.
Let op bij elke nieuwe site: de Dockerfile kopieert `public/`, dus die map moet
bestaan (desnoods met alleen `.gitkeep`).

**pi-utrecht.nl** (`pi`, poort 3980; live sinds 11 december 2026, zo uitgerold;
nog `noindex`, het contactformulier wacht op SMTP): Marks praktijk voor
Postural Integration, overgezet van het WordPress op pi.markwestbroek.nl. Dat
WordPress blijft voorlopig staan als reserve; daar verandert niets aan.
**`psycholog.pi-utrecht.nl` is Ewa's site** (eigen stack, poort 3300, eigen
A-record en eigen Caddy-blok): bij het omzetten alleen de records van
`pi-utrecht.nl` en `www` aanraken, niet die van `psycholog` (en geen wildcard
die eroverheen valt).

1. Klaarzetten op de VPS (de site draait daarna alleen op loopback):

   ```bash
   cd /srv/imprint/deploy/vps
   git -C /srv/imprint pull --ff-only
   ss -ltn | grep -q ':3980 ' && echo "3980 is bezet: zet PI_PORT in .env"
   printf 'PI_DB_PASSWORD=%s\nPI_SESSION_SECRET=%s\n' \
   	"$(openssl rand -hex 24)" "$(openssl rand -hex 32)" >> .env   # en SITES aanvullen met pi
   set -a; . ./.env; set +a
   docker compose exec -T postgres psql -U postgres -c "CREATE ROLE pi LOGIN PASSWORD '$PI_DB_PASSWORD'" -c "CREATE DATABASE pi OWNER pi"
   docker compose build tools           # het tools-image moet de nieuwe site kennen
   ./deploy.sh migrate pi
   ./deploy.sh seed pi --only=site,page,menu --lang=nl   # pagina's en menu in nl én en
   ./deploy.sh user pi add <naam> admin
   SITES=pi ./deploy.sh
   ```

   Het contactformulier mailt pas als `PI_SMTP_*`, `PI_MAIL_FROM` en
   `PI_CONTACT_TO` in `.env` staan (dezelfde relay als markwestbroek kan;
   zie `.env.example`); daarna `docker compose up -d pi`.
2. Bekijken vóór de DNS om is, via een tunnel vanaf je eigen machine:
   `ssh -L 3980:127.0.0.1:3980 <vps>` en dan `http://localhost:3980` (ook
   `/admin`).
3. Overschakelen: bij de DNS-beheerder van pi-utrecht.nl de A-records van
   `pi-utrecht.nl` en `www.pi-utrecht.nl` naar het VPS-adres zetten (hetzelfde
   als `imprint-engine.nl`), **zonder AAAA**. Nu stuurt pi-utrecht.nl door naar
   pi.markwestbroek.nl; die doorverwijzing (bij de huidige host) moet weg, anders
   blijft hij winnen. Daarna de blokken `pi-utrecht.nl` en `www.pi-utrecht.nl`
   uit [Caddyfile.snippet](../deploy/vps/Caddyfile.snippet) erbij en
   `sudo systemctl reload caddy`. Controleer daarna dat
   https://psycholog.pi-utrecht.nl/pl nog werkt. Laat in de DNS de wildcard en
   de mailrecords staan (die wijzen naar de oude host), maar zet
   `webmail.pi-utrecht.nl` op `mail.pi-utrecht.nl`: als CNAME naar de apex
   verhuist hij anders mee naar de VPS.
4. Na de omzetting: `noindex` eraf (`sites/pi/src/app/layout.tsx`) zodra de
   teksten zijn nagelopen. Later eventueel pi.markwestbroek.nl laten
   doorsturen naar pi-utrecht.nl en het WordPress opruimen.

**De taaltraining** (`taal`, poort 3700, `taal.imprint-engine.nl`; live sinds
12 november 2026, zo uitgerold).
De opnamen gaan vanaf het begin naar een eigen bucket, dus er valt niets te
verhuizen. Op de VPS:

```bash
cd /srv/imprint/deploy/vps
# geheimen in .env, zonder ze te tonen
printf 'TAAL_DB_PASSWORD=%s\nTAAL_SESSION_SECRET=%s\nTAAL_S3_SECRET_KEY=%s\n' \
  "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" >> .env
# met de hand in .env: TAAL_S3_BUCKET=imprint-taal, TAAL_S3_ACCESS_KEY=imprint-taal,
# TAAL_AZURE_TTS_KEY=<de sleutel uit Azure>, en SITES aanvullen met taal
set -a; . ./.env; set +a
docker compose exec -T postgres psql -U postgres -c "CREATE ROLE taal LOGIN PASSWORD '$TAAL_DB_PASSWORD'" -c "CREATE DATABASE taal OWNER taal"
docker compose build tools           # het tools-image moet de nieuwe site en plugin kennen
./deploy.sh migrate taal
./deploy.sh seed taal --only=site,page,menu
./deploy.sh import-lessen taal       # de vijf lessen uit sites/taal/lessen, via de store
./deploy.sh user taal add <naam> admin
./deploy.sh s3-setup taal            # bucket imprint-taal + gebruiker
echo 'TAAL_S3_ENDPOINT=http://minio:9000' >> .env
SITES=taal ./deploy.sh
```

Daarna het A-record `taal.imprint-engine.nl` naar de VPS, het Caddy-blok uit
[Caddyfile.snippet](../deploy/vps/Caddyfile.snippet) erbij en
`sudo systemctl reload caddy`. Audio: inloggen op `/admin`, Taal → Audio, per
les *Genereer*. De sleutel staat alleen in `.env` op de VPS en komt via de
compose-omgeving in de draaiende container, niet in de image. Een les
gewijzigd in het bestand: `./deploy.sh import-lessen taal` en daarna
`SITES=taal ./deploy.sh`; de opnamen van ongewijzigde zinnen blijven.

**Pools voor Nederlandstaligen** (`jezyk.imprint-engine.nl`) is dezelfde site
en dezelfde container: het pakket `/nl/polski` met de ingang `/nl`. Er is geen
eigen database, image of poort. Nodig: het A-record `jezyk.imprint-engine.nl`
naar de VPS (bij de DNS-beheerder van imprint-engine.nl), het Caddy-blok
`jezyk.imprint-engine.nl` uit de snippet (het herschrijft `/` naar `/nl`) en
`sudo systemctl reload caddy`. De lessen komen mee met
`./deploy.sh import-lessen taal`; de pagina's `home-nl` en `over-de-methode`
en het menu `main-nl` met `./deploy.sh seed taal --only=page,menu --new`
(`--new` laat bestaande pagina's en menu's met rust). De Poolse opnamen maak je net als de
Nederlandse in de admin (Taal → Audio); de stem is `pl-PL-ZofiaNeural`.

**Hindi voor Nederlandstaligen** (`bhasha.imprint-engine.nl`) gaat net zo:
het pakket `/nl/hindi` met de ingang `/hindi`, in dezelfde container. Nodig:
het A-record `bhasha.imprint-engine.nl` naar de VPS, het Caddy-blok
`bhasha.imprint-engine.nl` uit de snippet (het herschrijft `/` naar
`/hindi`), `./deploy.sh import-lessen taal` en
`./deploy.sh seed taal --only=page,menu --new` (de pagina `home-hi` en het
menu `main-hi`). De stem voor de opnamen is `hi-IN-SwaraNeural`.

**Punjabi voor Nederlandstaligen** (`boli.imprint-engine.nl`) staat op
`/punjabi` van dezelfde container. Nodig: het A-record
`boli.imprint-engine.nl` naar de VPS, het Caddy-blok
`boli.imprint-engine.nl` uit de snippet (het herschrijft `/` naar
`/punjabi`), `./deploy.sh import-lessen taal` en
`./deploy.sh seed taal --only=page,menu --slug=home-pa,main-pa --lang=en`
(de taalsite bewaart haar pagina's en menu's als `en`), daarna
`SITES=taal ./deploy.sh`. De stem is `pa-IN-VaaniNeural`.

Let op bij `import-lessen` en `seed`: ze draaien in de tools-image, en die
bouwt `deploy.sh` pas bij een gewone uitrol opnieuw. Komen er nieuwe lessen of
pagina's mee, bouw de tools-image dan eerst (`docker compose build tools`),
anders importeer je de lessen van de vorige keer. Een menu dat al bestaat
(zoals `main-hi`, dat er nu *Woorden* bij krijgt) verandert niet met `--new`:
pas het aan in de admin (Menu's), of zet alleen dat menu opnieuw uit zijn
bestand met `./deploy.sh seed taal --only=menu --slug=main-hi` (de andere
menu's blijven zoals ze in de admin zijn).

Accounts voor leerlingen sturen mail (bevestigen, wachtwoord vergeten): zet
`TAAL_SMTP_HOST`, `TAAL_SMTP_USER`, `TAAL_SMTP_PASS` en `TAAL_MAIL_FROM` in
`.env` en herstart de site (`docker compose up -d taal`). Zonder die waarden
geeft registreren een foutmelding; de lessen werken gewoon. Het
contactformulier mailt naar `TAAL_CONTACT_TO` (alleen in `.env`).

De voorpagina en de pagina over de methode staan in `sites/taal/content/pages`
en komen met `./deploy.sh seed taal --only=page` in de database. Let op: dat
maakt van elke pagina in die map een nieuwe versie, ook als iemand haar in de
studio heeft aangepast.

Opnieuw importeren (Pleio gewijzigd): `./deploy.sh import-pleio commonground`
en daarna `SITES=commonground ./deploy.sh`, want de build leest de database.

**De demo** (`demo`, poort 3850, demo.imprint-engine.nl; ontwerp in
[design/editor-demo.md](design/editor-demo.md)). Eenmalig:

```bash
cd /srv/imprint/deploy/vps
# geheimen in .env, zonder ze te tonen; DEMO_ADMIN_PASSWORD is voor het account `beheer`
printf 'DEMO_DB_PASSWORD=%s
DEMO_SESSION_SECRET=%s
DEMO_ADMIN_PASSWORD=%s
'   "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" "$(openssl rand -hex 12)" >> .env
# SITES in .env aanvullen met demo
set -a; . ./.env; set +a
docker compose exec -T postgres psql -U postgres -c "CREATE ROLE demo LOGIN PASSWORD '$DEMO_DB_PASSWORD'" -c "CREATE DATABASE demo OWNER demo"
docker compose build tools
./deploy.sh reset demo || true      # de eerste keer bestaat de container nog niet: herstarten faalt
SITES=demo ./deploy.sh
```

Daarna het A-record `demo.imprint-engine.nl` naar de VPS, het Caddy-blok uit
de snippet en `sudo systemctl reload caddy`.

Leegmaken gaat met de hand, als de demo te vol raakt (geen cron):
`./deploy.sh reset demo`. De agenda in de seed reikt zo'n drie maanden vooruit.

`reset` weigert elke andere site. `backup.sh` slaat de demo over. Na een
gewone uitrol (`SITES=demo ./deploy.sh`) blijft de inhoud van die dag staan;
de seed draait alleen bij een reset.

**De help-site** (`help`, poort 3150, help.imprint-engine.nl; ontwerp in
[design/help-site.md](design/help-site.md)). De build importeert
`docs/handleiding.md` in de database, dus bijwerken is gewoon
`SITES=help ./deploy.sh` (na de merge van een wijziging in de handleiding).
Eenmalig:

```bash
cd /srv/imprint/deploy/vps
printf 'HELP_DB_PASSWORD=%s\n' "$(openssl rand -hex 24)" >> .env   # zonder het te tonen
# SITES in .env aanvullen met help
set -a; . ./.env; set +a
docker compose exec -T postgres psql -U postgres -c "CREATE ROLE help LOGIN PASSWORD '$HELP_DB_PASSWORD'" -c "CREATE DATABASE help OWNER help"
SITES=help ./deploy.sh
```

Daarna het A-record `help.imprint-engine.nl` naar de VPS, het Caddy-blok uit
de snippet, het logbestand (`sudo install -m 0644 -o caddy -g caddy /dev/null
/var/log/caddy/help.log`, anders weigert Caddy de reload) en `sudo systemctl
reload caddy`. Een nieuwe env-var bij postgres (`HELP_DB_PASSWORD`) laat
compose die container opnieuw aanmaken: een paar seconden zonder database.

## Valkuilen

- **`.env`-wachtwoorden in hex**: ze komen in een `postgres://`-URL.
- **Shell-scripts zijn LF** (`.gitattributes`); een CRLF-shebang start niet.
- **Build leest de database via loopback**, niet via de servicenaam
  `postgres`: tijdens een build bestaat het compose-netwerk niet.
- **Docker zet `HOSTNAME` op de container-id** en de standalone-server bindt
  daarop; de image zet daarom `HOSTNAME=0.0.0.0`.
- **Een nieuwe site herstart Postgres één keer**: de service `postgres` in
  `compose.yml` krijgt er een `<SITE>_DB_PASSWORD` bij, dus de eerstvolgende
  `deploy.sh` maakt de container opnieuw aan (gezien 12-11, bij `taal`). De
  data staat op het volume en de sites verbinden vanzelf opnieuw, maar ze zijn
  een paar seconden zonder database.
- **`caddy validate` nooit met sudo op een config met een nieuw logbestand**:
  het maakt dat bestand aan als root, en daarna mislukt de reload ("opening
  log writer"). De oude config blijft dan draaien. Herstel:
  `sudo chown caddy:caddy /var/log/caddy/<site>.log` en opnieuw herladen.
- **Geheugen**: `next build` is het zwaarste wat deze machine doet (op Plesk
  gaf een dubbele build een OOM). Is de VPS krap, zet dan swap aan vóór de
  eerste build; het geheugengebruik op de VPS zelf is nog niet gemeten.
