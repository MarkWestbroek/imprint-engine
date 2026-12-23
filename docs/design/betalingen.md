# Betalen op een site: `plugin-betalingen`

Status: **stap 1 en 2 gebouwd**, 23 december 2026 (bestellen, betalen via
Mollie, tickets met QR-code), plus het overzicht van bestellingen uit stap 3. `sites/vedatour` is de eerste gebruiker. Stap 3
(beheer) en 4 (foto's) staan in de [backlog](../backlog.md).

## Het verloop

```mermaid
sequenceDiagram
  participant B as Bezoeker
  participant S as Site (PaymentService)
  participant M as Mollie
  B->>S: order(soorten en aantallen, naam, e-mail)
  S->>S: prijs uit het evenement, plaatsen vasthouden (65 min)
  S->>M: betaling maken (bedrag, bestelnummer)
  M-->>B: betaalpagina
  B->>M: betaalt
  M->>S: webhook met alleen een id
  S->>M: wat is de status van dit id?
  S->>S: vergelijken, betaald zetten, tickets maken
  S-->>B: mail met QR-codes
  B->>S: bestelpagina (vraagt elke paar seconden)
```

- **Alleen wat de server zelf bij Mollie opvraagt telt.** De terugkeer van de
  bezoeker en de inhoud van de webhook bewijzen niets. Bedrag, munt, site,
  bestelnummer, id en test/live moeten kloppen; anders wordt de melding
  genegeerd en gelogd.
- **De bestelpagina vraagt zelf ook na**, hooguit elke paar seconden. Komt de
  webhook niet aan (lokaal kan hij dat nooit), dan werkt het toch.
- **Een keer leveren:** `settle` zet een bestelling onder een rijslot op
  betaald en maakt daarbij de tickets; `claimMail` laat één aanroep mailen.
  Mislukt de mail, dan gaat de claim eraf, geeft de webhook 500 en meldt
  Mollie het later opnieuw. Ook een bezoek aan de bestelpagina probeert het.
- **Betaald blijft betaald**: een latere melding verandert dat niet.

## Niet te veel verkopen

Verkocht plus vastgehouden telt mee, per soort (`quantity`) en over alle
soorten samen (`maxAttendees`). `reserve` telt en schrijft binnen een
transactie met een advisory lock per evenement, dus twee bestellers krijgen
nooit samen de laatste plaats. Een onbetaalde bestelling houdt haar plaatsen
65 minuten vast: langer dan de betaalmethoden die we aanbieden openstaan.
Overboeking en andere trage methoden vragen we daarom niet aan.

Wordt er toch na die tijd betaald, dan levert de site gewoon: het geld is
binnen. Past het dan niet meer, dan krijgt de bestelling `oversold` en staat er
een regel in het log; de verkoper moet het oplossen.

## Onderdelen

| Bestand | Wat |
|---|---|
| `provider.ts`, `mollie.ts` | `PaymentProvider`: betaling maken en opvragen. Een andere dienst is één bestand erbij |
| `offer.ts`, `event-tickets.ts` | `OfferSource`: wat er te koop is. Nu evenementen; foto's kunnen ernaast |
| `store.ts`, `store.pg.ts` | Vier tabellen `betalingen_*`, alleen Postgres ([plugin-opslag.md](plugin-opslag.md)) |
| `service.ts` | De regels, zonder Next en zonder database te testen |
| `actions.ts`, `webhook.ts` | De ingang voor de browser en voor Mollie; grens per IP-adres, mail |
| `admin-screen.tsx` | `/admin/betalingen`: verkocht per evenement en de laatste 500 bestellingen, echt en test apart; alleen met een redactiesessie |
| `ticket-form.tsx`, `order-view.tsx` | Kopen bij het evenement; `/tickets/order` en `/tickets/ticket` |

`plugin-events` kent geen betalingen. Het evenement heeft alleen het veld
`tickets`; de site hangt het formulier erin via `itemAction` van de publieke
route. De pagina's blijven prerendered: wat er nog is en van wie een bestelling
is, vraagt de browser.

## Aanzetten in een site

1. `betalingenPlugin({ mollieApiKey: process.env.MOLLIE_API_KEY, baseUrl:
   process.env.PAYMENTS_BASE_URL })` en `mail:` in `imprint.config.ts`.
2. `itemAction` met `TicketForm` in de publieke route, en `tickets/order` en
   `tickets/ticket` bij de statische paden.
3. `app/api/payments/webhook/route.ts` met `paymentsWebhook(admin, request)`.
4. `npm run db:migrate:plugins -- --site=<naam>`.

| Sleutel | Mail (SMTP) | Gevolg |
|---|---|---|
| geen | maakt niet uit | niets te koop, niets te zien |
| `test_…` | mag ontbreken | te koop met de melding "testmodus"; testkaarten tellen los van echte |
| `live_…` | nodig | echt te koop; zonder mail niets te koop, met een regel in het log |

**Proefaankoop:** `/tickets/demo` laat met verzonnen kaarten zien hoe kopen
werkt. Er linkt niets naartoe. De bron `demo` bestaat alleen naast een
testsleutel; anders zegt de pagina dat de proef gesloten is. Zo kan een site
het tonen terwijl geen evenement kaartsoorten heeft.

## Gegevens

Van de koper: naam en e-mailadres. Onbetaalde bestellingen verdwijnen na zeven
dagen, bij de eerstvolgende bestelling. Betaalde blijven; hun bewaartermijn
moet nog worden bepaald (administratieplicht van de verkoper). Naar Mollie gaan
bedrag, omschrijving, taal en bestelnummer, niet de naam of het adres.

De geheime codes van bestelling en ticket staan leesbaar in de tabel, want de
mail gaat pas na de betaling uit. In het adres heten ze `token`; Caddy laat die
parameter uit zijn log.

Het adres van een bijeenkomst bij iemand thuis hoort **niet** in het veld
`address`: dat staat ook op de openbare pagina. Een adres alleen voor
kaarthouders bestaat nog niet (backlog).
