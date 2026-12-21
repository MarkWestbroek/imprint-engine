/**
 * A modelvoorstel of the dienstenmodule (Fundament docs/ai-modelvoorstel-uit-pdc.md §5): a
 * branch of a Studio project, shown read-only. Three Studio routes, all GET:
 *
 *   /api/studio/projecten/:id/views.json    the diagrams of the branch, and how current its snapshot is
 *   /api/studio/projecten/:id/diagram.svg   one diagram as SVG (?profiel=&diagram=), drawn from the snapshot
 *   /api/studio/projecten/:id/vergelijk     the branch against its parent (needs read access on both)
 *
 *   /api/studio/projecten/:id/model/:p      one profile, replayed on the server (current)
 *   POST /api/render/svg                    draws what the caller sends (public: reads no data)
 *
 * diagram.svg and views.json come from the server's snapshot, which can lag behind the ops log
 * (a diagram made since is missing there, 404). So a diagram is drawn from the replayed model
 * through /api/render/svg, and the list of diagrams also takes the diagrams of the replayed
 * profiles. Only when replaying fails does the page fall back to the snapshot, and says so.
 * Merging stays with the modeller in the Studio (Mark's decision): nothing here writes.
 *
 * The account: the site's reader (inrichting.imprint, role lezer): OMNIUM_STUDIO_TOKEN, else the
 * register's read token OMNIUM_REGISTER_TOKEN (same account). Never the writer account: these
 * pages only read. Studio projects are private, so the reader needs `lezen` on the branch and on
 * its parent project (a branch copies its parent's access when it is made). Server only: the
 * token never reaches the browser.
 */

export const STUDIO_URL = "https://omnium.fundament.common-ground-lab.nl/viz/react/studio";

export type LeesConfig = { baseUrl: string; token: string; fetch?: typeof fetch };

/** The read account from the environment; null when the site has none. */
export function leesConfigFromEnv(): LeesConfig | null {
  const baseUrl = process.env.OMNIUM_REGISTER_URL;
  const token = process.env.OMNIUM_STUDIO_TOKEN || process.env.OMNIUM_REGISTER_TOKEN;
  return baseUrl && token ? { baseUrl: baseUrl.replace(/\/+$/, ""), token } : null;
}

/** A diagram of the branch, as views.json lists it. */
export type Weergave = { id: string; naam: string; profiel: string };

export type Views = {
  naam: string;
  versie?: number;
  bijgewerkt?: string;
  tot_volgnummer?: number;
  laatste_volgnummer?: number;
  weergaven: Weergave[];
};

/** One difference as the Studio's vergelijk gives it. */
export type Verschil = {
  sleutel?: string;
  soort: string;
  elementType?: string;
  profielId?: string | null;
  id: string;
  naam?: string;
  /** nieuw, gewijzigd, weg, conflict; "main" = only changed on the parent. */
  status: string;
  velden?: string[];
  inScope?: boolean;
  /** An arrow or a kruisverband: the names of its two ends (studio 0.68). */
  van?: string;
  naar?: string;
  /** A decision table: how many rules are new, changed or gone (studio 0.68). */
  regels?: { nieuw?: number; gewijzigd?: number; weg?: number };
};

export type Vergelijking = {
  verschillen?: Verschil[];
  telling?: Record<string, number>;
  meldingen?: unknown[];
  main?: { laatsteVolgnummer?: number };
  tak?: { laatsteVolgnummer?: number };
};

/** A failed read, with what the page should say. */
export class VoorstelFout extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly reden?: string
  ) {
    super(message);
  }
}

const ID = /^[A-Za-z0-9_-]{1,80}$/;
const RENDER_MAX = 5 << 20;

export class StudioLezer {
  constructor(private readonly cfg: LeesConfig) {}

  private async get(pad: string, accept: string): Promise<Response> {
    const res = await (this.cfg.fetch ?? fetch)(`${this.cfg.baseUrl}/api/studio${pad}`, {
      headers: { authorization: `Bearer ${this.cfg.token}`, accept },
      cache: "no-store",
      signal: AbortSignal.timeout(95_000),
    });
    if (res.ok) return res;
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const reden = typeof body.reden === "string" ? body.reden : undefined;
    const melding =
      res.status === 401 || res.status === 403
        ? "Het account van de site mag dit project (of het hoofdproject) niet lezen."
        : res.status === 404 && reden === "geen_branch"
          ? "Dit project is geen branch; er is geen hoofdproject om mee te vergelijken."
          : res.status === 404 && reden === "ouder_weg"
            ? "Het hoofdproject van deze branch bestaat niet meer."
            : res.status === 404
              ? "Project niet gevonden."
              : reden === "sidecar"
                ? "De tekenservice van Omnium is niet bereikbaar."
                : `De Studio antwoordt ${res.status}${typeof body.error === "string" ? `: ${body.error}` : typeof body.detail === "string" ? `: ${body.detail}` : ""}.`;
    throw new VoorstelFout(melding, res.status, reden);
  }

  views = async (project: string): Promise<Views> => {
    if (!ID.test(project)) throw new VoorstelFout("Ongeldig project-id.");
    return (await (await this.get(`/projecten/${project}/views.json`, "application/json")).json()) as Views;
  };

  vergelijk = async (project: string): Promise<Vergelijking> => {
    if (!ID.test(project)) throw new VoorstelFout("Ongeldig project-id.");
    return (await (await this.get(`/projecten/${project}/vergelijk`, "application/json")).json()) as Vergelijking;
  };

  /** The materialised profile (replayed on the server, so current): its elements and diagrams. */
  model = async (project: string, profiel: string): Promise<Profiel> => {
    if (!ID.test(project)) throw new VoorstelFout("Ongeldig project-id.");
    return (await (await this.get(`/projecten/${project}/model/${encodeURIComponent(profiel)}`, "application/json")).json()) as Profiel;
  };

  /**
   * The kruisverbanden of the stored snapshot (GET /projecten/:id, inhoud.kruisverbanden). The
   * replayed profiles do not carry them; what changed since comes from vergelijk.
   */
  kruisverbanden = async (project: string): Promise<Kruisverband[]> => {
    if (!ID.test(project)) throw new VoorstelFout("Ongeldig project-id.");
    const p = (await (await this.get(`/projecten/${project}`, "application/json")).json()) as { inhoud?: { kruisverbanden?: unknown } };
    return Array.isArray(p.inhoud?.kruisverbanden) ? (p.inhoud!.kruisverbanden as Kruisverband[]) : [];
  };

  /**
   * Draw one diagram of a replayed profile (POST /api/render/svg, public: it draws only what is
   * sent, so no token goes along). At most 5 MB per request.
   */
  renderSvg = async (profielId: string, diagram: string, prof: Profiel, naam = "voorstel"): Promise<string> => {
    const body = JSON.stringify({
      taal: "studio",
      profiel: profielId,
      diagram: diagramSleutel(prof, diagram) ?? diagram,
      model: { project: { naam }, profielen: { [profielId]: { elements: prof.elements ?? {}, diagrams: prof.diagrams ?? {} } } },
    });
    if (body.length > RENDER_MAX) throw new VoorstelFout("Het model is te groot om in één keer te tekenen.");
    const res = await (this.cfg.fetch ?? fetch)(`${this.cfg.baseUrl}/api/render/svg`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "image/svg+xml" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw new VoorstelFout(`Tekenen mislukte (${res.status}).`, res.status);
    return res.text();
  };

  /**
   * Where the rules of the decisions come from (the kruisverbanden as they are in the branch now),
   * with the names and links of the other ends. Empty when that cannot be read: the diagram is
   * then drawn without them.
   */
  herkomst = async (project: string, profielId: string, prof: Profiel): Promise<Map<string, Map<string, Herkomst[]>>> => {
    try {
      const [opgeslagen, vergelijking] = await Promise.allSettled([this.kruisverbanden(project), this.vergelijk(project)]);
      const vs = huidigeVerbanden(opgeslagen.status === "fulfilled" ? opgeslagen.value : [], vergelijking.status === "fulfilled" ? vergelijking.value : undefined);
      if (!vs.length) return new Map();
      const modellen: Profielen = { [profielId]: prof };
      const anderen = verbandProfielen(vs).filter((p) => p !== profielId);
      const gelezen = await Promise.allSettled(anderen.map((p) => this.model(project, p)));
      gelezen.forEach((r, i) => {
        if (r.status === "fulfilled") modellen[anderen[i]!] = r.value;
      });
      return herkomstPerRegel(vs, modellen);
    } catch {
      return new Map();
    }
  };

  /**
   * A diagram from the current state (model + render); from the snapshot when that fails. A
   * decision diagram gets the references of its rules as knowledge sources (see metVerwijzingen).
   */
  diagramActueel = async (project: string, profielId: string, diagram: string): Promise<{ svg: string; bron: "model" | "snapshot"; achterstand: number; verwijzingen?: number }> => {
    try {
      const prof = await this.model(project, profielId);
      if (!diagramSleutel(prof, diagram)) throw new VoorstelFout("Dit diagram staat niet in het nagespeelde model.");
      if (elementenInDiagram(prof, diagram).some((e) => e.elementType === "decision")) {
        const { profiel, aantal } = metVerwijzingen(prof, diagram, await this.herkomst(project, profielId, prof));
        if (aantal) return { svg: await this.renderSvg(profielId, diagram, profiel), bron: "model", achterstand: 0, verwijzingen: aantal };
      }
      return { svg: await this.renderSvg(profielId, diagram, prof), bron: "model", achterstand: 0 };
    } catch {
      const { svg, achterstand } = await this.diagramSvg(project, profielId, diagram);
      return { svg, bron: "snapshot", achterstand };
    }
  };

  /** One diagram as SVG text, and how many ops the drawing runs behind. */
  diagramSvg = async (project: string, profiel: string, diagram: string): Promise<{ svg: string; achterstand: number }> => {
    if (!ID.test(project)) throw new VoorstelFout("Ongeldig project-id.");
    const q = new URLSearchParams({ profiel, diagram });
    const res = await this.get(`/projecten/${project}/diagram.svg?${q}`, "image/svg+xml");
    return { svg: await res.text(), achterstand: Number(res.headers.get("x-omnium-achterstand") ?? 0) || 0 };
  };
}

/** An element of a Studio profile; a relation (an arrow) has a source and a target. */
export type ModelElement = {
  id?: string;
  naam?: string;
  elementType?: string;
  type?: string;
  source?: string | { id?: string };
  target?: string | { id?: string };
  data?: Record<string, unknown>;
};
export type Profiel = {
  elements?: Record<string, ModelElement>;
  diagrams?: Record<
    string,
    { id?: string; naam?: string; nodes?: { elementId?: string; id?: string; position?: { x: number; y: number }; size?: { width: number; height: number } }[] }
  >;
  laatsteVolgnummer?: number;
};
/** The profiles read so far, by profile id. */
export type Profielen = Record<string, Profiel>;

const eind = (e: ModelElement["source"]) => (typeof e === "string" ? e : e?.id);

/** An element by id: in its own profile first, else in any. */
export function vindElement(p: Profielen, profielId: string | null | undefined, id: string): ModelElement | undefined {
  const eigen = profielId ? p[profielId]?.elements : undefined;
  const direct = eigen?.[id] ?? Object.values(eigen ?? {}).find((e) => e.id === id);
  if (direct) return direct;
  for (const prof of Object.values(p)) {
    const e = prof.elements?.[id] ?? Object.values(prof.elements ?? {}).find((x) => x.id === id);
    if (e) return e;
  }
  return undefined;
}

/** What to call an element: an arrow is "A → B" from the names of its ends; else its name; else its id. */
export function elementLabel(p: Profielen, profielId: string | null | undefined, id: string, fallback?: string): string {
  const el = vindElement(p, profielId, id);
  const naamVan = (x: string | undefined) => (x ? (vindElement(p, profielId, x)?.naam || x) : "?");
  if (el && (el.source || el.target)) return `${naamVan(eind(el.source))} → ${naamVan(eind(el.target))}`;
  return el?.naam || fallback || id;
}

/** The description of an element (where the agent will put its assumptions). */
export function beschrijvingVan(el: ModelElement | undefined): string | undefined {
  const d = el?.data ?? {};
  for (const k of ["beschrijving", "omschrijving", "toelichting"]) {
    const v = d[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

/** A diagram id without a "profiel::" prefix. */
const kortId = (id: string) => (id.includes("::") ? id.slice(id.lastIndexOf("::") + 2) : id);

/** The key under which a diagram is stored in a profile (by key, by its id, with or without prefix). */
export function diagramSleutel(prof: Profiel | undefined, diagram: string): string | undefined {
  const ds = prof?.diagrams ?? {};
  const k = kortId(diagram);
  if (ds[diagram]) return diagram;
  if (ds[k]) return k;
  return Object.entries(ds).find(([, d]) => d.id === diagram || d.id === k)?.[0];
}

/**
 * All diagrams of the branch: those in views.json (the snapshot) and those of the replayed
 * profiles (current, also the ones made since). One per profile and id; the model's name wins.
 */
export function alleWeergaven(snapshot: Weergave[], modellen: Profielen): Weergave[] {
  const uit = new Map<string, Weergave>();
  for (const w of snapshot) uit.set(`${w.profiel}::${kortId(w.id)}`, w);
  for (const [profiel, prof] of Object.entries(modellen)) {
    for (const [sleutel, d] of Object.entries(prof.diagrams ?? {})) {
      const id = d.id || sleutel;
      const k = `${profiel}::${kortId(id)}`;
      uit.set(k, { id: uit.get(k)?.id ?? id, naam: d.naam || uit.get(k)?.naam || id, profiel });
    }
  }
  return [...uit.values()].sort((a, b) => a.profiel.localeCompare(b.profiel) || a.naam.localeCompare(b.naam, "nl"));
}

/** The elements drawn in one diagram of a profile, without the arrows, in drawing order. */
export function elementenInDiagram(prof: Profiel | undefined, diagram: string): ModelElement[] {
  const sleutel = diagramSleutel(prof, diagram);
  const d = sleutel ? prof?.diagrams?.[sleutel] : undefined;
  const ids = (d?.nodes ?? []).map((n) => n.elementId || n.id).filter((x): x is string => Boolean(x));
  const uit: ModelElement[] = [];
  for (const id of new Set(ids)) {
    const el = prof?.elements?.[id] ?? Object.values(prof?.elements ?? {}).find((e) => e.id === id);
    if (el && !el.source && !el.target) uit.push(el);
  }
  return uit;
}

export type VerschilRegel = {
  sleutel: string;
  soort: string;
  type?: string;
  profielId: string | null;
  id: string;
  naam: string;
  status: string;
  velden?: string[];
  van?: string;
  naar?: string;
  regels?: Verschil["regels"];
};

/**
 * The differences in three groups, as Omnium's MCP tool does (vergelijkOverzicht): in the
 * branched map (new, changed, gone, conflict), outside the map (merging would ask a separate
 * choice there), and only changed on the parent (comes along when updating).
 */
export function verschilGroepen(v: Vergelijking): { telling: Record<string, number>; inMap: VerschilRegel[]; buitenMap: VerschilRegel[]; opMain: VerschilRegel[] } {
  const kort = (x: Verschil): VerschilRegel => ({
    sleutel: x.sleutel || `${x.soort}:${x.profielId ?? ""}:${x.id}`,
    soort: x.soort,
    ...(x.elementType ? { type: x.elementType } : {}),
    profielId: x.profielId ?? null,
    id: x.id,
    naam: x.naam || x.id,
    status: x.status,
    ...(x.velden?.length ? { velden: x.velden } : {}),
    ...(x.van ? { van: x.van } : {}),
    ...(x.naar ? { naar: x.naar } : {}),
    ...(x.regels ? { regels: x.regels } : {}),
  });
  const alle = Array.isArray(v.verschillen) ? v.verschillen : [];
  return {
    telling: v.telling ?? {},
    inMap: alle.filter((x) => x.status !== "main" && x.inScope).map(kort),
    buitenMap: alle.filter((x) => x.status !== "main" && !x.inScope).map(kort),
    opMain: alle.filter((x) => x.status === "main").map(kort),
  };
}

/**
 * What to call a difference: a kruisverband "A komt voort uit B", an arrow "naam: A → B" (with the
 * names the Studio gives since 0.68, else from the models), anything else by its name.
 */
export function verschilNaam(r: VerschilRegel, modellen: Profielen): string {
  if (r.van && r.naar) return r.soort === "kruisverband" ? `${r.van} ${r.naam !== r.id ? r.naam : "→"} ${r.naar}` : `${r.naam && r.naam !== r.id ? `${r.naam}: ` : ""}${r.van} → ${r.naar}`;
  return elementLabel(modellen, r.profielId, r.id, r.naam);
}

/** "4 regels nieuw, 1 gewijzigd" for a decision table; undefined when nothing is counted. */
export function regelsTekst(regels: Verschil["regels"]): string | undefined {
  const delen = (["nieuw", "gewijzigd", "weg"] as const).filter((k) => (regels?.[k] ?? 0) > 0).map((k) => `${regels![k]} ${k === "weg" ? "verwijderd" : k}`);
  return delen.length ? `regels: ${delen.join(", ")}` : undefined;
}

// ── Kruisverbanden: where a rule comes from ────────────────────────────────────────────────

/** One end of a kruisverband: an element, optionally a part of it (a rule or a column of a decision table). */
export type Uiteinde = { profielId: string; elementId: string; deel?: { soort: string; id: string; naam?: string } };
/** A kruisverband as the Studio stores it. */
export type Kruisverband = { id?: string; rij?: Uiteinde; kolom?: Uiteinde; soort?: string; omgekeerd?: boolean };
/** A kruisverband with both ends; `hint` the names vergelijk gives, for an element no model was read for. */
export type Verband = { a: Uiteinde; b: Uiteinde; soort: string; hint?: [string | undefined, string | undefined]; status?: string };
/** What a rule comes from: the element at the other end, e.g. a law article, with its link. */
export type Herkomst = { profielId: string; elementId: string; naam: string; url?: string; soort: string; status?: string };

/** "profiel::element" or "profiel::element#regel:rule_1" as an end; undefined when it does not parse. */
export function leesUiteinde(s: string): Uiteinde | undefined {
  const i = s.indexOf("::");
  if (i <= 0) return undefined;
  const rest = s.slice(i + 2);
  const j = rest.indexOf("#");
  const elementId = j < 0 ? rest : rest.slice(0, j);
  if (!elementId) return undefined;
  const uit: Uiteinde = { profielId: s.slice(0, i), elementId };
  if (j >= 0) {
    const d = rest.slice(j + 1);
    const k = d.indexOf(":");
    if (k > 0) uit.deel = { soort: d.slice(0, k), id: d.slice(k + 1) };
  }
  return uit;
}

const uiteindeSleutel = (u: Uiteinde) => `${u.profielId}::${u.elementId}${u.deel ? `#${u.deel.soort}:${u.deel.id}` : ""}`;
const verbandSleutel = (a: Uiteinde, b: Uiteinde) => [uiteindeSleutel(a), uiteindeSleutel(b)].sort().join("##");

/**
 * The kruisverbanden of the branch as it is now: those of the stored snapshot, plus what vergelijk
 * says the branch adds or changes, minus what it removes. Only-on-the-parent changes do not count:
 * they are not in the branch yet.
 */
export function huidigeVerbanden(snapshot: Kruisverband[], v: Vergelijking | undefined): Verband[] {
  const uit = new Map<string, Verband>();
  for (const l of snapshot) {
    if (!l?.rij?.elementId || !l.kolom?.elementId) continue;
    uit.set(verbandSleutel(l.rij, l.kolom), { a: l.rij, b: l.kolom, soort: l.soort || "verband" });
  }
  for (const x of v?.verschillen ?? []) {
    if (x.soort !== "kruisverband" || x.status === "main") continue;
    const [pa, pb, ...meer] = x.id.split("##");
    const a = pa ? leesUiteinde(pa) : undefined;
    const b = pb ? leesUiteinde(pb) : undefined;
    if (!a || !b || meer.length) continue;
    const k = verbandSleutel(a, b);
    if (x.status === "weg") uit.delete(k);
    else uit.set(k, { a, b, soort: x.naam || uit.get(k)?.soort || "verband", hint: [x.van, x.naar], status: x.status });
  }
  return [...uit.values()];
}

/** The profiles the ends of these kruisverbanden live in (to read names and links from). */
export const verbandProfielen = (vs: Verband[]): string[] => [...new Set(vs.flatMap((v) => [v.a.profielId, v.b.profielId]))];

/**
 * Per decision (element id) and rule id: what the rule comes from. A rule linked to nothing has no
 * entry; the page says so.
 */
export function herkomstPerRegel(vs: Verband[], modellen: Profielen): Map<string, Map<string, Herkomst[]>> {
  const uit = new Map<string, Map<string, Herkomst[]>>();
  for (const v of vs) {
    for (const [regel, ander, hint] of [
      [v.a, v.b, v.hint?.[1]],
      [v.b, v.a, v.hint?.[0]],
    ] as const) {
      if (regel.deel?.soort !== "regel") continue;
      const el = vindElement(modellen, ander.profielId, ander.elementId);
      const url = typeof el?.data?.url === "string" && /^https?:\/\//.test(el.data.url) ? el.data.url : undefined;
      const h: Herkomst = { profielId: ander.profielId, elementId: ander.elementId, naam: el?.naam || hint || ander.elementId, soort: v.soort, ...(url ? { url } : {}), ...(v.status ? { status: v.status } : {}) };
      const perRegel = uit.get(regel.elementId) ?? new Map<string, Herkomst[]>();
      perRegel.set(regel.deel.id, [...(perRegel.get(regel.deel.id) ?? []), h]);
      uit.set(regel.elementId, perRegel);
    }
  }
  return uit;
}

const KS_BREED = 200;
const KS_HOOG = 70;

/**
 * A copy of a decision diagram with the references of its rules drawn in, the DMN way: per decision
 * and referenced element (e.g. a law article) one knowledge source, named after it with the rules
 * that refer to it ("Gemeentewet art. 225 (regels 1, 3)"), joined to the decision by an authority
 * requirement (dashed, with a dot). They are placed in a column to the right of the diagram. Only
 * for drawing: these elements are not in the model, and the copy is never written back.
 */
export function metVerwijzingen(prof: Profiel, diagram: string, herkomst: Map<string, Map<string, Herkomst[]>>): { profiel: Profiel; aantal: number } {
  const sleutel = diagramSleutel(prof, diagram);
  const d = sleutel ? prof.diagrams?.[sleutel] : undefined;
  if (!sleutel || !d) return { profiel: prof, aantal: 0 };
  const nodes = d.nodes ?? [];
  const elements = { ...(prof.elements ?? {}) };
  const nieuw: NonNullable<typeof d.nodes> = [];
  const rechts = Math.max(0, ...nodes.map((n) => (n.position?.x ?? 0) + (n.size?.width ?? 160)));
  const boven = Math.min(...nodes.map((n) => n.position?.y ?? 0), Infinity);
  for (const besluit of elementenInDiagram(prof, diagram)) {
    if (besluit.elementType !== "decision" || !besluit.id) continue;
    const perRegel = herkomst.get(besluit.id);
    if (!perRegel?.size) continue;
    // Rules are numbered as the table shows them; a rule no longer in the table keeps its id.
    const regels = (besluit.data?.beslistabel as { rules?: { id?: string }[] } | undefined)?.rules ?? [];
    const nummer = (id: string) => {
      const i = regels.findIndex((r) => r.id === id);
      return i >= 0 ? i + 1 : undefined;
    };
    const perBron = new Map<string, { h: Herkomst; nummers: number[] }>();
    for (const [regel, hs] of perRegel) {
      const n = nummer(regel);
      if (n === undefined) continue; // a reference to a rule that is gone: the page lists it, the drawing does not
      for (const h of hs) {
        const k = `${h.profielId}::${h.elementId}`;
        const b = perBron.get(k) ?? { h, nummers: [] };
        if (!b.nummers.includes(n)) b.nummers.push(n);
        perBron.set(k, b);
      }
    }
    for (const { h, nummers } of [...perBron.values()].sort((a, b) => Math.min(...a.nummers) - Math.min(...b.nummers))) {
      nummers.sort((a, b) => a - b);
      const i = nieuw.length;
      const ks = `imprint-verwijzing-${i + 1}`;
      elements[ks] = { id: ks, naam: `${h.naam} (regel${nummers.length > 1 ? "s" : ""} ${nummers.join(", ")})`, elementType: "knowledgeSource", data: {} };
      elements[`${ks}-lijn`] = { id: `${ks}-lijn`, naam: "", elementType: "authReq", source: ks, target: besluit.id, data: {} };
      nieuw.push({ elementId: ks, position: { x: rechts + 120, y: (Number.isFinite(boven) ? boven : 0) + i * (KS_HOOG + 30) }, size: { width: KS_BREED, height: KS_HOOG } });
    }
  }
  if (!nieuw.length) return { profiel: prof, aantal: 0 };
  return { profiel: { ...prof, elements, diagrams: { ...prof.diagrams, [sleutel]: { ...d, nodes: [...nodes, ...nieuw] } } }, aantal: nieuw.length };
}

/** The deep link into the Studio; every part optional, the host a setting (OMNIUM_STUDIO_URL). */
export function studioLink(deel: { project?: string; diagram?: string; element?: string; map?: string }, basis = process.env.OMNIUM_STUDIO_URL || STUDIO_URL): string {
  const q = new URLSearchParams();
  for (const k of ["project", "diagram", "element", "map"] as const) if (deel[k]) q.set(k, deel[k]!);
  const s = q.toString();
  return s ? `${basis}?${s}` : basis;
}
