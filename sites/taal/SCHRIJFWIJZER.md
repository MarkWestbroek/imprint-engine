# Schrijfwijzer voor lessen

Voor wie een les schrijft of nakijkt. Het lesplan staat in
`docs/design/taaltraining/README.md`; de vorm van een les in
`packages/plugin-taal/src/schemas.ts`. Voorbeeld: `lessen/nl/fase-1/06-ik-ben.md`. Controleren: `npm run check:lessen --workspace=taal`.

## De leerling

Een volwassen Poolstalige beginner in Nederland. De site staat in het Pools.
De leerling leest nog geen Nederlands, dus alles wat uitleg of opdracht is,
staat in het Pools. Alleen wat geleerd wordt, staat in het Nederlands.

## Een tweede lezer: Engels

Elke les en elk grammatica-onderwerp is er ook voor de Engelstalige lezer
(`/en/nederlands/…`). Het Nederlands is hetzelfde; alleen wat uitleg of
opdracht is, staat er ook in het Engels:

- `dialoog`: bij elke regel `en` naast `pl`; `situatie` en `patroon`: `en`
  naast `pl` en `nl`.
- Oefeningen: `vertaald: { en: { vraag: "…" } }` bij `typ`, `zeg` en een
  `kies` met een Poolse vraag; `vertaald: { en: { opties: […] } }` bij
  `luister`. Een `kies` met een Nederlandse vraag en een `orden` hebben niets
  nodig.
- Engels heeft één *you*. Waar de antwoorden alleen `u` of alleen `je/jij`
  goed rekenen en de zin het niet laat zien, staat `(polite)` of `(informal)`
  achter de vraag.
- Geen vormen `{a|b}` in het Engels.
- Vergelijk in `patroon` en in `anders` met het Engels, niet met het Pools.

## Het pakket Pools

De Poolse cursus (`lessen/pl/`, `grammatica/pl/`) volgt deze schrijfwijzer met
de talen omgekeerd: `taal: pl`, `steuntaal: nl`, id `pl-<fase>-<nr>`. De
leerling is een Nederlandstalige beginner; de hoofdpersonen zijn Tom en
Sanne, twee Nederlanders in Kraków, met hun buren Marek en Kasia.

- Alles wat uitleg of opdracht is, staat in het Nederlands, en alleen in het
  Nederlands: `situatie` en `patroon` hebben alleen `nl`, de dialoog `pl` en
  `nl`. Ook fase 0 heeft een `situatie` en een `patroon` (daar mag het over
  uitspraak of spelling gaan).
- Geen accolades `{a|b}`: waar het Pools een andere vorm heeft voor een man en
  een vrouw, staan beide in `antwoorden` (*Byłem*, *Byłam*), of zegt de vraag
  het tussen haakjes: "(tegen een vrouw)", "(beleefd, tegen een man)".
- Naamvallen komen als vaste stukjes (*w sklepie*, *do sklepu*), één per les;
  de tabellen staan in de grammatica, groep `naamvallen`.
- Een grammatica-onderwerp heeft alleen `nl` en geen `anders`: de hele tekst
  is al voor de Nederlandse lezer geschreven.
- De herhaling aan het eind heet "(herhaling)".

## Het pakket Hindi

De Hindi-cursus (`lessen/hi/`, `grammatica/hi/`) volgt de regels van het
pakket Pools: `taal: hi`, `steuntaal: nl`, id `hi-<fase>-<nr>`, uitleg alleen
in het Nederlands. De hoofdpersoon is Eva, een Nederlandse die in Jaipur
werkt, met haar collega Rahul en haar buurvrouw.

- Alles wat gezegd wordt (dialoog, brokken, antwoorden, `orden`, `luister`)
  staat in het Devanagari. De romanisering maakt de site; schrijf haar niet
  zelf, behalve als uitzondering onder `uitspraak` (een naam met hoofdletter:
  `"राहुल": "Rāhul"`). `check:lessen` controleert dat die bij het schrift past.
- In `patroon` en de grammatica: het Hindi vet en daarachter de romanisering
  cursief, **है** (*hai*). Vet blijft Hindi om te horen; zet geen Nederlands
  vet.
- Zeg overal *āp*. Waar het Hindi een andere vorm heeft voor een man en een
  vrouw, staan beide in `antwoorden`, of zegt de vraag tegen wie
  ("(tegen een man)").
- Geen vlees, vis of ei: in India is vegetarisch eten heel gewoon (dal, roti,
  paneer, samosa's).
- Fase 1 (lessen 11–20) introduceert per les één tijd of constructie, in deze
  volgorde: getallen tot 100, gewoonlijk, nu bezig, toekomst, *kā/kī/ke*,
  verbogen vorm, *kunnen*, **को**, verleden tijd zonder voorwerp, met **ने**.
  Gebruik een constructie niet vóór de les die haar uitlegt (geen **ने** vóór
  les 20). De werkwoordsvormen in de spelling van nu: **किए**, **गई**,
  **कीजिए**, niet **किये**.
- Fase 2 (lessen 21–30) doet hetzelfde voor: de gebiedende wijs bij **तुम**
  en **मत**, **चाहिए** met een infinitief (zou moeten), moeten met **है** en
  **पड़ना**, *-kar* (nadat), samengestelde werkwoorden (**ले लीजिए**,
  **बैठ जाइए**), **वाला**, vergelijken (**से बड़ा**, **सबसे**), de voltooide
  tijd (**गई हूँ**, **खाया है**), de aanvoegende wijs (**चलें?**,
  **आऊँ?**) en **अगर … तो**.
- Fase 3 (lessen 31–40) brengt de constructies waarmee je vertelt en
  meningen geeft: **लगना** (vinden, voelen, duren), **मिलना** (krijgen,
  ontmoeten), vroeger (**करती थी**), **के बाद** en **से पहले**, **कि**
  (**मुझे लगता है कि …**, zei dat), **जो … वह**, **चुकना** (al gedaan),
  de lijdende vorm (**बोली जाती है**), laten doen (**बनवाना**) en het
  onwerkelijke **अगर … होता, तो …**.
- Fase 4 (lessen 41–50) maakt het vertellen vloeiender: **करते हुए**
  (terwijl), **बैठा हुआ** (de toestand), **-ने लगना** (beginnen), **-ने
  देना** (toelaten), **करते रहना** (blijven doen), het beleefde meervoud
  **वे**/**उन्होंने** over één persoon, **अपना**, **तू** en spreektaal (om
  te herkennen, niet om zelf te gebruiken), **चाहना कि** en **ताकि** met de
  aanvoegende wijs, en de partikels **ही**, **भी**, **तो**.

## Het pakket Punjabi

De Punjabi-cursus (`lessen/pa/`, `grammatica/pa/`) volgt het pakket Hindi:
`taal: pa`, `steuntaal: nl`, id `pa-<fase>-<nr>`, uitleg alleen in het
Nederlands, de dialoog met `pa` en `nl`. De hoofdpersoon is Tom, een
Nederlander die in Amritsar werkt, met zijn collega Simran (een vrouw) en
zijn buurman Harjit.

- Alles wat gezegd wordt staat in het Gurmukhi (het Punjabi van India). De
  romanisering maakt de site; schrijf haar alleen onder `uitspraak` waar de
  machine het mis heeft (een naam met hoofdletter: `"ਸਿਮਰਨ": "Simran"`).
- In `patroon` en de grammatica: het Punjabi vet en daarachter de
  romanisering cursief, **ਹੈ** (*hai*), zoals de machine haar schrijft.
- Zeg overal **ਤੁਸੀਂ** (*tusīṁ*), met **ਜੀ** achter een naam. Begroeten met
  **ਸਤ ਸ੍ਰੀ ਅਕਾਲ**. Waar een man en een vrouw een andere vorm hebben, staan
  beide in `antwoorden`, of zegt de vraag wie er spreekt.
- De tonen staan niet in de romanisering (**ਘਰ** is *ghar* geschreven, met
  een lage toon gezegd): leg ze uit in de grammatica (uitspraak), niet per les.
- Geen vlees, vis of ei: dal, roti, paneer, lassi, de langar van de Gouden
  Tempel.
- Fase 0 (lessen 1–10) is overleven, in dezelfde volgorde als het Hindi:
  kennismaken, de markt, thee bestellen, waar kom je vandaan, niet verstaan,
  de riksja, de weg vragen, familie, eten, afspreken.

## Methode

- Eerst bruikbaar, dan correct. Elke zin is iets wat je echt zegt of hoort.
  Geen groene olifanten.
- Patroon vóór regel, en hoogstens één nieuwe regel per les. Die regel staat
  in `patroon` ("Zag je dat?"), in hoogstens drie zinnen, met voorbeelden uit
  de dialoog van deze les.
- Spiraal: gebruik woorden en brokken uit eerdere lessen opnieuw, en sluit de
  oefeningen af met één herhaling uit een eerdere les ("(powtórka)" achter de
  vraag).
- Nieuwe woorden per les: hoogstens een stuk of acht.

## Bestand

`lessen/nl/fase-<n>/<nr>-<slug>.md`, met `<nr>` het lesnummer in twee cijfers. De
`id` is `nl-<fase>-<nr>`. De slug is uniek binnen het pakket.

## Velden

| veld | regel |
|---|---|
| `taal`, `steuntaal`, `module` | `nl`, `pl`, `dagelijks` |
| `titel` | Nederlands, kort; tussen haakjes mag de plek of het onderwerp |
| `situatie` | één zin, `pl` en `nl` |
| `dialoog` | 5 tot 8 regels, elk met `nl` en `pl`; natuurlijke spreektaal, korte zinnen |
| `patroon` | hoogstens drie zinnen, `pl` en `nl`, Markdown; Nederlandse voorbeelden vet of cursief |
| `brokken` | 6 tot 10 stukjes uit de dialoog, kleine letters, `…` waar iets in te vullen is |
| `oefeningen` | 6 tot 8, zie hieronder |
| body | `**Ombouwen:**` en één opdracht van hoogstens twee zinnen, in eenvoudig Nederlands |

## Oefeningen

Elke les heeft minstens één `luister`, één `kies`, één `typ`, één `orden` en
één `zeg`.

- `luister`: `tekst` is een Nederlandse zin (uit de dialoog of ermee
  gebouwd); `opties` zijn drie Poolse zinnen, of drie getallen of tijden.
- `kies`: de `vraag` staat in het Pools, of is een Nederlandse zin met `…`
  om in te vullen. De `opties` zijn Nederlands. Precies één optie is goed.
- `typ`: `vraag` is een Poolse zin, `antwoorden` alle goede Nederlandse
  vertalingen (ook met "je/jij", "we/wij", en zonder aanhef).
- `orden`: `zin` is een Nederlandse zin van 3 tot 7 woorden, met maar één
  goede volgorde.
- `zeg`: `vraag` is een Poolse zin, `antwoorden` de Nederlandse zin en zijn
  varianten. Een vaste, korte zin: geen eigen naam of vrije invulling, want
  de herkenning vergelijkt met de antwoorden. `voorbeeld: true` bij een nieuwe
  klank of een lange zin.
- `antwoord` telt vanaf 0. Wissel de plek van het goede antwoord af.

## Grammatica

Een onderwerp van het naslagwerk staat in `grammatica/nl/<slug>.md`; de
slug is de bestandsnaam en het id wordt `nl-<slug>`. Alles staat in de
frontmatter, de teksten als YAML-blok (`tekst:` → `pl: |`, `nl: |`); de body
blijft leeg.

- Kort: één tabel als dat kan, de regel, de uitzonderingen, twee of drie
  voorbeelden. Liefst voorbeelden die de leerling uit de lessen kent.
- `titel`, `kort` (één zin voor het overzicht) en `tekst` in `pl` en `nl`.
  `anders` (hoe het Pools het doet) alleen in `pl`, en alleen bij een
  `regel`: een `verschil` is zelf al helemaal verschil.
- **Vet is Nederlands om te horen**: elk vet stuk krijgt een knop die het
  uitspreekt. Een Pools woord of een Nederlands woord dat je alleen noemt
  (`*werken*`, een uitgang als `*-en*`) zet je cursief. Vette stukjes als
  `-en` of `ge-…-t` krijgen geen knop.
- Een les die het onderwerp gebruikt, wijst ernaar: `grammatica:
  [nl-tegenwoordige-tijd]`, op de regel na `brokken`.

## Eten

Geen vlees en geen vis in de lessen: geen ham, kip, worst of haring, en geen
bezoek aan de slager of de visboer. Wie iets bestelt, neemt kaas, soep,
groente, brood of een ei. Vlees mag alleen voorkomen in een vraag als "Is de
soep vegetarisch?".

## Mannelijk en vrouwelijk in het Pools

Pools heeft in de verleden tijd, bij *chciałbym* en bij bijvoeglijke naamwoorden
een andere vorm voor een man dan voor een vrouw. Waar de zin over de leerling
zelf gaat, schrijf je beide: `Pracował{em|am} cały dzień.` Voor de accolade
staat wat gelijk is, erin eerst de mannelijke en dan de vrouwelijke vorm. De
site toont de vorm die de leerling kiest, en anders "Pracowałem/am".

- Wel: de `situatie` ("Wrócił{eś|aś} z Polski"), en de `vraag` van `kies`,
  `typ` en `zeg` in de ik-vorm of gericht aan de leerling ("Był{em|am} w
  Polsce.", "jestem chor{y|a}", "Chciał{bym|abym}", "sam{|a}", "z {żoną|mężem}").
- Niet: de dialoog (Piotr en Anna zijn wie ze zijn), de opties van `luister`
  (een ander spreekt), en een vraag aan een ander ("Gdzie byłeś?").
- Nooit in het Nederlands: wat wordt voorgelezen of als antwoord telt, heeft
  geen accolades. `check:lessen` bewaakt dat, en ook de schrijfwijze `{a|b}`.

## Taal

- Nederlands: `u` tegen vreemden, in winkels en bij instanties; `jij/je`
  tegen buren, collega's en vrienden. Geen Vlaamse of ouderwetse vormen.
- Pools: natuurlijk en correct, met de juiste beleefdheidsvorm (`pan/pani`
  waar het Nederlands `u` heeft). Vertaal de betekenis, niet woord voor woord.
- YAML: elke tekst tussen dubbele aanhalingstekens; een aanhalingsteken in de
  tekst wordt `\"`, of gebruik „…” en ‘…’.
