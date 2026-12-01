# Overdracht — prikker en agenda delen (`plugin-prikker`)

Geschreven 29-11-2026 als startpunt voor een nieuwe chat in deze repo. Het gesprek begon per
ongeluk in de Omnium-repo (`D:\Git\Bitemporal_2026`, Claude-sessie *DATUMPRIK*,
`402bdf0b-6a0d-4726-ad77-65a80de192f4`). Dit document is de kaart; het plan zelf staat in
[prikker-en-agenda-delen.md](prikker-en-agenda-delen.md) en is leidend.

## 1. Waar gaat het over

Een advertentieloos alternatief voor datumprikker.nl, plus een "deluxe" variant waarin mensen
hun agenda (Outlook, Google, Notes, …) met zichtbaarheidsinstellingen delen, zodat je over
organisaties heen ziet wanneer iemand kan. Lees het plan: §1–3 voor waarom en waar, §4 de
prikker, §5 agenda delen, §6 privacy, §7 fasering, §8 keuzes, §10 domein en hosting.

## 2. Wat vaststaat (besluiten Mark, 29-11)

- **Imprint-plugin** `plugin-prikker`; de zelfstandige site wordt een eigen imprint
  (`sites/prikker` of vergelijkbaar) met alleen deze plugin aan.
- **Aanmaken** van een prikking: met bevestigd mailadres, of met een account; ook met een
  account wordt het mailadres de eerste keer bevestigd. **Deelnemen zonder account**, via een
  persoonlijke link.
- **Doelgroep: beide, overheid eerst.** Privacy (DPIA-sjabloon, verwerkersovereenkomst,
  dataminimalisatie) hoort bij fase 1–2; agenda delen direct na de basis.
- **Tijdelijk adres** `afspraak.imprint-engine.nl`. **Naam en domein: Agendaas, `agendaas.nl`**
  (gekozen 29-11; "daas" = door de bomen het bos niet meer zien). Op 29-11 vrij bij SIDN.
- Prikkingen en antwoorden **niet in de `ContentStore`** (bitemporal-light bewaart elke
  versie; persoonsgegevens met bewaartermijn moeten hard weg kunnen). Eigen tabellen van de
  plugin, net zoals aanmeldingen van `plugin-events` in de user store staan.
- Bezet-blokken van gedeelde agenda's: momentopname, **geen historie**.

## 3. Wat nog open is

- **Agenda delen per prikking of per groep** (plan §8 punt 4). Advies: eerst per prikking
  ("vul in vanuit mijn agenda": alleen de voorgestelde momenten worden gecontroleerd, alleen
  de antwoorden gaan naar de organisator, niets bewaard), daarna de groepsweergave met
  warmtekaart. Mark had de vraag eerst niet helder; de uitleg staat nu in het plan.
- Domein registreren (agendaas.nl) en DNS voor `afspraak.imprint-engine.nl` (A-record naar
  de VPS, Caddy-blok, certificaat).
- VPS opruimen vóór een nieuwe site (zie §5).

## 4. Aanknopingspunten in de code

- `packages/plugin-events` — dichtstbijzijnde voorbeeld: contenttype + widget + publieke
  route + member-actions, aanmelden (komt / misschien / komt niet) in de user store
  (`Attendance` in `content-core/src/user-store`), privacytekst bij de knoppen. Een gekozen
  prikmoment moet hier een `event` kunnen worden.
- `packages/plugin-groups` — groepen, lidmaatschap, `notifyGroup` (mail).
- `docs/design/fase-5-plugins.md` — het plugincontract (`definePlugin`, contenttypedefinities,
  menu, actions, `publicRoute`).
- `docs/design/engine-instance-plugin-architectuur.md` — instantie = config + gekozen plugins.
- `docs/design/nl-design-system.md` — toegankelijkheid van het rooster.

## 5. VPS (gemeten 29-11)

`vps1` (zelfde IP als `imprint-engine.nl`), 2 kernen, 7,7 GiB geheugen (2,6 GiB beschikbaar),
**geen swap**, schijf 40 GB met **5,8 GB vrij (85%)**. Docker heeft ~7,6 GB bouwcache en
~4,3 GB ongebruikte images die weg kunnen (`docker builder prune`, `docker image prune`) —
nog niet gedaan, vraagt Marks akkoord. Een Imprint-site kost 250–470 MiB geheugen. Advies:
eerst opruimen en een swapbestand van 2 GB. Imprint staat op de VPS in `/srv/imprint`.

## 6. Stand van de repo (bijgewerkt 30-11)

- Branch `feat/plugin-prikker` in de worktree `.claude/worktrees/prikker`, nog niet gecommit.
- Gebouwd: plugin-opslag in de engine ([plugin-opslag.md](plugin-opslag.md)) en fase 1-kern van
  `packages/plugin-prikker`, met tests op geheugen en Postgres en een browserproef
  (tijdelijk aangezet op commonground, teruggedraaid).
- Besloten (29-11): opslag generiek met migreren bij deploy; agenda delen eerst per prikking;
  naam en domein Agendaas (`agendaas.nl`).
- Volgende stappen: zie het blok "Prikker en agenda delen" in `docs/backlog.md`.
