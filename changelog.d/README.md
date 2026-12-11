# changelog.d

Eén bestand per noemenswaardige wijziging, in plaats van een regel onder
`## [Unreleased]` in `CHANGELOG.md`. Zo schrijft elke branch een eigen
bestand en geeft de changelog geen merge-conflicten meer.

- Naam: `<datum>-<onderwerp>.md`, bijvoorbeeld `2026-12-11-hindi-fase-3.md`.
  `npm run release` zet ze op naam van nieuw naar oud, dus begin met de datum.
- Inhoud: de bullet(s) precies zoals ze in de changelog moeten komen:

  ```markdown
  - **Hindi fase 3**: lessen 31–40 op bhasha, elk met een
    grammatica-onderwerp.
  ```

- `npm run release -- <versie>` zet alle bestanden onder de nieuwe versiekop,
  boven wat nog onder `## [Unreleased]` stond, en haalt ze daarna weg. Kijk
  vooraf met `npm run release -- <versie> --dry-run`.
