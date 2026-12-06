# Ontwerp — demosite `demo.imprint-engine.nl` (W9)

Status: **ontwerp, herzien 6 december 2026**; nog niet gebouwd. Het eerste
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

Een aparte site heeft een eigen database die elke nacht wordt teruggezet.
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
  R[Cron 04:30] -->|leeg + seed| DB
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

Dit is de enige nieuwe code met een risico: een route die zonder wachtwoord
inlogt. Hij bestaat alleen in `sites/demo` en alleen als de omgeving
`DEMO_LOGIN=1` zet; in geen enkele andere site komt hij voor. Een test
bewaakt dat.

### 3. Elke nacht terug naar de seed

Een cronregel op de VPS om 04:30 (na de backup van 03:15):

```bash
30 4 * * *  /srv/imprint/deploy/vps/deploy.sh reset demo >> /srv/imprint-backups/demo-reset.log 2>&1
```

`deploy.sh reset demo` maakt de database leeg, migreert, seedt (inhoud plus
de twee demo-leden) en herstart de container. Om dat zonder nieuwe build te
kunnen, rendert de demosite **dynamisch** (`dynamic = "force-dynamic"` in de
layout) in plaats van prerendered: de reset is dan alleen database en
herstart, een kwestie van seconden. Snelheid maakt op een demo met weinig
bezoek niet uit. De demodatabase gaat niet mee in `backup.sh`.

Alles wat bezoekers bouwden is de volgende ochtend weg. Dat is de feature, en
een balk bovenaan elke pagina zegt het: "Dit is een speeltuin. Alles wordt
elke nacht gewist."

### 4. Vangrails

- `noindex` op alles, en geen sitemap.
- Uploads uit (de beeldbibliotheek kiest alleen uit de geseede beelden);
  geen `INGEST_TOKEN`, dus geen machine-writes.
- Een limiet per sessie op opslaan, kanttekeningen en wegwerpaccounts per
  IP-adres per uur, tegen scripts.
- De wegwerpredacteur mag alleen pagina's bewerken, geen gebruikers, menu,
  thema of relaties.
- Links in teksten van bezoekers krijgen `rel="nofollow ugc"`; met de reset
  per nacht en `noindex` is spam weinig waard.
- Eigen container met een geheugenlimiet, zodat een drukke demo de echte
  sites niet raakt.

### 5. Aansluiten op imprint-engine.nl

- De plugincatalogus (`/plugins`) linkt bij Groepen, Agenda en Annotaties
  diep naar de demo ("Probeer het"), naast de sites die ze gebruiken.
- Op de Widgets-pagina en op Mogelijkheden een knop "Probeer de studio".
- De demo staat niet in de galerij "Gemaakt met Imprint": het is geen site
  van iemand.
- Prikker heeft geen demo nodig: op agendaas.nl kun je hem zonder account al
  proberen.

## Wat er te bouwen is

| Onderdeel | Grootte |
|---|---|
| `sites/demo`: opzet uit commonground, eigen chrome en thema | M |
| Seed: buurttuin-inhoud, groepen, evenementen met relatieve datums, demo-leden | M |
| `/probeer` met wegwerpredacteur en demo-leden (achter `DEMO_LOGIN`) + test | S |
| Rechten van de wegwerpredacteur beperken tot pagina's | S |
| Limieten per sessie en per IP | S |
| `deploy.sh reset demo`, cronregel, uitsluiten van de backup | S |
| VPS: database en rol, compose-service, Caddy, DNS, Dockerfile-regel | S |
| Links vanaf `/plugins`, `/widgets` en Mogelijkheden | S |

Samen een dag of twee. Er is geen nieuwe code in de engine nodig, behalve
misschien een rol "alleen pagina's" als de bestaande rollen te ruim zijn.

## Open vragen voor Mark

1. De verzonnen inhoud: is een buurttuin goed, of liever iets dat dichter
   bij de doelgroep staat (een kleine organisatie, een netwerk van
   gemeenten)?
2. Mag een bezoeker de speelpagina ook publiceren (zichtbaar voor andere
   bezoekers tot de reset), of blijft het bij een draft en een voorbeeld?
   Publiceren laat meer zien, maar ook wat anderen ervan maken.
3. Komt de demo in het menu van imprint-engine.nl, of alleen via de knoppen
   op de pagina's?
