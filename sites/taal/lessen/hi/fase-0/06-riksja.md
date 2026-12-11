---
id: hi-0-06
taal: hi
steuntaal: nl
fase: 0
module: dagelijks
titel: "स्टेशन चलेंगे? (met de riksja)"
situatie:
  nl: "Je neemt een riksja naar het station en vraagt eerst de prijs."
dialoog:
  - hi: "भैया, स्टेशन चलेंगे?"
    nl: "Gaat u naar het station?"
  - hi: "हाँ, चलेंगे। दो सौ रुपए।"
    nl: "Ja. Tweehonderd roepie."
  - hi: "दो सौ? बहुत महँगा है!"
    nl: "Tweehonderd? Dat is erg duur!"
  - hi: "सौ रुपए ठीक है?"
    nl: "Is honderd goed?"
  - hi: "नहीं, डेढ़ सौ।"
    nl: "Nee, honderdvijftig."
  - hi: "ठीक है, चलिए।"
    nl: "Goed, rijden maar."
patroon:
  nl: "Bij een prijs komt **रुपए** (*rupaye*) áchter het getal: **दो सौ रुपए**. **डेढ़** (*ḍeṛh*) is anderhalf, dus **डेढ़ सौ** is honderdvijftig."
brokken: ["स्टेशन चलेंगे?", "दो सौ रुपए", "बहुत महँगा है", "… ठीक है?", "डेढ़ सौ", "ठीक है", "चलिए"]
grammatica: [hi-getallen]
oefeningen:
  - type: luister
    tekst: "डेढ़ सौ रुपए।"
    opties: ["100", "150", "200"]
    antwoord: 1
  - type: luister
    tekst: "दो सौ रुपए।"
    opties: ["200", "100", "150"]
    antwoord: 0
  - type: kies
    vraag: "Iets is te duur. Wat zeg je?"
    opties: ["ठीक है, चलिए।", "बहुत महँगा है!", "स्टेशन चलेंगे?"]
    antwoord: 1
  - type: typ
    vraag: "Gaat u naar het station?"
    antwoorden: ["स्टेशन चलेंगे?"]
  - type: orden
    zin: "सौ रुपए ठीक है?"
  - type: zeg
    vraag: "Het is erg duur!"
    antwoorden: ["बहुत महँगा है!"]
    voorbeeld: true
  - type: typ
    vraag: "Ik begrijp het niet. (herhaling)"
    antwoorden: ["मुझे समझ नहीं आया।"]
---

**Ombouwen:** vraag een riksja naar een plek die je kent, en praat de prijs omlaag.
