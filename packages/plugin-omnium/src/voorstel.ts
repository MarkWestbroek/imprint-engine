/**
 * A modelvoorstel of the dienstenmodule (Fundament docs/ai-modelvoorstel-uit-pdc.md §5): a
 * branch of a Studio project, shown read-only. Three Studio routes, all GET:
 *
 *   /api/studio/projecten/:id/views.json    the diagrams of the branch, and how current its snapshot is
 *   /api/studio/projecten/:id/diagram.svg   one diagram as SVG (?profiel=&diagram=), drawn from the snapshot
 *   /api/studio/projecten/:id/vergelijk     the branch against its parent (needs read access on both)
 *
 * The drawing is made from the server's snapshot; ops after it are not in the picture yet
 * (`X-Omnium-Achterstand`, and views.json's laatste_volgnummer > tot_volgnummer). The page says so.
 * Merging stays with the modeller in the Studio (Mark's decision): nothing here writes.
 *
 * The account: OMNIUM_STUDIO_TOKEN (a reader), else the site's writer account
 * (OMNIUM_SCHRIJF_TOKEN). Studio projects are private, so that account needs read access on the
 * branch and on its parent project. Server only: the token never reaches the browser.
 */

export const STUDIO_URL = "https://omnium.fundament.common-ground-lab.nl/viz/react/studio";

export type LeesConfig = { baseUrl: string; token: string; fetch?: typeof fetch };

/** The read account from the environment; null when the site has none. */
export function leesConfigFromEnv(): LeesConfig | null {
  const baseUrl = process.env.OMNIUM_REGISTER_URL;
  const token = process.env.OMNIUM_STUDIO_TOKEN || process.env.OMNIUM_SCHRIJF_TOKEN;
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

  /** One diagram as SVG text, and how many ops the drawing runs behind. */
  diagramSvg = async (project: string, profiel: string, diagram: string): Promise<{ svg: string; achterstand: number }> => {
    if (!ID.test(project)) throw new VoorstelFout("Ongeldig project-id.");
    const q = new URLSearchParams({ profiel, diagram });
    const res = await this.get(`/projecten/${project}/diagram.svg?${q}`, "image/svg+xml");
    return { svg: await res.text(), achterstand: Number(res.headers.get("x-omnium-achterstand") ?? 0) || 0 };
  };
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
