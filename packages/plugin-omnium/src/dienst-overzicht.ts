import { own, type Inrichting } from "./inrichting";
import { ge, relation, type FullRecord } from "./register";

/**
 * The overview e-dienst × omgeving (UX-ontwerp inrichtingsatlas, fase 1,
 * read only): per e-dienst and omgeving the latest uitrol the register
 * holds. That is what was rolled out last, not a check that it works now;
 * the view says so. React-free, so tests use it as is.
 */

export type OverzichtOmgeving = { id: number; naam: string; soort?: string; href?: string };
export type OverzichtCel = {
  versienummer?: string;
  versieHref?: string;
  /** As the register has it: geslaagd, deels, mislukt, bezig. */
  status?: string;
  gestartOp?: string;
  uitrolHref?: string;
  /** How many uitrollen of this e-dienst went to this omgeving. */
  aantal: number;
};
/** `paspoorten`: per omgeving the address of the paspoort, also where nothing was rolled out. */
export type OverzichtRij = { id: number; naam: string; href?: string; cellen: Record<number, OverzichtCel>; paspoorten: Record<number, string | undefined> };
export type DienstOverzicht = { omgevingen: OverzichtOmgeving[]; rijen: OverzichtRij[]; zonderOmgeving: number };

const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

export async function dienstOverzicht(i: Inrichting): Promise<DienstOverzicht> {
  const [ediensten, versies, uitrollen, omg] = await Promise.all([i.list("ediensten"), i.list("edienstversies"), i.list("uitrollen"), i.list("omgevingen")]);
  const omgevingen: OverzichtOmgeving[] = await Promise.all(
    omg.map(async (o) => ({ id: o.id, naam: await i.title("omgevingen", o), soort: str(ge(o, "omgeving_namen")?.soort), href: await i.href("omgevingen", o) }))
  );
  omgevingen.sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
  const kent = new Set(omg.map((o) => o.id));
  const dienstVan = new Map(versies.map((v) => [v.id, relation(v, "edienstversie_ediensten", own("edienstversies"))[0]?.id] as const));
  const versie = new Map(versies.map((v) => [v.id, v] as const));

  // Per e-dienst and omgeving: the uitrollen, the latest start last.
  const per = new Map<string, { u: FullRecord; v: FullRecord }[]>();
  let zonderOmgeving = 0;
  for (const u of uitrollen) {
    const v = versie.get(relation(u, "uitrol_edienstversies", own("uitrollen"))[0]?.id ?? -1);
    const dienst = v && dienstVan.get(v.id);
    if (!v || dienst === undefined) continue;
    const doelen = relation(u, "uitrol_omgevingen", own("uitrollen")).filter((l) => kent.has(l.id));
    if (!doelen.length) zonderOmgeving++;
    for (const l of doelen) {
      const key = `${dienst}:${l.id}`;
      per.set(key, [...(per.get(key) ?? []), { u, v }]);
    }
  }

  const rijen: OverzichtRij[] = await Promise.all(
    ediensten.map(async (e) => {
      const cellen: Record<number, OverzichtCel> = {};
      const paspoorten: Record<number, string | undefined> = {};
      for (const o of omgevingen) {
        paspoorten[o.id] = await paspoortHref(i, e, omg.find((x) => x.id === o.id)!);
        const lijst = per.get(`${e.id}:${o.id}`);
        if (!lijst) continue;
        const { u, v } = lijst.reduce((a, b) => ((i.gestartOp(b.u) ?? "") >= (i.gestartOp(a.u) ?? "") ? b : a));
        cellen[o.id] = {
          versienummer: i.versienummer(v),
          versieHref: await i.href("edienstversies", v),
          status: str(ge(u, "uitrol_verlopen")?.status),
          gestartOp: i.gestartOp(u),
          uitrolHref: await i.href("uitrollen", u),
          aantal: lijst.length,
        };
      }
      return { id: e.id, naam: await i.title("ediensten", e), href: await i.href("ediensten", e), cellen, paspoorten };
    })
  );
  rijen.sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
  return { omgevingen, rijen, zonderOmgeving };
}

/**
 * The inrichtingspaspoort of one e-dienst on one omgeving (inrichtingsatlas
 * §9): what the register knows, kept apart. `uitgerold` is the latest uitrol
 * there; `beschikbaar` every version of the e-dienst; `componenten` what the
 * reference version asks for against what the register says runs there. The
 * register holds no chosen version per omgeving and no reading back of the
 * components: the view says so instead of guessing.
 */
export type PaspoortUitrol = { gestartOp?: string; versienummer?: string; status?: string; href?: string };
export type Paspoort = {
  edienst: { naam: string; href?: string };
  omgeving: { naam: string; soort?: string; basisUrl?: string; href?: string };
  uitgerold?: PaspoortUitrol & {
    versieHref?: string;
    door?: string;
    /** `generatie`: the label the artefact carries now (ArtefactHerkomst), not a record of what this uitrol sent. */
    resultaten: { naam: string; href?: string; soort?: string; generatie?: string; component?: string; actie?: string; melding?: string; doelUrl?: string }[];
  };
  beschikbaar: { versienummer: string; href?: string; status?: string; hier: boolean }[];
  /** The version the components are held against: the one rolled out here, else the newest. */
  referentie?: string;
  componenten: { naam: string; href?: string; vereist?: string; draait?: string }[];
  historie: PaspoortUitrol[];
};

const nieuwsteEerst = (a: string, b: string) => b.localeCompare(a, "nl", { numeric: true });

export async function paspoort(i: Inrichting, edienst: FullRecord, omgeving: FullRecord): Promise<Paspoort> {
  const [versies, uitrollen] = await Promise.all([i.list("edienstversies"), i.list("uitrollen")]);
  const eigen = versies.filter((v) => relation(v, "edienstversie_ediensten", own("edienstversies"))[0]?.id === edienst.id);
  const versie = new Map(eigen.map((v) => [v.id, v] as const));

  const hier = uitrollen
    .flatMap((u) => {
      const v = versie.get(relation(u, "uitrol_edienstversies", own("uitrollen"))[0]?.id ?? -1);
      return v && relation(u, "uitrol_omgevingen", own("uitrollen")).some((l) => l.id === omgeving.id) ? [{ u, v }] : [];
    })
    .sort((a, b) => (i.gestartOp(b.u) ?? "").localeCompare(i.gestartOp(a.u) ?? ""));
  const regel = async ({ u, v }: { u: FullRecord; v: FullRecord }): Promise<PaspoortUitrol> => ({
    gestartOp: i.gestartOp(u),
    versienummer: i.versienummer(v),
    status: str(ge(u, "uitrol_verlopen")?.status),
    href: await i.href("uitrollen", u),
  });
  const historie = await Promise.all(hier.map(regel));

  const laatste = hier[0];
  let uitgerold: Paspoort["uitgerold"];
  if (laatste) {
    const resultaten = await Promise.all(
      relation(laatste.u, "uitrol_resultaten", own("uitrollen")).map(async (l) => {
        const a = await i.byId("artefacten", l.id);
        const c = a && (await i.componentOfArtefact(a));
        return {
          naam: a ? await i.title("artefacten", a) : (l.weergavenaam ?? `Artefact ${l.id}`),
          href: a && (await i.href("artefacten", a)),
          soort: a && (await i.soortcode(a)),
          generatie: a && str(ge(a, "artefact_herkomsten")?.generatie),
          component: c ? await i.title("componenten", c) : undefined,
          actie: str(l.velden.actie),
          melding: str(l.velden.melding),
          doelUrl: str(l.velden.doelUrl),
        };
      })
    );
    uitgerold = { ...historie[0]!, versieHref: await i.href("edienstversies", laatste.v), door: str(ge(laatste.u, "uitrol_verlopen")?.uitgevoerdDoor), resultaten };
  }

  const beschikbaar = (
    await Promise.all(
      eigen.map(async (v) => ({
        versienummer: i.versienummer(v) ?? `#${v.id}`,
        href: await i.href("edienstversies", v),
        status: str(ge(v, "edienstversie_statussen")?.status),
        hier: laatste?.v.id === v.id,
      }))
    )
  ).sort((a, b) => nieuwsteEerst(a.versienummer, b.versienummer));

  // What the reference version asks for, against the component versions the register says run on this omgeving now.
  const ref = laatste?.v ?? eigen.find((v) => i.versienummer(v) === beschikbaar[0]?.versienummer);
  const draait = new Map<number, string | undefined>();
  for (const l of relation(omgeving, "omgeving_componentversies", own("omgevingen"))) {
    const cv = await i.byId("component_versies", l.id).catch(() => undefined);
    const c = cv && (await i.componentOfVersie(cv));
    if (cv && c) draait.set(c.id, i.versienummerVan(cv));
  }
  const componenten = await Promise.all(
    relation(ref, "edienstversie_componentvereisten", own("edienstversies")).map(async (l) => {
      const c = await i.byId("componenten", l.id);
      return { naam: c ? await i.title("componenten", c) : (l.weergavenaam ?? `Component ${l.id}`), href: c && (await i.href("componenten", c)), vereist: str(l.velden.versieRange), draait: draait.get(l.id) };
    })
  );
  componenten.sort((a, b) => a.naam.localeCompare(b.naam, "nl"));

  const naam = ge(omgeving, "omgeving_namen");
  return {
    edienst: { naam: await i.title("ediensten", edienst), href: await i.href("ediensten", edienst) },
    omgeving: { naam: await i.title("omgevingen", omgeving), soort: str(naam?.soort), basisUrl: str(naam?.basisUrl), href: await i.href("omgevingen", omgeving) },
    uitgerold,
    beschikbaar,
    referentie: ref && i.versienummer(ref),
    componenten,
    historie,
  };
}

/** The address of a paspoort: `<prefix>/ediensten/<sleutel>/omgevingen/<naam>`; undefined when a key is missing. */
export async function paspoortHref(i: Inrichting, edienst: FullRecord, omgeving: FullRecord): Promise<string | undefined> {
  const base = await i.href("ediensten", edienst);
  const naam = str(ge(omgeving, "omgeving_namen")?.naam);
  return base && naam ? `${base}/omgevingen/${encodeURIComponent(naam)}` : undefined;
}
