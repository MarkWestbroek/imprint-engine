import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { catalogusUrl, csvVelden, laadUpl, leesGrondslag, opTitel, parseCatalogi, parseUpl, uplStatus, vanProduct, zoekUpl } from "../src/diensten-bronnen";
import { fromBron } from "../src/beslistabel";
import {
  alleWeergaven,
  beschrijvingVan,
  diagramSleutel,
  elementenInDiagram,
  elementLabel,
  herkomstPerRegel,
  huidigeVerbanden,
  leesConfigFromEnv,
  leesUiteinde,
  metVerwijzingen,
  regelsTekst,
  StudioLezer,
  studioLink,
  verbandProfielen,
  verschilGroepen,
  verschilNaam,
  VoorstelFout,
  type Profielen,
} from "../src/voorstel";

const FIX = path.resolve(import.meta.dirname, "fixture/diensten");
const upl = parseUpl(readFileSync(path.join(FIX, "upl.csv"), "utf8"));
const product = (naam: string) => upl.find((p) => p.naam === naam)!;

describe("dienstenmodule: the UPL", () => {
  it("reads quoted CSV fields", () => {
    assert.deepEqual(csvVelden('a,"b, c","d ""e"""'), ["a", "b, c", 'd "e"']);
  });

  it("takes the BWB number and the article from a jci link, never more", () => {
    const g = product("parkeervergunning").grondslagen;
    assert.equal(g.length, 1);
    assert.deepEqual(g[0], {
      iri: "http://standaarden.overheid.nl/owms/terms/Gemw_art_225",
      label: "Artikel 225 Gemeentewet",
      url: "https://wetten.overheid.nl/jci1.3:c:BWBR0005416&titeldeel=IV&hoofdstuk=XV&paragraaf=3&artikel=225",
      bron: "wetten",
      bwb: "BWBR0005416",
      artikel: "225",
    });
  });

  it("keeps every ground in list order, with and without a link", () => {
    const g = product("evenementenvergunning").grondslagen;
    assert.ok(g.length >= 2);
    assert.ok(g.some((x) => x.url) && g.some((x) => !x.url), "one with and one without a link");
  });

  it("a municipal bye-law is a concept, not an article", () => {
    const [g] = product("parkeervergunning deelvervoer").grondslagen;
    assert.equal(g!.iri, "http://standaarden.overheid.nl/owms/terms/gem_vo");
    assert.equal(g!.bron, "geen");
    assert.equal(g!.bwb, undefined);
    assert.equal(g!.artikel, undefined);
  });

  it("EU law and the Staatscourant keep their link, without a BWB number", () => {
    const eu = upl.flatMap((p) => p.grondslagen).find((g) => g.bron === "eu");
    const sc = upl.flatMap((p) => p.grondslagen).find((g) => g.bron === "bekendmakingen");
    assert.ok(eu?.url && !eu.bwb);
    assert.ok(sc?.url && !sc.bwb);
    assert.equal(leesGrondslag("", "x", "geen url").bron, "anders");
  });

  it("a product without a ground has none, and says which layers offer it", () => {
    const p = product("aanleunwoning");
    assert.deepEqual(p.grondslagen, []);
    assert.deepEqual(p.lagen, ["Gemeente"]);
    assert.deepEqual(product("parkeervergunning").sdg, ["N1", "D1"]);
  });

  it("searches on every word, exact name first, optionally only municipal products", () => {
    assert.equal(zoekUpl(upl, "parkeervergunning", { gemeentelijk: true })[0]!.naam, "parkeervergunning");
    assert.ok(zoekUpl(upl, "vergunning parkeer").length >= 2);
    const alleen = zoekUpl(upl, "chemische", { gemeentelijk: true });
    assert.equal(alleen.length, 0);
    assert.equal(zoekUpl(upl, "chemische").length, 1);
  });

  it("fetches the list once a day and forgets a failure", async () => {
    let n = 0;
    const csv = readFileSync(path.join(FIX, "upl.csv"), "utf8");
    const f = (async () => (++n === 1 ? new Response("", { status: 503 }) : new Response(csv))) as typeof fetch;
    await assert.rejects(laadUpl({ fetch: f, nu: 1e15 }));
    assert.equal((await laadUpl({ fetch: f, nu: 1e15 })).length, upl.length);
    await laadUpl({ fetch: f, nu: 1e15 + 1000 });
    assert.equal(n, 2);
  });
});

describe("dienstenmodule: the Samenwerkende Catalogi", () => {
  const { producten, aantal } = parseCatalogi(readFileSync(path.join(FIX, "catalogi.xml"), "utf8"));
  const bekend = new Set(upl.map((p) => p.uri));

  it("reads title, gemeente, summary and the UPL product a description names", () => {
    assert.equal(aantal, 3);
    assert.equal(producten.length, 3);
    for (const p of producten) assert.ok(p.titel && p.gemeente && p.url);
  });

  it("tells a current, an outdated and a missing UPL link apart", () => {
    assert.deepEqual(producten.map((p) => uplStatus(p, bekend)).sort(), ["actueel", "geen", "verouderd"]);
    assert.equal(vanProduct(producten, "http://standaarden.overheid.nl/owms/terms/parkeervergunning").length, 1);
  });

  it("finds descriptions without a UPL link on their title", () => {
    const hits = opTitel(producten, "parkeervergunning");
    assert.ok(hits.length >= 1);
    assert.ok(hits.every((p) => !p.upl && /parkeervergunning/i.test(p.titel)));
    assert.equal(opTitel(producten, "paspoort").length, 0);
  });

  it("asks for all products of one gemeente, without anything of ours in the request", () => {
    const u = new URL(catalogusUrl("Den Helder"));
    assert.equal(u.hostname, "zoekdienst.overheid.nl");
    assert.equal(u.searchParams.get("query"), 'overheid.authority="Den Helder"');
    assert.equal(u.searchParams.get("x-connection"), "sc");
  });
});

describe("dienstenmodule: a modelvoorstel", () => {
  it("groups the differences as the MCP tool does", () => {
    const g = verschilGroepen({
      telling: { nieuw: 1, gewijzigd: 1, main: 1 },
      verschillen: [
        { soort: "element", elementType: "Activiteit", profielId: "bpmn", id: "a", naam: "Aanvraag toetsen", status: "nieuw", inScope: true },
        { soort: "element", id: "b", status: "gewijzigd", inScope: false, velden: ["naam"] },
        { soort: "diagram", id: "c", naam: "Wetsartikelen", status: "main" },
      ],
    });
    assert.deepEqual(g.inMap.map((x) => x.naam), ["Aanvraag toetsen"]);
    assert.deepEqual(g.buitenMap.map((x) => [x.naam, x.velden]), [["b", ["naam"]]]);
    assert.deepEqual(g.opMain.map((x) => x.sleutel), ["diagram::c"]);
  });

  it("builds the Studio deep link with only the parts given", () => {
    assert.equal(studioLink({}, "https://s/studio"), "https://s/studio");
    assert.equal(studioLink({ project: "p", element: "e" }, "https://s/studio"), "https://s/studio?project=p&element=e");
  });

  it("reads with the site's account and says plainly when it may not", async () => {
    const calls: { url: string; auth: string | null }[] = [];
    const f = (async (url: string | URL, init?: RequestInit) => {
      calls.push({ url: String(url), auth: new Headers(init?.headers).get("authorization") });
      return String(url).endsWith("/vergelijk")
        ? Response.json({ error: "x" }, { status: 403 })
        : new Response("<svg/>", { headers: { "x-omnium-achterstand": "3" } });
    }) as typeof fetch;
    const l = new StudioLezer({ baseUrl: "https://api", token: "geheim", fetch: f });
    assert.deepEqual(await l.diagramSvg("p-1", "bpmn", "d 1"), { svg: "<svg/>", achterstand: 3 });
    assert.equal(calls[0]!.url, "https://api/api/studio/projecten/p-1/diagram.svg?profiel=bpmn&diagram=d+1");
    assert.equal(calls[0]!.auth, "Bearer geheim");
    await assert.rejects(l.vergelijk("p-1"), (e: unknown) => e instanceof VoorstelFout && e.status === 403 && /mag dit project/.test(e.message));
    await assert.rejects(l.views("../x"), VoorstelFout);
  });

  const modellen: Profielen = {
    dmnDrd05: {
      elements: {
        mcp_vergunning_toekennen: {
          id: "mcp_vergunning_toekennen",
          naam: "Vergunning toekennen",
          elementType: "decision",
          data: {
            beschrijving: "Testinhoud: de regels zijn verzonnen.",
            vraag: "Krijgt de aanvrager een vergunning?",
            beslistabel: { hitPolicy: "FIRST", inputs: [{ id: "i1", label: "Ingezetene" }], outputs: [{ id: "o1", label: "Toekennen" }], rules: [{ id: "r1", inputEntries: { i1: "true" }, outputEntries: { o1: "\"ja\"" } }] },
          },
        },
        invoer: { id: "invoer", naam: "Ingezetene van de zone", elementType: "inputData" },
        pijl: { id: "pijl", elementType: "informationRequirement", source: "invoer", target: "mcp_vergunning_toekennen" },
      },
      diagrams: { mcp_diagram_x: { id: "mcp_diagram_x", naam: "Toekennen", nodes: [{ elementId: "invoer" }, { elementId: "mcp_vergunning_toekennen" }, { elementId: "pijl" }] } },
    },
  };

  it("names an arrow after its two ends, and an element by its name", () => {
    assert.equal(elementLabel(modellen, "dmnDrd05", "pijl"), "Ingezetene van de zone → Vergunning toekennen");
    assert.equal(elementLabel(modellen, null, "invoer"), "Ingezetene van de zone");
    assert.equal(elementLabel(modellen, "dmnDrd05", "weg-id", "Oude naam"), "Oude naam");
  });

  it("reads descriptions and the elements of one diagram, without arrows", () => {
    assert.equal(beschrijvingVan(modellen.dmnDrd05!.elements!.mcp_vergunning_toekennen), "Testinhoud: de regels zijn verzonnen.");
    assert.equal(beschrijvingVan(modellen.dmnDrd05!.elements!.invoer), undefined);
    assert.deepEqual(elementenInDiagram(modellen.dmnDrd05, "dmnDrd05::mcp_diagram_x").map((e) => e.id), ["invoer", "mcp_vergunning_toekennen"]);
  });

  it("finds the decision table in a materialised profile", () => {
    const [t] = fromBron({ profielen: modellen });
    assert.equal(t!.id, "mcp_vergunning_toekennen");
    assert.deepEqual(t!.rules.map((r) => [r.in, r.out]), [[["true"], ["\"ja\""]]]);
  });

  it("reads with the read account only, never the writer", () => {
    const oud = { ...process.env };
    try {
      process.env.OMNIUM_REGISTER_URL = "https://api/";
      delete process.env.OMNIUM_STUDIO_TOKEN;
      delete process.env.OMNIUM_REGISTER_TOKEN;
      process.env.OMNIUM_SCHRIJF_TOKEN = "schrijver";
      assert.equal(leesConfigFromEnv(), null);
      process.env.OMNIUM_REGISTER_TOKEN = "lezer";
      assert.deepEqual(leesConfigFromEnv(), { baseUrl: "https://api", token: "lezer" });
    } finally {
      process.env = oud;
    }
  });

  it("lists the diagrams of the snapshot and of the replayed profiles, once each", () => {
    const w = alleWeergaven([{ id: "dmnDrd05::mcp_diagram_x", naam: "oud", profiel: "dmnDrd05" }, { id: "wet", naam: "Wetsartikelen", profiel: "uml" }], modellen);
    assert.deepEqual(w.map((x) => [x.profiel, x.naam]), [["dmnDrd05", "Toekennen"], ["uml", "Wetsartikelen"]]);
    assert.equal(diagramSleutel(modellen.dmnDrd05, "dmnDrd05::mcp_diagram_x"), "mcp_diagram_x");
    assert.equal(diagramSleutel(modellen.dmnDrd05, "bestaat-niet"), undefined);
  });

  it("draws from the replayed model without a token, and falls back to the snapshot", async () => {
    const calls: { url: string; method: string; auth: string | null; body?: string }[] = [];
    let renderOk = true;
    const f = (async (url: string | URL, init?: RequestInit) => {
      const u = String(url);
      calls.push({ url: u, method: init?.method ?? "GET", auth: new Headers(init?.headers).get("authorization"), body: init?.body as string | undefined });
      if (u.endsWith("/model/dmnDrd05")) return Response.json(modellen.dmnDrd05);
      if (u.endsWith("/api/render/svg")) return renderOk ? new Response("<svg>actueel</svg>") : new Response("", { status: 502 });
      return new Response("<svg>snapshot</svg>", { headers: { "x-omnium-achterstand": "2" } });
    }) as typeof fetch;
    const l = new StudioLezer({ baseUrl: "https://api", token: "lezer", fetch: f });
    assert.deepEqual(await l.diagramActueel("p-1", "dmnDrd05", "dmnDrd05::mcp_diagram_x"), { svg: "<svg>actueel</svg>", bron: "model", achterstand: 0 });
    const render = calls.find((c) => c.url.endsWith("/api/render/svg"))!;
    assert.equal(render.method, "POST");
    assert.equal(render.auth, null, "the public render route gets no token");
    const body = JSON.parse(render.body!);
    assert.equal(body.taal, "studio");
    assert.equal(body.diagram, "mcp_diagram_x");
    assert.ok(body.model.profielen.dmnDrd05.elements.mcp_vergunning_toekennen);
    assert.equal(calls.find((c) => c.url.endsWith("/model/dmnDrd05"))!.auth, "Bearer lezer");
    renderOk = false;
    assert.deepEqual(await l.diagramActueel("p-1", "dmnDrd05", "mcp_diagram_x"), { svg: "<svg>snapshot</svg>", bron: "snapshot", achterstand: 2 });
  });

  describe("where a rule comes from (kruisverbanden)", () => {
    const wet: Profielen = {
      archimate05: {
        elements: {
          art_1: { id: "art_1", naam: "Wet art. 1", elementType: "constraint", data: { url: "https://wetten.overheid.nl/jci1.3:c:BWBR0000001&artikel=1" } },
          art_2: { id: "art_2", naam: "Wet art. 2", elementType: "constraint", data: { url: "javascript:alert(1)" } },
        },
      },
    };
    const id = (regel: string, art: string) => `dmnDrd05::besluit#regel:${regel}##archimate05::${art}`;

    it("reads an end with and without a part", () => {
      assert.deepEqual(leesUiteinde("dmnDrd05::besluit#regel:rule_1"), { profielId: "dmnDrd05", elementId: "besluit", deel: { soort: "regel", id: "rule_1" } });
      assert.deepEqual(leesUiteinde("archimate05::art_1"), { profielId: "archimate05", elementId: "art_1" });
      assert.equal(leesUiteinde("zonder-profiel"), undefined);
    });

    it("takes the snapshot's links, adds the branch's own, drops removed ones and ignores changes only on the parent", () => {
      const snapshot = [
        { id: "k1", rij: { profielId: "dmnDrd05", elementId: "besluit", deel: { soort: "regel", id: "r1" } }, kolom: { profielId: "archimate05", elementId: "art_1" }, soort: "komt voort uit" },
        { id: "k2", rij: { profielId: "dmnDrd05", elementId: "besluit", deel: { soort: "regel", id: "r3" } }, kolom: { profielId: "archimate05", elementId: "art_1" }, soort: "komt voort uit" },
      ];
      const vs = huidigeVerbanden(snapshot, {
        verschillen: [
          { soort: "kruisverband", id: id("r2", "art_2"), naam: "komt voort uit", van: "Besluit (regel 2)", naar: "Wet art. 2", status: "nieuw" },
          { soort: "kruisverband", id: id("r3", "art_1"), naam: "komt voort uit", status: "weg" },
          { soort: "kruisverband", id: id("r4", "art_1"), naam: "komt voort uit", status: "main" },
        ],
      });
      assert.deepEqual(vs.map((v) => v.a.deel?.id).sort(), ["r1", "r2"]);
      assert.deepEqual(verbandProfielen(vs).sort(), ["archimate05", "dmnDrd05"]);
      const h = herkomstPerRegel(vs, wet).get("besluit")!;
      assert.deepEqual(h.get("r1"), [{ profielId: "archimate05", elementId: "art_1", naam: "Wet art. 1", soort: "komt voort uit", url: "https://wetten.overheid.nl/jci1.3:c:BWBR0000001&artikel=1" }]);
      // Only http(s) becomes a link.
      assert.equal(h.get("r2")![0]!.url, undefined);
      assert.equal(h.get("r2")![0]!.status, "nieuw");
      assert.equal(h.has("r3"), false);
    });

    it("falls back to the name vergelijk gives when the article's profile was not read", () => {
      const vs = huidigeVerbanden([], { verschillen: [{ soort: "kruisverband", id: id("r1", "art_9"), naam: "komt voort uit", van: "Besluit", naar: "Wet art. 9", status: "nieuw" }] });
      assert.equal(herkomstPerRegel(vs, {}).get("besluit")!.get("r1")![0]!.naam, "Wet art. 9");
    });

    it("names arrows and kruisverbanden in the differences, and counts changed rules", () => {
      const r = { sleutel: "s", soort: "kruisverband", profielId: null, id: id("r1", "art_1"), naam: "komt voort uit", status: "nieuw", van: "Besluit (regel 1)", naar: "Wet art. 1" };
      assert.equal(verschilNaam(r, {}), "Besluit (regel 1) komt voort uit Wet art. 1");
      assert.equal(verschilNaam({ ...r, soort: "element", naam: "", van: "invoer", naar: "besluit" }, {}), "invoer → besluit");
      assert.equal(verschilNaam({ ...r, soort: "element", naam: "", id: "pijl", van: undefined, naar: undefined, profielId: "dmnDrd05" }, modellen), "Ingezetene van de zone → Vergunning toekennen");
      assert.equal(regelsTekst({ nieuw: 4, gewijzigd: 0, weg: 1 }), "regels: 4 nieuw, 1 verwijderd");
      assert.equal(regelsTekst({ nieuw: 0 }), undefined);
      assert.equal(regelsTekst(undefined), undefined);
    });

    it("draws the references of a decision's rules as knowledge sources beside the diagram", () => {
      const drd = {
        elements: {
          besluit: { id: "besluit", naam: "Besluit", elementType: "decision", data: { beslistabel: { rules: [{ id: "r1" }, { id: "r2" }, { id: "r3" }] } } },
          invoer: { id: "invoer", naam: "Invoer", elementType: "inputData" },
        },
        diagrams: {
          d1: { id: "d1", nodes: [ { elementId: "besluit", position: { x: 300, y: 60 }, size: { width: 160, height: 70 } }, { elementId: "invoer", position: { x: 60, y: 260 }, size: { width: 160, height: 70 } } ] },
        },
      };
      const vs = huidigeVerbanden(
        [1, 3].map((n) => ({ rij: { profielId: "dmnDrd05", elementId: "besluit", deel: { soort: "regel", id: `r${n}` } }, kolom: { profielId: "archimate05", elementId: "art_1" }, soort: "komt voort uit" })),
        { verschillen: [{ soort: "kruisverband", id: id("weg", "art_2"), naam: "komt voort uit", status: "nieuw" }] }
      );
      const { profiel, aantal } = metVerwijzingen(drd, "d1", herkomstPerRegel(vs, wet));
      // One source per article; the reference to a rule no longer in the table is left out.
      assert.equal(aantal, 1);
      const ks = profiel.elements!["imprint-verwijzing-1"]!;
      assert.equal(ks.naam, "Wet art. 1 (regels 1, 3)");
      assert.equal(ks.elementType, "knowledgeSource");
      assert.deepEqual(profiel.elements!["imprint-verwijzing-1-lijn"], { id: "imprint-verwijzing-1-lijn", naam: "", elementType: "authReq", source: "imprint-verwijzing-1", target: "besluit", data: {} });
      const node = profiel.diagrams!.d1!.nodes!.at(-1)!;
      assert.deepEqual(node.position, { x: 580, y: 60 });
      // The model read is left alone.
      assert.equal(drd.diagrams.d1.nodes.length, 2);
      assert.equal("imprint-verwijzing-1" in drd.elements, false);
      assert.equal(metVerwijzingen(drd, "d1", new Map()).aantal, 0);
      assert.equal(metVerwijzingen(drd, "onbekend", herkomstPerRegel(vs, wet)).aantal, 0);
    });

    it("reads the snapshot's kruisverbanden with the read account", async () => {
      const f = (async (url: string | URL) =>
        String(url).endsWith("/projecten/p-1") ? Response.json({ inhoud: { kruisverbanden: [{ id: "k" }] } }) : Response.json({ inhoud: {} })) as typeof fetch;
      const l = new StudioLezer({ baseUrl: "https://api", token: "lezer", fetch: f });
      assert.deepEqual(await l.kruisverbanden("p-1"), [{ id: "k" }]);
      assert.deepEqual(await l.kruisverbanden("p-2"), []);
    });
  });
});
