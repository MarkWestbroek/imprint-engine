// Frontpaneel van de hardware-unit als solide 3D-model, gebouwd met Forma
// (https://github.com/wrong-nebula/forma, npm `forma-3d`, GPL-3.0-or-later).
//
// Zelfde bron en regels als build_panel() in render_assembly.py en de
// accessoires van assembly-scene.tsx: de plaat is de SVG-rect met class
// `panel`, de gaten zijn de elementen met een klasse uit HOLE; per gat komt er
// een accessoire. Verschil: dit levert één herbruikbare GLB (plus STEP/STL van
// de plaat), en pot/enc krijgen een as en een knop met afgeronde rand en een
// wijzer (in Blender en de widget: kale cilinders).
//
// Assen: Forma is Z-up. Het paneel ligt in XY (SVG-x → x, SVG-y → −y), het
// voorvlak op z = dikte, accessoires steken naar +z. De GLB-export zet dat om
// naar glTF (Y-up, meters). Zie README.md ernaast.
//
//   cd scripts/assembly-render && npm install      # eenmalig: forma-3d
//   node scripts/assembly-render/panel-forma.mjs [--page <cortex.json>] [--svg <pad>] [--thickness 2] [--out out/panel-forma]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const { values: opt } = parseArgs({
  options: {
    page: { type: "string", default: join(root, "sites/musicbrain/content/pages/cortex.json") },
    svg: { type: "string" },
    thickness: { type: "string" },
    out: { type: "string", default: "out/panel-forma" },
  },
});

// Paneelconfig uit de assembly-widget op de pagina (svg-pad + dikte).
function findPanel(node) {
  if (!node || typeof node !== "object") return null;
  if (node.panel && typeof node.panel.svg === "string") return node.panel;
  for (const v of Object.values(node)) {
    const hit = findPanel(v);
    if (hit) return hit;
  }
  return null;
}
const panelCfg = findPanel(JSON.parse(readFileSync(opt.page, "utf8"))) ?? {};
const svgPath = opt.svg ?? (panelCfg.svg && join(root, "sites/musicbrain/public", panelCfg.svg));
if (!svgPath) throw new Error(`geen panel.svg in ${opt.page}; geef --svg`);
const outDir = dirname(opt.out), stem = opt.out;
mkdirSync(outDir, { recursive: true });
const svg = readFileSync(svgPath, "utf8");

const TH = Number(opt.thickness ?? panelCfg.thickness ?? 2); // paneeldikte in mm
const HOLE = new Set(["hole", "pot", "enc", "btn", "din", "usb", "mnt", "disp", "audio"]);

const attrs = (s) => Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const els = [...svg.matchAll(/<(rect|circle)\b([^>]*)\/?>/g)].map((m) => ({ tag: m[1], ...attrs(m[2]) }));
const plate = els.find((e) => e.class === "panel");
if (!plate) throw new Error(`${svgPath}: geen element met class "panel"`);
const [px, py, pw, ph] = ["x", "y", "width", "height"].map((k) => +plate[k]);
const cx0 = px + pw / 2, cy0 = py + ph / 2;
const X = (x) => +(x - cx0).toFixed(3);
const Y = (y) => +-(y - cy0).toFixed(3);
const f = (n) => +n.toFixed(3);

const circle = (cx, cy, r, n = 40) =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)]);
function rrect(x, y, w, h, rx, n = 6) {
  rx = Math.min(rx, w / 2, h / 2);
  if (rx <= 0) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const pts = [];
  for (const [cx, cy, s] of [[x + w - rx, y + rx, -90], [x + w - rx, y + h - rx, 0], [x + rx, y + h - rx, 90], [x + rx, y + rx, 180]])
    for (let i = 0; i <= n; i++) {
      const a = ((s + (90 * i) / n) * Math.PI) / 180;
      const q = [cx + rx * Math.cos(a), cy + rx * Math.sin(a)], last = pts.at(-1);
      if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 1e-6) pts.push(q);
    }
  if (Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-6) pts.pop();
  return pts;
}
// Dubbele opeenvolgende punten (rx = h/2: twee hoekbogen raken elkaar) zijn
// hierboven weggefilterd; Forma keurt de plaat anders af als niet-manifold.
// SVG-y omlaag → spiegelen draait de oriëntatie om; keer terug naar CCW.
const loop = (pts) => "[" + pts.map(([x, y]) => `(${X(x)},${Y(y)})`).reverse().join(",") + "]";

const holes = [], fixtures = [], round = {}; // round: diameter → [[x,y],...]
for (const e of els) {
  if (!HOLE.has(e.class)) continue;
  if (e.tag === "circle") {
    const [cx, cy, r] = [+e.cx, +e.cy, +e.r];
    (round[f(r)] ??= []).push([X(cx), Y(cy)]);
    fixtures.push({ cls: e.class, cx, cy, w: 2 * r, h: 2 * r });
  } else {
    const [x, y, w, h] = [+e.x, +e.y, +e.width, +e.height];
    holes.push(loop(rrect(x, y, w, h, +(e.rx || 0))));
    fixtures.push({ cls: e.class, cx: x + w / 2, cy: y + h / 2, w, h });
  }
}

// ── Forma-Pipe ────────────────────────────────────────────────
// extrude2d neemt maximaal 32 gaten: de (rond)rechthoekige gaten gaan erin,
// de ronde worden per diameter in één batch uitgesneden met cut(cyl, at=[...]).
// Accessoires: per soort één onderdeel (template + add(at=...)), zodat de GLB
// benoemde nodes heeft (panel, pot_knob, jack_nut, ...).
const L = [];
L.push(`units("mm")`);
L.push(`panel = extrude2d(${loop(rrect(px, py, pw, ph, +(plate.rx || 0)))}, ${0}, ${TH}, holes=[${holes.join(",")}])`);
Object.entries(round).forEach(([r, at]) => L.push(`panel = panel | cut(cyl(${r},${TH + 2},segs=48), at=[${at.map(([x, y]) => `(${x},${y},${TH / 2})`).join(",")}])`));
L.push(`panel = panel | mat("panel", color=(0.91,0.90,0.87), metallic=0.4, roughness=0.42)`);

// z-bereik zoals plug()/slab() in Blender: 'front' mm vóór het voorvlak, 'len' mm diep.
const zr = (front, len) => [f(TH + front - len), f(len)];
const groups = {};
const put = (name, shape, at) => (groups[name] ??= { shape, at: [] }).at.push(at);
for (const { cls, cx, cy, w, h } of fixtures) {
  const x = X(cx), y = Y(cy);
  if (cls === "disp") {
    const [z0, hh] = zr(-TH, 6); put("disp_body", `box(${f(w + 2)},${f(h + 2)},${hh})`, [x, y, z0]);
    const [z1, h1] = zr(-TH + 0.6, 0.4); put("disp_glass", `box(${f(w - 3)},${f(h - 3)},${h1})`, [x, y, z1]);
  } else if (cls === "din") {
    const [z0, h0] = zr(0.6, 14); put("din_body", `cyl(${f(w / 2 - 0.3)},${h0},segs=48)`, [x, y, z0]);
  } else if (cls === "usb") {
    const [z0, h0] = zr(0.2, 10); put("usb", `box(${f(w)},${f(h)},${h0}) | cut(box(8.9,3.2,4), at=(0,0,${f(h0 - 1)}))`, [x, y, z0]);
  } else if (cls === "btn") {
    const [z0, h0] = zr(2, 5); put("btn", `cyl(${f(w / 2 - 0.4)},${h0},segs=48) | bevel(top_rim, 0.6, segs=3)`, [x, y, z0]);
  } else if (cls === "audio") {
    const [z0, h0] = zr(1.6, 1.6); put("jack_nut", `cyl(${f(w / 2 + 0.6)},${h0},segs=6)`, [x, y, z0]); // zeskantmoer
    const [z1, h1] = zr(1.8, 14); put("jack_body", `pipe(${f(w / 2 - 0.6)},${f(w / 2 - 2.2)},${h1},segs=48)`, [x, y, z1]);
  } else if (cls === "pot" || cls === "enc") {
    // As door het gat + knop met afgeronde bovenrand en een ingesneden wijzer.
    const r = cls === "enc" ? 7 : 5.5, hk = cls === "enc" ? 13 : 12, front = cls === "enc" ? 12 : 11;
    const [zs, hs] = zr(front - 4, 18); put(`${cls}_shaft`, `cyl(3,${hs},segs=32)`, [x, y, zs]);
    const [zk] = zr(front, hk - 4);
    put(`${cls}_knob`,
      `cyl(${r},${hk - 4},segs=64) | bevel(top_rim, 1.2, segs=4) | cut(box(1,${f(r)},2), at=(0,${f(r / 2)},${hk - 4}))`,
      [x, y, zk]);
  }
}
const mats = {
  disp_body: `"black", color=(0.04,0.04,0.05), roughness=0.9`,
  disp_glass: `"glass", color=(0.06,0.23,0.29), roughness=0.2`,
  din_body: `"dark", color=(0.14,0.15,0.17), metallic=0.3, roughness=0.6`,
  usb: `"metal", color=(0.73,0.74,0.76), metallic=0.85, roughness=0.3`,
  btn: `"red", color=(0.54,0.18,0.15), roughness=0.5`,
  jack_nut: `"metal", color=(0.73,0.74,0.76), metallic=0.85, roughness=0.3`,
  jack_body: `"dark", color=(0.14,0.15,0.17), metallic=0.3, roughness=0.6`,
  pot_shaft: `"metal", color=(0.73,0.74,0.76), metallic=0.85, roughness=0.3`,
  enc_shaft: `"metal", color=(0.73,0.74,0.76), metallic=0.85, roughness=0.3`,
  pot_knob: `"dark", color=(0.14,0.15,0.17), metallic=0.3, roughness=0.6`,
  enc_knob: `"knob2", color=(0.20,0.20,0.24), metallic=0.3, roughness=0.5`,
};
for (const [name, { shape, at }] of Object.entries(groups)) {
  // template op de oorsprong, z0 = 0; daarna elke kopie op zijn plek (unie van disjuncte solids)
  L.push(`tpl_${name} = ${shape.replace(/^(\w+\([^|]*?)\)/, "$1,z0=0)")}`);
  L.push(`${name} = tpl_${name} | move(${at[0].join(",")})` + at.slice(1).map((p) => ` | add(tpl_${name}, at=(${p.join(",")}))`).join("") + ` | mat(${mats[name]})`);
}
for (const name of Object.keys(groups)) L.push(`del("tpl_${name}")`);
const code = L.join("\n");
writeFileSync(`${stem}.forma`, code);

// ── Evalueren & exporteren ────────────────────────────────────
let loadForma;
try {
  ({ loadForma } = await import("forma-3d"));
} catch {
  console.error("forma-3d ontbreekt: draai eenmalig `npm install` in scripts/assembly-render");
  process.exit(1);
}
const engine = await loadForma();
const s = engine.createSession();
s.setUnit("mm");
const t0 = performance.now();
// Regel voor regel: het hele script in één eval() bleef (forma-3d 0.4.5) minutenlang
// hangen. Let op: `_naam`-variabelen leven maar binnen één eval, vandaar tpl_ + del().
for (const line of L) s.eval(line, { strict: true });
const t1 = performance.now();
const obs = s.inspect();
console.log(obs.text);
console.log(`eval: ${(t1 - t0).toFixed(0)} ms, ${code.length} tekens Forma-Pipe (${svgPath}, ${TH} mm)`);
writeFileSync(`${stem}.glb`, s.exportSceneBytes("glb"));
writeFileSync(`${stem}-plate.step`, s.exportBytes("step", { part: "panel" }));
writeFileSync(`${stem}-plate.stl`, s.exportBytes("stl", { part: "panel" }));
for (const v of ["iso", "front", "quad"]) writeFileSync(`${stem}-${v}.png`, s.exportViewPngBytes({ scene: true, size: 1200, view: v }));
writeFileSync(`${stem}-blueprint.svg`, s.exportSceneSvg());
console.log(`export klaar: ${(performance.now() - t1).toFixed(0)} ms`);
console.log(s.lint().text);
