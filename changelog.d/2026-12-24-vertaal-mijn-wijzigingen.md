### Added

- **Studio: alleen je wijzigingen vertalen.** Na een wijziging in de basistaal
  maakt één knop voor elke achterlopende taal een voorstel waarin alleen de
  gewijzigde teksten opnieuw vertaald zijn; de rest van de vertaling blijft
  staan. Een reviewscherm (`/admin/page/changes/<pagina>`) zet bron en
  vertaling naast elkaar, oud en nieuw, met de wijziging gemarkeerd; per taal
  accepteren, bewerken in de studio of weggooien, of alles in één keer
  accepteren. Voorstellen staan in de database en overleven een herstart.
  Aangezet op vedatour.

### Changed

- **Kern: migratie.** Nieuwe tabel `translation_proposals` (MariaDB en
  Postgres); gaat mee met `npm run db:migrate` en `deploy.sh`.
