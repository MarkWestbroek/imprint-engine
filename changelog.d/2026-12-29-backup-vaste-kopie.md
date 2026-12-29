### Changed

- **Backup op de VPS: vaste kopie voor de Common Ground-demo.** `backup.sh`
  neemt de bestanden van de demo niet meer elke nacht mee zolang er een vaste
  kopie in `/srv/imprint-backups/vast/` staat. Dat scheelt 569 MB per nacht;
  de database gaat nog wel mee.
