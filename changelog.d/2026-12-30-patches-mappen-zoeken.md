- **Patches in mappen, met zoeken en filteren op tag**: een patch heeft een
  veld `folder` (één map per patch; via de API in `POST`, `PATCH` en
  `GET /api/patches?folder=`). `/patches`, het lab, de vragen en
  *Beoordelen* tonen de patches per map, met een zoekveld en tagknoppen per
  as (`klank/…`, `sfeer/…`); "of" binnen een as, "en" tussen assen. De
  redactie kan de map wijzigen zonder dat de patch terug naar `voorstel`
  gaat. De volgorde van de mappen staat in de siteconfiguratie
  (`patchesPlugin({ folders })`).
