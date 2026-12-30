- **Patches hernoemen zonder opnieuw beoordelen**: wijzigt de redactie (rol
  admin of editor) via `PATCH /api/patches/<slug>` alleen de titel, de
  beschrijving of de tags, dan blijft de patch in zijn pool (`requeued:
  false`) en blijven links op de slug werken. Een nieuw patchbestand, andere
  vereisten of een andere licentie in hetzelfde verzoek zet hem wél terug
  naar `voorstel`, ook voor de redactie; voor een gewone inzender verandert
  er niets.
