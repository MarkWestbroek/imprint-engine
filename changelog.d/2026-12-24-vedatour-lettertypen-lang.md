### Fixed

- **vedatour: `<html lang>` volgt de taal van de pagina.** Elke taalversie
  had `lang="en"` op het document; nu is het de taal van het adres. De site
  heeft daarvoor twee root-layouts (publiek en admin) en een eigen
  404-pagina.
- **vedatour: lettertypen lokaal.** Commissioner en Cormorant Garamond staan
  als eigen bestanden in de site (OFL), per schrift. De build hangt niet meer
  af van een download bij Google, die twee keer een uitrol liet mislukken.
