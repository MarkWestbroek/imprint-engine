# Releasen van de Imprint-engine

Versies volgen semver. Pre-1.0: **minor** (`0.8.0`) per nieuwe capability,
**patch** (`0.7.2`) per fix. Eén git-tag = één release; alle
`package.json`-versies (root en elke workspace) lopen gelijk met
de tag.

## Tijdens het werk

Zet bij elke noemenswaardige wijziging een eigen bestand in
[changelog.d/](../changelog.d/README.md), bijvoorbeeld
`changelog.d/2026-12-11-hindi-fase-3.md`, met de bullet(s) zoals ze in de
changelog moeten komen. Niet rechtstreeks onder `## [Unreleased]` in
[CHANGELOG.md](../CHANGELOG.md): daar schreven alle branches op dezelfde plek,
en dat gaf bij bijna elke PR een merge-conflict. Zo staat de release-notitie er
al als je gaat taggen.

## Een release maken

```bash
npm run release -- 0.8.0
```

Dat script:

1. bumpt alle `package.json`-versies (root en elke workspace uit `workspaces`) naar `0.8.0`;
2. zet de bestanden uit `changelog.d/` (nieuwste eerst, op bestandsnaam) en
   wat nog onder `[Unreleased]` stond onder een nieuwe kop
   `## [0.8.0] - <datum>`, en haalt die bestanden weg;
3. werkt de lockfile bij;
4. commit (`Release v0.8.0`) en zet een geannoteerde tag `v0.8.0`.

Vooraf kijken wat er in de nieuwe sectie komt, zonder iets te wijzigen:
`npm run release -- 0.8.0 --dry-run`.

Het pusht **niet**. Controleer de changelog-notitie en push dan:

```bash
git push origin main --follow-tags
```

Voorwaarden: schone werkboom, en de tag mag nog niet bestaan (het script
weigert anders).

## Handmatig (als je liever geen script gebruikt)

Bump alle versies, zet de notities uit `changelog.d/` in de changelog en
haal de bestanden weg, dan:

```bash
git commit -am "Release v0.8.0"
git tag -a v0.8.0 -m "v0.8.0"
git push origin main --follow-tags
```
