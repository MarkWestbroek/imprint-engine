- **Nieuwe plugin `plugin-betalingen`**: tickets verkopen op de pagina van een
  evenement, zonder account. Betalen via Mollie met de eigen sleutel van de
  site, daarna een mail met een QR-code per ticket. Vijf talen. Nog geen
  beheerscherm en geen terugbetaling (`docs/design/betalingen.md`).
- **Evenement: veld `tickets`** met soort, prijs en aantal; `maxAttendees` geldt
  voor alle soorten samen. `ticketLink` blijft voor verkoop elders.
- `sites/vedatour` heeft de plugin aan; zonder `MOLLIE_API_KEY` is er niets te koop.
- Contract: `itemAction` op de publieke route; bijlagen bij uitgaande mail; een
  lijst van kleine records (`x-imprint.rows`) krijgt in de admin een formulier per rij.
