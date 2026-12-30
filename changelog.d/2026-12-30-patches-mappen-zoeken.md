- **Patches in mappen, met zoeken en filteren op tag**: een patch heeft een
  veld `folder` (één map per patch; via de API in `POST`, `PATCH` en
  `GET /api/patches?folder=`). `/patches`, het lab, de vragen en
  *Beoordelen* tonen de patches per map, met een zoekveld en tagknoppen per
  as (`klank/…`, `sfeer/…`); "of" binnen een as, "en" tussen assen. De
  redactie kan de map wijzigen zonder dat de patch terug naar `voorstel`
  gaat. De volgorde van de mappen staat in de siteconfiguratie
  (`patchesPlugin({ folders })`).
  Een tagknop die met de huidige keuze niets meer oplevert, is grijs.
- **Een dubbele patch verwijst door**: bij *Afwijzen* kun je onder "Dubbel
  van" de slug invullen van de patch die blijft. Het adres van de afgewezen
  patch stuurt dan door (`/patches/<slug>`), en `GET /api/patches?slug=`
  geeft de vervanger terug met `replaces`, zodat links naar de oude slug
  blijven werken, ook in de editor.
