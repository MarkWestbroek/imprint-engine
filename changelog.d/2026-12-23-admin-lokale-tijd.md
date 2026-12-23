### Changed
- **Tijden in de admin in je eigen tijdzone:** lijsten, geschiedenis,
  vertaalmeldingen, bestellingen en statistieken toonden UTC of vaste
  Nederlandse tijd. Ze staan nu in de tijd van de browser van de redacteur.

### Fixed
- **Geplande publicatie een uur of meer te laat:** *valid from* en *valid to*
  werden gelezen in de tijd van de server (UTC). Ze gelden nu in de tijdzone
  van wie ze invult.
