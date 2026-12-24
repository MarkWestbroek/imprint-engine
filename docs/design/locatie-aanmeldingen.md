# Locatie-aanmeldingen (plugin-locaties)

*24-12-2026. Gebouwd voor de tour-site (sites/vedatour).*

Een bezoeker biedt een plek aan voor een bijeenkomst; de organisatoren zien de
aanmeldingen op een kaart en in een lijst.

## Keuzes

- **Eigen tabel, geen contenttype.** Een aanmelding bevat een naam en een
  e-mailadres van een bezoeker. In de ContentStore blijft elke versie in de
  historie staan; dat past niet bij gegevens die weg moeten kunnen. Daarom
  plugin-opslag ([plugin-opslag.md](plugin-opslag.md)): `locaties_offers`,
  alleen Postgres, zonder historie.
- **Bewaartermijn.** Een aanmelding verdwijnt vanzelf 365 dagen na
  binnenkomst (`RETENTION_DAYS`), opgeruimd bij de volgende aanmelding of bij
  het openen van het overzicht. Een redacteur kan eerder verwijderen; dat is
  definitief.
- **Geen account, wel drempels tegen machines.** Een veld dat geen mens ziet,
  een minimale invultijd (4 s) en hooguit vijf aanmeldingen per uur per
  IP-adres. Een machine krijgt "dank je wel" en er wordt niets bewaard. Geen
  captcha.
- **Waar.** Een adres, een punt op de kaart, of allebei. Het punt komt van een
  klik op de kaart of van zoeken: de browser vraagt het getypte adres op bij
  Nominatim (OpenStreetMap), alleen na een druk op de knop. De gedeelde kaart
  (`widgets-standard/map`) kreeg daarvoor `onPick`.
- **Op de pagina.** De site zet `VenueOfferForm` in een eigen widget
  (`venue-offer`) en geeft de plugin-dispatcher mee via `WidgetContext.call`.
  In de studio is die er niet; daar staat alleen wat de widget is.

## Onderdelen

```mermaid
flowchart LR
  B[Bezoeker] -->|formulier| F[VenueOfferForm]
  F -->|zoek adres| N[(Nominatim)]
  F -->|call locaties.send| A[actions.ts]
  A --> S[service.ts: regels]
  A --> D[(locaties_offers)]
  R[Redacteur] --> O[/admin/locaties: kaart + lijst/]
  O -->|overview, remove| A
```

## Nog niet

- Een mail aan de organisatoren bij een nieuwe aanmelding (de site heeft nog
  geen mailaccount).
- Een bevestiging aan de aanmelder.
- Export (CSV) en een status per aanmelding (gezien, gebeld, afgewezen).
