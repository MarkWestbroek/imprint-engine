### Added

- **Controle van HTML-pagina's in Media.** Bij het uploaden leest Imprint de
  pagina na en zet in het detailpaneel wat opvalt (wachtwoordvelden, code die
  de bezoeker wegstuurt of zich verbergt), wat de afscherming tegenhoudt
  (bestanden en gegevens van buiten, formulieren, opslag) en wat beter kan
  (links zonder `target="_blank"`, titel, taal, beschrijvingen). Het rapport
  waarschuwt en houdt niets tegen.
- **Claude laten nalezen.** Een beheerder kan per HTML-pagina een beoordeling
  in gewone taal vragen, met de geschatte kosten erbij. De knop staat er alleen
  als de site een Claude-sleutel heeft (`TRANSLATE_ANTHROPIC_API_KEY`; op de VPS
  voor PI `PI_ANTHROPIC_API_KEY`).
