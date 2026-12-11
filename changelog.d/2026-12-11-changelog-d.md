- **Changelog zonder merge-conflicten**: een wijziging krijgt een eigen
  bestand in `changelog.d/` in plaats van een regel in `CHANGELOG.md`;
  `npm run release` zet ze onder de nieuwe versie en haalt ze weg
  (`--dry-run` laat de sectie vooraf zien).
