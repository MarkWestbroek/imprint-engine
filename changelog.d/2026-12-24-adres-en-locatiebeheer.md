### Added

- **Adres en land als standaardonderdeel.** `@imprint/content-core/address`:
  één adresvorm voor elk land (twee regels, postcode, plaats, land als
  ISO 3166-1-code), de landenlijst met namen in elke taal uit de runtime, en
  het omzetten van een zoekresultaat van OpenStreetMap. De formuliervelden
  staan in `@imprint/widgets-standard/address`.
- **Locatie-aanmeldingen beheren.** Een aanmelding openen, verbeteren en er
  een status, een prioriteit en notities bij houden; het overzicht sorteren en
  beperken tot één status. Het formulier vraagt het adres in losse velden met
  een landenlijst en heeft een optioneel telefoonnummer.

### Changed

- **plugin-locaties: migratie.** Negen kolommen erbij in `locaties_offers`
  (`npm run db:migrate:plugins`, gaat mee met `deploy.sh`).
