// views-ops.mjs — zet per diagram precies de elementen uit een views-bestand (02-views.json).
//
// model_wijzigen sleept bij een relatie tussen twee views het doel mee naar de view van de bron,
// en kan niets van een diagram halen. Dit script zet de nodes rechtstreeks (patchDiagrammen):
// wat er al stond houdt zijn plek, wat erbij komt krijgt een plek in een raster eronder. Daarna
// een opstelling draaien via een plan (03-opstelling.json), want de layouts zitten in model_wijzigen.
//
//   node views-ops.mjs <omnium-mcp-map> <basis> <token-env> <project> <views.json> [toepassen]
//   (zonder "toepassen" alleen een voorstel; <omnium-mcp-map> = …/bitemp_register_v06/tools/omnium-mcp)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [mcpMap, basis, tokenEnv, project, viewsPad, toep] = process.argv.slice(2);
const token = process.env[tokenEnv] || "";
if (!mcpMap || !basis || !token || !project || !viewsPad) {
  console.error("gebruik: node views-ops.mjs <omnium-mcp-map> <basis> <token-env> <project> <views.json> [toepassen]");
  process.exit(2);
}
const laad = (f) => import(pathToFileURL(path.join(mcpMap, f)).href);
const { maakApi } = await laad("api.mjs");
const { zoekProject, leesProject } = await laad("model.mjs");

const views = JSON.parse(fs.readFileSync(viewsPad, "utf8"));
const naamVan = new Map(); // plan-sleutel → elementnaam
for (const p of views.plannen) {
  const plan = JSON.parse(fs.readFileSync(path.join(path.dirname(viewsPad), p), "utf8"));
  for (const e of plan.elementen) if (e.sleutel) naamVan.set(e.sleutel, e.naam);
}

const api = maakApi({ basis, token });
const p = await zoekProject(api, project);
const proj = await leesProject(api, p.id);
const model = proj.profielen[views.taal];
const elementen = Object.values(model.elements).filter((e) => !e.source);
const idVan = (sleutel) => {
  if (model.elements[sleutel]) return sleutel; // al een element-id (uit een eerder plan)
  const naam = naamVan.get(sleutel);
  const gevonden = elementen.filter((e) => e.naam === naam);
  if (gevonden.length !== 1) throw new Error(`"${sleutel}" (${naam}): ${gevonden.length} elementen met die naam`);
  return gevonden[0].id;
};

const zet = {};
for (const [diagramNaam, sleutels] of Object.entries(views.views)) {
  const dia = Object.values(model.diagrams).find((d) => d.naam === diagramNaam);
  if (!dia) throw new Error(`diagram niet gevonden: ${diagramNaam}`);
  const gewenst = sleutels.map(idVan);
  const blijft = dia.nodes.filter((n) => gewenst.includes(n.elementId));
  const weg = dia.nodes.filter((n) => !gewenst.includes(n.elementId));
  const erbij = gewenst.filter((id) => !dia.nodes.some((n) => n.elementId === id));
  const onder = Math.max(0, ...blijft.map((n) => n.position.y + (n.size?.height || 70))) + 60;
  const nieuw = erbij.map((id, i) => ({ elementId: id, position: { x: 40 + (i % 6) * 200, y: onder + Math.floor(i / 6) * 110 }, size: { width: 160, height: 70 } }));
  console.log(`${diagramNaam}: ${dia.nodes.length} → ${gewenst.length} (weg ${weg.length}, erbij ${erbij.length})`);
  if (weg.length || erbij.length) zet[dia.id] = { ...dia, nodes: [...blijft, ...nieuw] };
}

if (toep !== "toepassen") {
  console.log(`(voorstel) ${Object.keys(zet).length} diagrammen zouden wijzigen`);
  process.exit(0);
}
if (!Object.keys(zet).length) {
  console.log("niets te doen");
  process.exit(0);
}
const ops = [{ lokaalNr: Date.now() * 10, store: `model:${views.taal}`, op: "patchDiagrammen", args: [{ wis: [], zet }] }];
const uit = await api.post(`/api/studio/projecten/${encodeURIComponent(p.id)}/ops`, { clientId: "arch-imprint", ops });
console.log("toegepast:", JSON.stringify(uit));
