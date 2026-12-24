- **Agendaas: opruimen op de klok**: verlopen agendazen en afspraakpagina's
  verdwijnen nu elk uur via cron (`deploy.sh prikker agendaas` →
  `POST /api/prikker`), niet pas als iemand een nieuwe maakt. Vraagt
  `AGENDAAS_INGEST_TOKEN` in de `.env` van de VPS en een crontab-regel
  (docs/deploy-vps.md).
