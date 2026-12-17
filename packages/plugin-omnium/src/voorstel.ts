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

  /** A diagram from the current state (model + render); from the snapshot when that fails. */
  diagramActueel = async (project: string, profielId: string, diagram: string): Promise<{ svg: string; bron: "model" | "snapshot"; achterstand: number }> => {
    try {
      const prof = await this.model(project, profielId);
      if (!diagramSleutel(prof, diagram)) throw new VoorstelFout("Dit diagram staat niet in het nagespeelde model.");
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
  diagrams?: Record<string, { id?: string; naam?: string; nodes?: { elementId?: string; id?: string }[] }>;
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

export type VerschilRegel = { sleutel: string; soort: string; type?: string; profielId: string | null; id: string; naam: string; status: string; velden?: string[] };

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
  });
  const alle = Array.isArray(v.verschillen) ? v.verschillen : [];
  return {
    telling: v.telling ?? {},
    inMap: alle.filter((x) => x.status !== "main" && x.inScope).map(kort),
    buitenMap: alle.filter((x) => x.status !== "main" && !x.inScope).map(kort),
    opMain: alle.filter((x) => x.status === "main").map(kort),
  };
}

/** The deep link into the Studio; every part optional, the host a setting (OMNIUM_STUDIO_URL). */
export function studioLink(deel: { project?: string; diagram?: string; element?: string; map?: string }, basis = process.env.OMNIUM_STUDIO_URL || STUDIO_URL): string {
  const q = new URLSearchParams();
  for (const k of ["project", "diagram", "element", "map"] as const) if (deel[k]) q.set(k, deel[k]!);
  const s = q.toString();
  return s ? `${basis}?${s}` : basis;
}
