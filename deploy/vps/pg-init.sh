#!/bin/sh
# Draait eenmalig, bij de eerste start van een lege Postgres-datamap: per
# imprint een eigen rol + database, zodat de ene site de andere niet kan lezen.
#
# Later een site erbij (het volume bestaat dan al, dit script draait niet meer):
#   docker compose exec postgres psql -U postgres \
#     -c "CREATE ROLE nieuwesite LOGIN PASSWORD '…'" \
#     -c "CREATE DATABASE nieuwesite OWNER nieuwesite"
set -eu

create() {
  psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -v name="$1" -v pw="$2" <<'SQL'
CREATE ROLE :"name" LOGIN PASSWORD :'pw';
CREATE DATABASE :"name" OWNER :"name";
SQL
  echo "database $1 aangemaakt"
}

create musicbrain "$MUSICBRAIN_DB_PASSWORD"
create imprint "$IMPRINT_DB_PASSWORD"
[ -n "${COMMONGROUND_DB_PASSWORD:-}" ] && create commonground "$COMMONGROUND_DB_PASSWORD"
[ -n "${OMNIUM_DB_PASSWORD:-}" ] && create omnium "$OMNIUM_DB_PASSWORD"
[ -n "${TAAL_DB_PASSWORD:-}" ] && create taal "$TAAL_DB_PASSWORD"
[ -n "${MARKWESTBROEK_DB_PASSWORD:-}" ] && create markwestbroek "$MARKWESTBROEK_DB_PASSWORD"
[ -n "${PARATMOS_DB_PASSWORD:-}" ] && create paratmos "$PARATMOS_DB_PASSWORD"
[ -n "${AGENDAAS_DB_PASSWORD:-}" ] && create agendaas "$AGENDAAS_DB_PASSWORD"
[ -n "${PI_DB_PASSWORD:-}" ] && create pi "$PI_DB_PASSWORD"
[ -n "${VEDATOUR_DB_PASSWORD:-}" ] && create vedatour "$VEDATOUR_DB_PASSWORD"
[ -n "${LICHTDRAAD_DB_PASSWORD:-}" ] && create lichtdraad "$LICHTDRAAD_DB_PASSWORD"
[ -n "${DEMO_DB_PASSWORD:-}" ] && create demo "$DEMO_DB_PASSWORD"
[ -n "${HELP_DB_PASSWORD:-}" ] && create help "$HELP_DB_PASSWORD"
