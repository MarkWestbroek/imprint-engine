# Ontwerp — demosite `demo.imprint-engine.nl` (W9)

Status: **gebouwd 7 december 2026** (`sites/demo`); live zodra DNS en VPS
staan (docs/deploy-vps.md, "De demo"). Ontwerp herzien 6 december. Het eerste
denkstuk (juli 2026) ging alleen over de studio en dacht nog in MariaDB,
Plesk en een MusicBrain-subdomein. Mark heeft gekozen: **een aparte site**
op `demo.imprint-engine.nl`, geen demo-hoek op de productsite.

Vraag: hoe laat je bezoekers Imprint zelf proberen, zonder account en zonder
risico voor echte content? Het gaat om twee dingen:

1. **De studio**: een pagina bouwen met rijen, vakken en widgets, en opslaan.
2. **De samen-plugins**: groepen, agenda (aanmelden) en annotaties (reageren
   in de kantlijn). Die hebben leden en een login nodig, en die horen niet op
   de productsite.

## Waarom een aparte site

De afgevallen opties uit juli gelden nog steeds:

- **Demo-modus op de productsite** (afgevallen): één vergeten guard en een
  bezoeker schrijft echt; drafts van duizend bezoekers in het geheugen van de
  productsite; leden op een site die geen leden heeft.
- **Alles in de browser met een nep-store** (afgevallen): de viewers zijn
  async server components, die draaien niet in de browser.
- **Video of rondleiding**: geen echte demo; hooguit als aanvulling.

Een aparte site heeft een eigen database die af en toe wordt teruggezet.
De echte studio, echte saves, echte leden, nul risico. En het bewijst de
kernbelofte: *één motor, veel imprints*. De demo is gewoon nog een
imprint.

## Hoe het eruitziet

```mermaid
flowchart LR
  B[Bezoeker] -->|/probeer| T{Kies een rol}
  T -->|Redacteur| S[Studio: speelpagina]
  T -->|Lid Sanne / Lid Joris| C[Groepen, agenda, kantlijn]
  S --> DB[(Postgres demo)]
  C --> DB
  R[Reset, met de hand] -->|leeg + seed| DB
  P[imprint-engine.nl/plugins] -.diepe links.-> C
```

### 1. `sites/demo`

Een nieuwe site, een kopie van de opzet van `sites/commonground` (de enige
site met leden, groepen, agenda en annotaties), maar met eigen, verzonnen
inhoud en een eigen huisstijl. Plugins: `groups`, `events`, `annotations`,
`blog`, `wiki`, `glossary`; de widgetcatalogus is de volledige
standaardset, zodat de studio laat zien wat er is.

**De inhoud**: een verzonnen buurtvereniging, bijvoorbeeld "Buurttuin De
Wilg" (vegetarisch: groente, bijen, compost, geen vlees of vis). Een paar
pagina's, twee groepen (Moestuinploeg, Bijenwerkgroep), drie of vier
evenementen in de komende weken (de seed rekent de datums uit vanaf
vandaag, zodat de agenda nooit leeg of verlopen is), een paar berichten met
al een paar kanttekeningen erin, en één **speelpagina** voor de studio.

### 2. Inloggen zonder wachtwoord: `/probeer`

Een pagina met drie knoppen:

- **Probeer de studio (redacteur)**: maakt een wegwerpaccount
  `bezoeker-<willekeurig>` met de rol `editor` en stuurt door naar de studio
  van de speelpagina. Een eigen account per bezoeker is nodig: drafts zijn
  per gebruiker (`draftKey(instance, user, slug, lang)`), en met één gedeeld
  account zouden bezoekers elkaars halve werk overschrijven.
- **Doe mee als Sanne** en **Doe mee als Joris**: inloggen als een van twee
  vaste demo-leden. Twee, zodat je in een tweede venster ziet wat de ander
  doet: een kanttekening, een aanmelding, een lidmaatschap dat wacht op
  goedkeuring.

De sessie is de bestaande HMAC-cookie, met een korte looptijd (twee uur).
Registreren, wachtwoord vergeten en mail staan uit (geen `SMTP_*` in de
omgeving).

Dit is de enige nieuwe code met een risico: inloggen zonder wachtwoord. Het
zijn twee server actions in `sites/demo` (`memberLoginAction`,
`visitorLoginAction`), en een test bewaakt dat ze in geen andere site
voorkomen. Er is geen engine-wijziging voor nodig: `users.create` of
`users.setPassword` met een willekeurig wachtwoord, en daarmee
`auth.signIn`.

### 3. Af en toe terug naar de seed

Eerst was dit een cronregel om 04:30. Mark koos op 7 december 2026 voor
met de hand: als de demo te vol raakt, draait hij op de VPS

```bash
cd /srv/imprint/deploy/vps && ./deploy.sh reset demo
```

De datums in de seed reiken daarom zo'n drie maanden vooruit (de agenda
raakt niet na een week leeg). Echte herhalingen (de Tuindag elke zaterdag)
kent plugin-events nog niet: `repeat` is tekst, zie de backlog.

`deploy.sh reset demo` maakt de database leeg, migreert, seedt (inhoud plus
de twee demo-leden) en herstart de container. Om dat zonder nieuwe build te
kunnen, rendert de demosite **dynamisch** (`dynamic = "force-dynamic"` in de
layout) in plaats van prerendered: de reset is dan alleen database en
herstart, een kwestie van seconden. Snelheid maakt op een demo met weinig
bezoek niet uit. De demodatabase gaat niet mee in `backup.sh`.

Alles wat bezoekers bouwden is na een reset weg. Dat is de feature, en
een balk bovenaan elke pagina zegt het: "Dit is een speeltuin: alles wordt
af en toe gewist."

### 4. Vangrails

- `noindex` op alles, en geen sitemap.
- Uploads uit voor de wegwerpredacteur (upload-route, asset-actions én de
  PDP); geen `INGEST_TOKEN`, dus geen machine-writes; tokens en een eigen
  wachtwoord alleen voor de admin `beheer`.
- De wegwerpredacteur bewerkt inhoud (pagina's, berichten, evenementen,
  groepen, begrippen, wiki's), niet de inrichting: menu, thema,
  site-instellingen, relaties, gebruikers en bestanden geven "Niet in de
  demo" (`src/lib/demo-guard.tsx`, in de routes én in de server actions).
- Geen widgets die de server een ingetypt adres laten ophalen (`album`, `api`,
  `v3model`): dat zou SSRF zijn.
- Ten hoogste tien wegwerpaccounts per IP-adres per uur en vijfhonderd per
  nacht.
- Eigen container met een geheugengrens (768 MB), zodat een drukke demo de
  echte sites niet raakt.
- **Nog niet** (backlog): een limiet op opslaan en kanttekeningen per
  sessie, en `rel="nofollow ugc"` op links in teksten van bezoekers. Met
  `noindex` en de reset per nacht is spam weinig waard; eerst kijken of het
  nodig is.

### 5. Aansluiten op imprint-engine.nl

- De plugincatalogus (`/plugins`) linkt bij Blog, Begrippen, Annotaties,
  Groepen en Agenda diep naar de demo ("Probeer het in de demo", veld
  `tryUrl`), naast de sites die ze gebruiken.
- Het menu van imprint-engine.nl heeft "Probeer" (naar `/probeer` op de
  demo). Een knop op de Widgets-pagina en op Mogelijkheden: later.
- De demo staat niet in de galerij "Gemaakt met Imprint": het is geen site
  van iemand.
- Prikker heeft geen demo nodig: op agendaas.nl kun je hem zonder account al
  proberen.

## Wat er te bouwen is

| Onderdeel | Grootte |
|---|---|
| `sites/demo`: opzet uit commonground, eigen chrome en thema | M |
| Seed: buurttuin-inhoud, groepen, evenementen met relatieve datums, demo-leden | M |
| `/probeer` met wegwerpredacteur en demo-leden + test | S |
| Rechten van de wegwerpredacteur beperken tot inhoud | S |
| Limiet op wegwerpaccounts per IP | S |
| `deploy.sh reset demo`, cronregel, uitsluiten van de backup | S |
| VPS: database en rol, compose-service, Caddy, DNS, Dockerfile-regel | S |
| Links vanaf `/plugins`, `/widgets` en Mogelijkheden | S |

Er bleek geen nieuwe code in de engine nodig: de smallere rechten staan in de
site zelf.

## Besluiten van Mark (7 december 2026)

1. De verzonnen inhoud is een **buurttuin** ("De Wilg").
2. Een bezoeker mag de speelpagina **publiceren**; andere bezoekers zien het
   tot de reset.
3. De demo komt **in het menu** van imprint-engine.nl. De wegwerpredacteur
   bewerkt in de demo eerst alleen inhoud, niet gebruikers en de rest van de
   inrichting.
