# Montagevideo van de hardware-unit (route A)

`render_assembly.py` rendert met Blender dezelfde choreografie als de
`assembly`-widget op de site: de page-config (standaard
`sites/musicbrain/content/pages/cortex.json`, of live via `--page cortex`),
de KiCad-GLB's van de board-specs (opgehaald uit de site-API en gecachet in
`.cache/assembly-render/`) en het paneel-SVG met accessoires. Zo blijft de
video gelijk aan wat de bezoeker op `/cortex` ziet; tune je de choreografie in
de studio, dan rendert de volgende video die ook.

## Draaien

Blender staat op deze desktop in `C:\Program Files\Blender Foundation\Blender 5.2\`.

```bash
# snelle controle (720p, 16 samples, geen audio)
"/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b \
  -P scripts/assembly-render/render_assembly.py -- --out out/assembly-preview

# definitief (1080p, 64 samples) met Marks take eronder
"/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b \
  -P scripts/assembly-render/render_assembly.py -- \
  --quality final --audio "D:/pad/naar/take.wav" --out out/cortex-assembly
```

Opties: `--page <slug>` (live page-config i.p.v. het bestand), `--base`
(standaard `https://musicbrain.nl`), `--fps` (30), `--hold` (seconden stilstand
aan het eind; standaard de `hold` van de widget), `--quality preview|final`.

Uitvoer: `<out>.mp4` en `<out>.blend` (open in de Blender-GUI om camera of
licht te verfijnen en opnieuw te renderen). Met `--audio` mengt ffmpeg (in
PATH) de take eronder met een fade-in van 1 s en een fade-out over de laatste
2 s; het geluid wordt afgekapt op de videolengte (`-shortest`).

## Wat het script wel en niet doet

- Oriëntatie en zitting per bord zijn dezelfde regels als in de widget
  (`sites/musicbrain/src/components/assembly-scene.tsx`): KiCad-normaal → de
  geconfigureerde as, `spin`/`flip`, en `at` is het bordvlak (de mesh met de
  grootste footprint). Het paneel is een 2D-curve met gaten, geëxtrudeerd.
- De camera draait in één langzame boog om de unit (70° over de hele duur).
  Belichting: drie zonnen (key/fill/rim) en een donkere wereld in de
  sitekleur. Voor filmischer werk: open de .blend en pas aan.
- Geen terugspoelen aan het eind (dat is voor de lus op de site); de video
  eindigt op de complete unit na `hold` seconden.

## Frontpaneel als model via Forma (proef, 6 dec 2026)

`panel-forma.mjs` bouwt het frontpaneel als solide 3D-model met
[Forma](https://github.com/wrong-nebula/forma) (npm `forma-3d`, pure Rust/WASM,
een headless rewrite van het modelleerdeel van Blender). Zelfde bron en regels
als `build_panel()` hierboven: de paneelconfig uit `cortex.json` (`panel.svg`,
`panel.thickness`), de plaat = SVG-element `class="panel"`, gaten + accessoires
uit de gatenklassen. Pot en encoder krijgen een as en een knop met afgeronde
rand en een ingesneden wijzer, jacks een zeskantmoer.

```bash
cd scripts/assembly-render && npm install    # eenmalig; los van de npm-workspaces
cd ../.. && node scripts/assembly-render/panel-forma.mjs --out out/panel-forma
# opties: --page <page.json>  --svg <paneel.svg>  --thickness <mm>
```

Uitvoer (enkele seconden, geen GPU, geen Blender nodig):

- `<out>.glb` — glTF (meters, Y-up), benoemde nodes (`panel`, `pot_knob`,
  `jack_nut`, …) met PBR-materialen; leesbaar voor three.js en
  `import_scene.gltf`.
- `<out>-plate.step` / `.stl` — alleen de plaat (77 gaten, door Forma
  gecontroleerd waterdicht), bv. voor een paneelmaker of FreeCAD.
- `<out>-iso|front|quad.png` — Forma's eigen preview (schaduw, geen licht;
  voor controle, niet voor de video) en `<out>-blueprint.svg` (maatschets).
- `<out>.forma` — het gegenereerde Forma-Pipe-script.

Nog **niet** aangesloten: de widget en `render_assembly.py` bouwen het paneel
nog zelf. Animatie, licht en mp4 blijven Blender (Forma heeft daar niets voor).
Bevindingen met forma-3d 0.4.5: `extrude2d` neemt max. 32 gaten (ronde gaten
gaan daarom als batch-`cut`), dubbele polygoonpunten maken de plaat
niet-manifold, en het hele script in één `eval()` liep vast (regel voor regel:
~3 s). Licentie GPL-3.0-or-later: prima als los gereedschap, niet in de
site-bundel opnemen zonder licentiekeuze.
