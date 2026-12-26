#!/usr/bin/env bash
# deploy.sh — Imprint op de VPS bijwerken. Draait vanuit de git-checkout op de
# VPS (/srv/imprint/deploy/vps); git levert de bron, de containers draaien hem.
#
#   ./deploy.sh                      alle sites, huidige branch (git pull)
#   ./deploy.sh v0.11.0              alle sites, op die tag
#   SITES=imprint ./deploy.sh        alleen de genoemde site(s)
#   ./deploy.sh migrate imprint      alleen het schema bijwerken, ook de tabellen van plugins
#                                    (eerste keer, vóór de seed)
#   ./deploy.sh seed imprint --only=site,page,user
#                                    eenmalig: content/ + eerste admin → database
#                                    (de Imprint-site heeft geen catalogus/planning:
#                                    altijd met --only, zie sites/imprint/README.md)
#   ./deploy.sh user imprint <args>  npm run user (gebruikersbeheer) voor die site
#   ./deploy.sh relabel-lang imprint --to=nl [--dry-run]
#                                    eenmalig: pagina's met het etiket "en" krijgen de
#                                    basistaal van de site (docs/design/meertaligheid.md §7 B);
#                                    daarna bouwen (SITES=imprint ./deploy.sh)
#   ./deploy.sh import-pleio commonground [--base-url=https://…]
#                                    publieke pagina's, menu en footer uit Pleio (GraphQL)
#                                    → database; daarna bouwen (SITES=commonground ./deploy.sh)
#   ./deploy.sh import-pleio-files commonground [--dry-run] [--limit=N]
#                                    de bestanden en beelden waar de inhoud naar linkt → bibliotheek,
#                                    links → asset:; daarna bouwen (SITES=commonground ./deploy.sh)
#   ./deploy.sh import-lessen taal [--dry-run]
#                                    de lesbestanden (sites/taal/lessen) → database,
#                                    via de store; daarna bouwen (SITES=taal ./deploy.sh)
#   ./deploy.sh reset demo           de demo leeg en opnieuw gevuld (met de hand, als hij vol is;
#                                    docs/design/editor-demo.md): schema weg, migreren,
#                                    seed-demo, herstarten. Alleen voor de demo.
#   ./deploy.sh digest commonground  de dagelijkse mededelingen-mail versturen (cron;
#                                    POST /api/digest met <SITE>_INGEST_TOKEN; --dry telt alleen)
#   ./deploy.sh prikker agendaas     de klok van de prikker (cron): verlopen agendazen en
#                                    afspraakpagina's verwijderen (POST /api/prikker met
#                                    <SITE>_INGEST_TOKEN)
#   ./deploy.sh s3-setup musicbrain  bucket + gebruiker in de eigen MinIO (eenmalig;
#                                    <SITE>_S3_SECRET_KEY en MINIO_ROOT_PASSWORD eerst in .env)
#   ./deploy.sh s3-move musicbrain [--apply]
#                                    bestanden van het volume naar de bucket
#                                    (droog tenzij --apply; herhaalbaar)
#
# Volgorde per deploy: postgres up → tools-image → per site: migreren, bouwen
# (SSG leest de database), herstarten. Sites na elkaar, nooit tegelijk: twee
# gelijktijdige `next build`-runs lopen uit het geheugen.
set -euo pipefail
cd "$(dirname "$0")"

[ -f .env ] || { echo "deploy/vps/.env ontbreekt — kopieer .env.example" >&2; exit 1; }
sites_arg="${SITES:-}"            # SITES=… op de opdrachtregel wint van .env
set -a; . ./.env; set +a
SITES="${sites_arg:-${SITES:-musicbrain imprint}}"

dc() { docker compose "$@"; }

# Database-URL van een site: `postgres` is de servicenaam (runtime, tools),
# 127.0.0.1 de loopback-poort (build met network: host).
db_password() { local v="$(echo "$1" | tr '[:lower:]' '[:upper:]')_DB_PASSWORD"; echo "${!v:?$v ontbreekt in .env}"; }
db_url()      { echo "postgres://$1:$(db_password "$1")@${2:-postgres:5432}/$1"; }

tools() { # tools <site> <commando…>
  local site="$1"; shift
  dc run --rm -e DATABASE_URL="$(db_url "$site")" \
    -e SEED_ADMIN_USER="${SEED_ADMIN_USER:-}" -e SEED_ADMIN_PASSWORD="${SEED_ADMIN_PASSWORD:-}" \
    tools "$@"
}

case "${1:-}" in
  migrate)
    site="${2:?gebruik: deploy.sh migrate <site>}"
    dc up -d --wait postgres
    tools "$site" npm run db:migrate:pg
    tools "$site" npm run db:migrate:plugins -- --site="$site"
    exit 0 ;;
  seed)
    site="${2:?gebruik: deploy.sh seed <site> [--only=…]}"; shift 2
    tools "$site" npm run db:seed -- --site="$site" "$@"
    echo "Geseed. Bouw nu (SITES=$site ./deploy.sh): de seed leegt de Next-cache niet."
    exit 0 ;;
  relabel-lang)
    site="${2:?gebruik: deploy.sh relabel-lang <site> --to=nl [--dry-run]}"; shift 2
    tools "$site" npm run db:relabel-lang -- "$@"
    exit 0 ;;
  user)
    site="${2:?gebruik: deploy.sh user <site> <args>}"; shift 2
    tools "$site" npm run user -- "$@"
    exit 0 ;;
  import-pleio)
    site="${2:?gebruik: deploy.sh import-pleio <site> [--base-url=…]}"; shift 2
    tools "$site" npm run import:pleio --workspace="$site" -- "$@"
    echo "Geïmporteerd. Bouw nu (SITES=$site ./deploy.sh)."
    exit 0 ;;
  import-pleio-files)
    site="${2:?gebruik: deploy.sh import-pleio-files <site> [--dry-run] [--limit=N]}"; shift 2
    # Als de gebruiker van de site (node) en op het volume van de site: wat hier landt moet zij kunnen lezen én aanvullen.
    dc run --rm --user node -e DATABASE_URL="$(db_url "$site")" \
      -v "imprint_${site}_assets:/data/assets" -e ASSET_ROOT=/data/assets \
      tools npm run import:pleio-files --workspace="$site" -- "$@"
    echo "Klaar. Bouw nu (SITES=$site ./deploy.sh)."
    exit 0 ;;
  import-lessen)
    site="${2:?gebruik: deploy.sh import-lessen <site> [--dry-run]}"; shift 2
    tools "$site" npm run import:lessen --workspace="$site" -- "$@"
    echo "Geïmporteerd. Bouw nu (SITES=$site ./deploy.sh)."
    exit 0 ;;
  reset)
    site="${2:?gebruik: deploy.sh reset demo}"
    [ "$site" = demo ] || { echo "reset wist een database: alleen voor de demo" >&2; exit 2; }
    dc up -d --wait postgres
    # Leeg: de tabellen (public) en de boekhouding van de migraties (drizzle) weg,
    # public terug met de demo als eigenaar. Daarna gewoon migreren en vullen.
    dc exec -T postgres psql -U postgres -d demo -v ON_ERROR_STOP=1       -c "DROP SCHEMA IF EXISTS drizzle CASCADE" -c "DROP SCHEMA public CASCADE" -c "CREATE SCHEMA public AUTHORIZATION demo"
    tools demo npm run db:migrate:pg
    tools demo npm run db:migrate:plugins -- --site=demo
    dc run --rm -e DATABASE_URL="$(db_url demo)" -e DEMO_ADMIN_PASSWORD="${DEMO_ADMIN_PASSWORD:-}"       -e SITE_BASE_URL=https://demo.imprint-engine.nl tools npm run seed:demo --workspace=demo
    # Weg met de drafts in het geheugen van de studio.
    dc restart demo
    exit 0 ;;
  digest)
    site="${2:?gebruik: deploy.sh digest <site> [--dry]}"
    SITE="$(echo "$site" | tr '[:lower:]' '[:upper:]')"
    token_var="${SITE}_INGEST_TOKEN"
    token="${!token_var:?$token_var ontbreekt in .env (bv. openssl rand -base64 24)}"
    query=""; [ "${3:-}" = "--dry" ] && query="?dry=1"
    # De poort van de draaiende container (compose kent hem; .env hoeft hem niet te noemen).
    addr="$(dc port "$site" 3000)"; [ -n "$addr" ] || { echo "$site draait niet" >&2; exit 1; }
    # De site zelf verstuurt (zij heeft de SMTP-instellingen); dit is alleen de wekker.
    curl -fsS --max-time 120 -X POST -H "Authorization: Bearer $token" "http://$addr/api/digest$query"
    echo
    exit 0 ;;
  prikker)
    site="${2:?gebruik: deploy.sh prikker <site>}"
    SITE="$(echo "$site" | tr '[:lower:]' '[:upper:]')"
    token_var="${SITE}_INGEST_TOKEN"
    token="${!token_var:?$token_var ontbreekt in .env (bv. openssl rand -base64 24)}"
    addr="$(dc port "$site" 3000)"; [ -n "$addr" ] || { echo "$site draait niet" >&2; exit 1; }
    # De site ruimt zelf op (zij heeft de database en de mail); dit is alleen de wekker.
    curl -fsS --max-time 120 -X POST -H "Authorization: Bearer $token" "http://$addr/api/prikker"
    echo
    exit 0 ;;
  s3-setup)
    site="${2:?gebruik: deploy.sh s3-setup <site>}"
    SITE="$(echo "$site" | tr '[:lower:]' '[:upper:]')"
    bucket_var="${SITE}_S3_BUCKET"; key_var="${SITE}_S3_ACCESS_KEY"; secret_var="${SITE}_S3_SECRET_KEY"
    bucket="${!bucket_var:-imprint-$site}"; key="${!key_var:-imprint-$site}"
    secret="${!secret_var:?$secret_var ontbreekt in .env (bv. openssl rand -base64 24)}"
    : "${MINIO_ROOT_PASSWORD:?MINIO_ROOT_PASSWORD ontbreekt in .env}"
    dc up -d --wait minio
    policy='{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":["s3:GetBucketLocation","s3:ListBucket"],"Resource":["arn:aws:s3:::'"$bucket"'"]},{"Effect":"Allow","Action":["s3:GetObject","s3:PutObject","s3:DeleteObject"],"Resource":["arn:aws:s3:::'"$bucket"'/*"]}]}'
    # Het geheim gaat via de omgeving de container in, niet via de opdrachtregel.
    dc exec -T -e BUCKET="$bucket" -e KEY="$key" -e SECRET="$secret" -e POLICY="$policy" minio sh -c '
      set -e
      mc alias set loc http://127.0.0.1:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null
      mc mb --ignore-existing "loc/$BUCKET" >/dev/null
      printf "%s" "$POLICY" > /tmp/policy.json
      mc admin policy create loc "$BUCKET-rw" /tmp/policy.json >/dev/null
      rm -f /tmp/policy.json
      mc admin user add loc "$KEY" "$SECRET" >/dev/null
      mc admin policy attach loc "$BUCKET-rw" --user "$KEY" >/dev/null 2>&1 || true
      echo "bucket $BUCKET: gebruiker $KEY, policy $BUCKET-rw"'
    exit 0 ;;
  s3-move)
    site="${2:?gebruik: deploy.sh s3-move <site> [--apply]}"; shift 2
    SITE="$(echo "$site" | tr '[:lower:]' '[:upper:]')"
    bucket_var="${SITE}_S3_BUCKET"; key_var="${SITE}_S3_ACCESS_KEY"; secret_var="${SITE}_S3_SECRET_KEY"
    dc up -d --wait minio
    dc run --rm -v "imprint_${site}_assets:/data/assets:ro" \
      -e ASSET_ROOT=/data/assets -e ASSET_S3_ENDPOINT=http://minio:9000 \
      -e ASSET_S3_BUCKET="${!bucket_var:-imprint-$site}" -e ASSET_S3_ACCESS_KEY="${!key_var:-imprint-$site}" \
      -e ASSET_S3_SECRET_KEY="${!secret_var:?$secret_var ontbreekt in .env}" \
      tools npm run assets:to-s3 -- "$@"
    exit 0 ;;
esac

ref="${1:-}"
git fetch --tags --prune
if [ -n "$ref" ]; then git checkout --detach "$ref"; else git pull --ff-only; fi
echo "── bron: $(git describe --tags --always)"

dc up -d --wait postgres
# De eigen MinIO alleen als een site er zijn bestanden in heeft.
if [ -n "${MUSICBRAIN_S3_ENDPOINT:-}${IMPRINT_S3_ENDPOINT:-}${TAAL_S3_ENDPOINT:-}" ]; then dc up -d --wait minio; fi
dc build tools

# Wat een build meldt maar niet laat mislukken ("[imprint] WARNING", bv. een
# pagina zonder haar partituur) verdwijnt in honderden regels: onderaan herhaald.
build_log="$(mktemp)"; warnings="$(mktemp)"
trap 'rm -f "$build_log" "$warnings"' EXIT

for site in $SITES; do
  echo "── $site: migreren"
  tools "$site" npm run db:migrate:pg
  tools "$site" npm run db:migrate:plugins -- --site="$site"   # eigen tabellen van plugins (design/plugin-opslag.md)
  echo "── $site: bouwen"
  BUILD_ID="$(date +%s)" BUILD_DATABASE_URL="$(db_url "$site" "127.0.0.1:${PG_PORT:-5434}")" dc build "$site" 2>&1 | tee "$build_log"
  { grep -o '\[imprint\] WARNING.*' "$build_log" || true; } | sort -u | sed "s/^/$site: /" >> "$warnings"
  echo "── $site: herstarten"
  dc up -d --wait "$site"
done

# Opruimen, zodat de schijf niet volloopt (30-11-2026: 90% vol, ~7 GB bouwcache):
# losgeraakte images weg, en de bouwcache terug tot BUILD_CACHE_MAX (standaard
# 3 GB). Het recentste deel blijft, zodat de volgende build snel is. Mislukt
# opruimen, dan is de deploy toch geslaagd.
docker image prune -f >/dev/null || true
docker builder prune -f --max-used-space "${BUILD_CACHE_MAX:-3gb}" >/dev/null || true
dc ps
echo "── schijf: $(df -h / | awk 'NR==2 {print $3 " van " $2 " in gebruik (" $5 "), " $4 " vrij"}')"
if [ -s "$warnings" ]; then
  echo "── LET OP: de build slaagde, met waarschuwingen (oorzaak weg? opnieuw uitrollen)"
  cat "$warnings"
fi
