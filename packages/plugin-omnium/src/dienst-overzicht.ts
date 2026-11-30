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
export type OverzichtRij = { id: number; naam: string; href?: string; cellen: Record<number, OverzichtCel> };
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
      for (const o of omgevingen) {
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
      return { id: e.id, naam: await i.title("ediensten", e), href: await i.href("ediensten", e), cellen };
    })
  );
  rijen.sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
  return { omgevingen, rijen, zonderOmgeving };
}
