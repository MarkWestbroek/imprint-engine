import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { OmniumRegister } from "../src/client";
import { dienstOverzicht, paspoort } from "../src/dienst-overzicht";
import { Inrichting } from "../src/inrichting";

/**
 * E-dienst × omgeving from the register: the fixture's e-diensten and
 * versions, with omgevingen and uitrollen shaped as the register serves them
 * (the foreign key on the hub).
 */

const dir = path.join(import.meta.dirname, "fixture", "full");
const T = "2026-11-05T10:00:00Z";
const hub = (owner: string, id: number, rel: number, hubVelden: object, data: object) => ({ [owner]: id, rel_id: rel, opvoer: T, ...hubVelden, data: [{ [owner]: id, rel_id: rel, versie: 1, opvoer: T, ...data }] });
const omgeving = (id: number, naam: string) => ({ id, opvoer: T, omgeving_namen: [hub("omgeving_id", id, 1, {}, { naam, soort: "test" })] });
const uitrol = (id: number, versie: number, omg: number | undefined, status: string, gestartOp: string) => ({
  id,
  opvoer: T,
  uitrol_verlopen: [hub("uitrol_id", id, 1, {}, { status, gestartOp })],
  uitrol_edienstversies: [hub("uitrol_id", id, 1, { edienstversie_id: versie }, {})],
  uitrol_omgevingen: omg === undefined ? [] : [hub("uitrol_id", id, 1, { omgeving_id: omg }, {})],
});
const eigen: Record<string, unknown[]> = {
  omgevingen: [omgeving(2, "pd"), omgeving(1, "cg-test"), omgeving(3, "ws")],
  uitrollen: [
    uitrol(1, 2, 1, "geslaagd", "2026-11-05T10:00:00Z"),
    { ...uitrol(2, 2, 1, "deels", "2026-11-23T18:00:00Z"), uitrol_resultaten: [hub("uitrol_id", 2, 1, { artefact_id: 5 }, { actie: "aangemaakt" })] },
    uitrol(3, 2, 2, "geslaagd", "2026-11-23T17:00:00Z"),
    uitrol(4, 3, 1, "mislukt", "2026-11-06T09:00:00Z"),
    uitrol(5, 1, 1, "geslaagd", "2026-11-07T09:00:00Z"),
    uitrol(6, 2, undefined, "geslaagd", "2026-11-01T09:00:00Z"),
  ],
};
// Artefact 5 of the fixture, with a generatie label on its herkomst.
const GENERATIE = "2026-12-01c-zac";
type Art = { id: number; artefact_herkomsten?: { data: object[] }[] };
eigen.artefacten = (JSON.parse(readFileSync(path.join(dir, "artefacten.json"), "utf8")) as Art[]).map((x) =>
  x.id === 5 ? { ...x, artefact_herkomsten: x.artefact_herkomsten?.map((h) => ({ ...h, data: h.data.map((d) => ({ ...d, generatie: GENERATIE })) })) } : x
);
const registerFetch = (async (input: string | URL | Request) => {
  const pad = new URL(String(input)).pathname.split("/")[2]!;
  return new Response(JSON.stringify({ [pad]: eigen[pad] ?? JSON.parse(readFileSync(path.join(dir, `${pad}.json`), "utf8")), has_more: false }));
}) as typeof fetch;

test("per e-dienst and omgeving the latest uitrol: its version, outcome and how many there were; omgevingen and e-diensten by name", async () => {
  const o = await dienstOverzicht(new Inrichting(new OmniumRegister({ baseUrl: "http://register.test", fetch: registerFetch })));
  assert.deepEqual(o.omgevingen.map((x) => [x.naam, x.soort]), [["cg-test", "test"], ["pd", "test"], ["ws", "test"]]);
  assert.deepEqual(o.rijen.map((r) => r.naam), ["Aanvraag (voorbeeld)", "Gehandicaptenparkeerkaart aanvragen"]);

  const [aanvraag, gpk] = o.rijen;
  // GPK (e-dienst 2, version 2): twice to cg-test, the later one counts; once to pd; never to ws.
  assert.deepEqual({ ...gpk!.cellen[1], versieHref: undefined, uitrolHref: undefined }, { versienummer: "0.1.0", status: "deels", gestartOp: "2026-11-23T18:00:00Z", aantal: 2, versieHref: undefined, uitrolHref: undefined });
  assert.equal(gpk!.cellen[2]!.status, "geslaagd");
  assert.equal(gpk!.cellen[3], undefined, "not rolled out is an empty cell, not an error");
  assert.ok(gpk!.cellen[1]!.versieHref?.startsWith("/inrichting/ediensten/"));
  assert.ok(gpk!.cellen[1]!.uitrolHref);

  // Aanvraag (e-dienst 1) has two versions rolled out to cg-test: the latest start wins, whatever the version.
  assert.equal(aanvraag!.cellen[1]!.versienummer, "0.2.0");
  assert.equal(aanvraag!.cellen[1]!.status, "geslaagd");
  assert.equal(aanvraag!.cellen[1]!.aantal, 2);
  assert.equal(aanvraag!.cellen[2], undefined);

  assert.equal(o.zonderOmgeving, 1, "an uitrol without omgeving is counted, not shown");
  assert.equal(gpk!.paspoorten[1], "/inrichting/ediensten/gehandicaptenparkeerkaart-aanvragen/omgevingen/cg-test");
  assert.ok(gpk!.paspoorten[3], "a paspoort also where nothing was rolled out");
});

test("paspoort: the latest uitrol with what it did, every version on offer, the history newest first; nothing rolled out is said so", async () => {
  const i = new Inrichting(new OmniumRegister({ baseUrl: "http://register.test", fetch: registerFetch }));
  const dienst = async (naam: string) => (await i.list("ediensten")).find((e) => i.edienstNaam(e) === naam)!;
  const omg = async (id: number) => (await i.list("omgevingen")).find((o) => o.id === id)!;

  const p = await paspoort(i, await dienst("Gehandicaptenparkeerkaart aanvragen"), await omg(1));
  assert.equal(p.omgeving.naam, "cg-test");
  assert.equal(p.uitgerold?.versienummer, "0.1.0");
  assert.equal(p.uitgerold?.status, "deels");
  assert.deepEqual(p.historie.map((h) => [h.gestartOp, h.status]), [["2026-11-23T18:00:00Z", "deels"], ["2026-11-05T10:00:00Z", "geslaagd"]]);
  assert.deepEqual(p.beschikbaar.map((v) => [v.versienummer, v.hier]), [["0.1.0", true]]);
  assert.equal(p.referentie, "0.1.0");

  // Aanvraag has 0.2.0 and 0.1.0 on cg-test; 0.2.0 started later, so it is the one rolled out here.
  const a = await paspoort(i, await dienst("Aanvraag (voorbeeld)"), await omg(1));
  assert.deepEqual(a.beschikbaar.map((v) => [v.versienummer, v.hier]), [["0.2.0", true], ["0.1.0", false]]);
  assert.deepEqual(a.historie.map((h) => h.versienummer), ["0.2.0", "0.1.0"]);

  // A result carries the generatie its artefact has now.
  assert.deepEqual(p.uitgerold?.resultaten.map((r) => [r.actie, r.generatie]), [["aangemaakt", GENERATIE]]);

  const leeg = await paspoort(i, await dienst("Aanvraag (voorbeeld)"), await omg(3));
  assert.equal(leeg.uitgerold, undefined);
  assert.deepEqual(leeg.historie, []);
  assert.equal(leeg.referentie, "0.2.0", "without an uitrol the newest version is the reference");
});
