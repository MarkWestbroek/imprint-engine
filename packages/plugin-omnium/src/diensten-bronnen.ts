/**
 * The public sources of the dienstenmodule (Fundament docs/ai-modelvoorstel-uit-pdc.md §2):
 * a PDC-item is a product of the UPL (uniforme productnamenlijst), optionally with the
 * description one gemeente publishes in the Samenwerkende Catalogi.
 *
 * - The UPL is one open CSV (standaarden.overheid.nl/owms/oquery/UPL-actueel.csv). Per row a
 *   product and at most one legal ground ("Grondslag"): the term IRI, a label and a link. A
 *   product with more grounds has more rows. The link is mostly a jci link to
 *   wetten.overheid.nl with the BWB number (and often the article) in it, sometimes EUR-Lex or
 *   officielebekendmakingen.nl, sometimes absent. A BWB number is only ever read from that
 *   link, never guessed.
 * - The Samenwerkende Catalogi are an open SRU search (zoekdienst.overheid.nl, connection
 *   `sc`). A record has no legal ground, but usually names its UPL product by URI; that URI
 *   may be one the UPL no longer has (an outdated name).
 *
 * No key, no personal data, no project name in the requests: a plain GET.
 */

export const UPL_URL = "https://standaarden.overheid.nl/owms/oquery/UPL-actueel.csv";
export const SC_URL = "https://zoekdienst.overheid.nl/sru/Search";

/** One legal ground of a product, as the UPL gives it. */
export type Grondslag = {
  /** The term IRI from the column Grondslag (a concept in a value list, not the legal text). */
  iri?: string;
  label: string;
  /** The link as given: wetten.overheid.nl, EUR-Lex, officielebekendmakingen.nl. */
  url?: string;
  /** The BWB number, only when it is in the link. */
  bwb?: string;
  /** The article, only when the link names one (`artikel=`). */
  artikel?: string;
  /** Where the link points. */
  bron: "wetten" | "eu" | "bekendmakingen" | "anders" | "geen";
};

export type UplProduct = {
  naam: string;
  uri: string;
  /** Rijk, Provincie, Waterschap, Gemeente: who may offer it. */
  lagen: string[];
  /** Burger, Bedrijf. */
  doelgroepen: string[];
  /** Aanvraag, Subsidie, Melding, Verplichting. */
  soorten: string[];
  dienstenwet: boolean;
  /** SDG codes (Single Digital Gateway), e.g. ["N1", "D1"]. */
  sdg: string[];
  grondslagen: Grondslag[];
};

/** A CSV line into fields: commas, quotes with "" for a quote. */
export function csvVelden(regel: string): string[] {
  const uit: string[] = [];
  let veld = "";
  let binnen = false;
  for (let i = 0; i < regel.length; i++) {
    const c = regel[i]!;
    if (binnen) {
      if (c === '"' && regel[i + 1] === '"') {
        veld += '"';
        i++;
      } else if (c === '"') binnen = false;
      else veld += c;
    } else if (c === '"') binnen = true;
    else if (c === ",") {
      uit.push(veld);
      veld = "";
    } else veld += c;
  }
  uit.push(veld);
  return uit;
}

/** What a link says: the BWB number and article from a jci link, else only where it points. */
export function leesGrondslag(iri: string, label: string, url: string): Grondslag {
  const g: Grondslag = { label: label.trim(), bron: "geen" };
  if (iri.trim()) g.iri = iri.trim();
  const u = url.trim();
  if (!u) return g;
  g.url = u;
  let host = "";
  try {
    host = new URL(u).hostname;
  } catch {
    g.bron = "anders";
    return g;
  }
  if (host.endsWith("wetten.overheid.nl")) {
    g.bron = "wetten";
    const bwb = /\b(BWB[RV]\d{7})\b/.exec(u)?.[1];
    if (bwb) g.bwb = bwb;
    const artikel = /[?&]artikel=([^&#]+)/.exec(u)?.[1];
    if (artikel) g.artikel = decodeURIComponent(artikel);
  } else if (host.endsWith("eur-lex.europa.eu")) g.bron = "eu";
  else if (host.endsWith("officielebekendmakingen.nl")) g.bron = "bekendmakingen";
  else g.bron = "anders";
  return g;
}

const KOLOMMEN = {
  lagen: ["Rijk", "Provincie", "Waterschap", "Gemeente"],
  doelgroepen: ["Burger", "Bedrijf"],
  soorten: ["Aanvraag", "Subsidie", "Melding", "Verplichting"],
} as const;

/** The UPL CSV into products, one per URI, with all their grounds in the order of the list. */
export function parseUpl(csv: string): UplProduct[] {
  const regels = csv.replace(/^﻿/, "").split(/\r?\n/).filter((r) => r.trim());
  const kop = csvVelden(regels[0] ?? "");
  const kol = (naam: string) => kop.indexOf(naam);
  const nodig = ["UniformeProductnaam", "URI", "Grondslag", "Grondslaglabel", "Grondslaglink"];
  for (const n of nodig) if (kol(n) < 0) throw new Error(`De UPL mist de kolom ${n}.`);
  const perUri = new Map<string, UplProduct>();
  for (const regel of regels.slice(1)) {
    const v = csvVelden(regel);
    const veld = (naam: string) => (v[kol(naam)] ?? "").trim();
    const uri = veld("URI");
    if (!uri) continue;
    let p = perUri.get(uri);
    if (!p) {
      const aan = (namen: readonly string[]) => namen.filter((n) => veld(n) === "X");
      p = {
        naam: veld("UniformeProductnaam"),
        uri,
        lagen: aan(KOLOMMEN.lagen),
        doelgroepen: aan(KOLOMMEN.doelgroepen),
        soorten: aan(KOLOMMEN.soorten),
        dienstenwet: veld("Dienstenwet") === "X",
        sdg: veld("SDG").split(";").map((s) => s.trim()).filter(Boolean),
        grondslagen: [],
      };
      perUri.set(uri, p);
    }
    const [iri, label, url] = [veld("Grondslag"), veld("Grondslaglabel"), veld("Grondslaglink")];
    if (!iri && !label && !url) continue;
    const g = leesGrondslag(iri, label, url);
    if (!p.grondslagen.some((x) => x.iri === g.iri && x.label === g.label && x.url === g.url)) p.grondslagen.push(g);
  }
  return [...perUri.values()];
}

/** Search the UPL by name (all words must occur), optionally only what a gemeente offers. Exact matches first. */
export function zoekUpl(producten: UplProduct[], term: string, opts: { gemeentelijk?: boolean; max?: number } = {}): UplProduct[] {
  const woorden = term.toLowerCase().split(/\s+/).filter(Boolean);
  const t = term.trim().toLowerCase();
  return producten
    .filter((p) => !opts.gemeentelijk || p.lagen.includes("Gemeente"))
    .filter((p) => woorden.every((w) => p.naam.toLowerCase().includes(w)))
    .sort((a, b) => Number(b.naam.toLowerCase() === t) - Number(a.naam.toLowerCase() === t) || a.naam.localeCompare(b.naam, "nl"))
    .slice(0, opts.max ?? 50);
}

/** One product description of a gemeente from the Samenwerkende Catalogi. */
export type CatalogusProduct = {
  titel: string;
  /** The product page at the gemeente. */
  url?: string;
  gemeente?: string;
  samenvatting?: string;
  doelgroepen: string[];
  onlineAanvragen?: string;
  aanvraagUrl?: string;
  gewijzigd?: string;
  /** The UPL product it names, when it names one. */
  upl?: { uri: string; naam: string };
};

const tekst = (s: string) =>
  s
    .replace(/^<!\[CDATA\[|\]\]>$/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

/** The text content of the first element with this name in a record, CDATA or not. */
function eerste(xml: string, naam: string): string | undefined {
  const m = new RegExp(`<${naam}(?:\\s[^>]*)?>([\\s\\S]*?)</${naam}>`).exec(xml);
  return m ? tekst(m[1]!) || undefined : undefined;
}
function alle(xml: string, naam: string): string[] {
  return [...xml.matchAll(new RegExp(`<${naam}(?:\\s[^>]*)?>([\\s\\S]*?)</${naam}>`, "g"))].map((m) => tekst(m[1]!)).filter(Boolean);
}

/** An SRU response of the Samenwerkende Catalogi into product descriptions. */
export function parseCatalogi(xml: string): { aantal: number; producten: CatalogusProduct[] } {
  const aantal = Number(/<numberOfRecords>(\d+)/.exec(xml)?.[1] ?? 0);
  const producten = (xml.match(/<record>[\s\S]*?<\/record>/g) ?? []).map((r): CatalogusProduct => {
    const upl = /<overheidproduct:uniformeProductnaam[^>]*resourceIdentifier="([^"]+)"[^>]*>([\s\S]*?)<\/overheidproduct:uniformeProductnaam>/.exec(r);
    return {
      titel: eerste(r, "dcterms:title") ?? "(zonder titel)",
      url: eerste(r, "dcterms:identifier"),
      gemeente: eerste(r, "overheid:authority"),
      samenvatting: eerste(r, "dcterms:abstract"),
      doelgroepen: alle(r, "dcterms:audience"),
      onlineAanvragen: eerste(r, "overheidproduct:onlineAanvragen"),
      aanvraagUrl: eerste(r, "overheidproduct:aanvraagURL"),
      gewijzigd: eerste(r, "dcterms:modified"),
      ...(upl ? { upl: { uri: upl[1]!, naam: tekst(upl[2]!) } } : {}),
    };
  });
  return { aantal, producten };
}

/** The SRU address for all products of one gemeente (one request: a gemeente has a few hundred). */
export function catalogusUrl(gemeente: string, max = 1000): string {
  const q = new URLSearchParams({
    "x-connection": "sc",
    operation: "searchRetrieve",
    version: "1.2",
    maximumRecords: String(max),
    query: `overheid.authority=${JSON.stringify(gemeente.trim())}`,
  });
  return `${SC_URL}?${q}`;
}

/** The descriptions of one UPL product in a gemeente; `bekend` is the set of URIs the UPL has now. */
export function vanProduct(producten: CatalogusProduct[], uri: string): CatalogusProduct[] {
  return producten.filter((p) => p.upl?.uri === uri);
}

/**
 * Descriptions without a UPL link whose title holds every word of the product name. Many
 * gemeenten link few products to the UPL (Utrecht: 49 of 392), so this is the fallback; the
 * page says that it is found on the title, not by the link.
 */
export function opTitel(producten: CatalogusProduct[], naam: string): CatalogusProduct[] {
  const woorden = naam.toLowerCase().split(/\s+/).filter(Boolean);
  return producten.filter((p) => !p.upl && woorden.every((w) => p.titel.toLowerCase().includes(w)));
}

/** What a catalogue's UPL link means: current, outdated (the UPL no longer has it), or none. */
export function uplStatus(p: CatalogusProduct, bekend: ReadonlySet<string>): "actueel" | "verouderd" | "geen" {
  if (!p.upl) return "geen";
  return bekend.has(p.upl.uri) ? "actueel" : "verouderd";
}

type Cache<T> = { tot: number; waarde: Promise<T> };
const DAG = 24 * 60 * 60 * 1000;
let uplCache: Cache<UplProduct[]> | undefined;
const catalogusCache = new Map<string, Cache<CatalogusProduct[]>>();

async function haal(url: string, f: typeof fetch): Promise<string> {
  const res = await f(url, { headers: { accept: "*/*" }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} gaf ${res.status}.`);
  return res.text();
}

/** The UPL, fetched once a day (about 400 kB); a failed fetch is not kept. */
export function laadUpl(opts: { url?: string; fetch?: typeof fetch; nu?: number } = {}): Promise<UplProduct[]> {
  const nu = opts.nu ?? Date.now();
  if (uplCache && uplCache.tot > nu) return uplCache.waarde;
  const waarde = haal(opts.url ?? process.env.UPL_URL ?? UPL_URL, opts.fetch ?? fetch).then(parseUpl);
  uplCache = { tot: nu + DAG, waarde };
  waarde.catch(() => (uplCache = undefined));
  return waarde;
}

/** All products of a gemeente from the Samenwerkende Catalogi, kept for a day per gemeente. */
export function laadCatalogus(gemeente: string, opts: { fetch?: typeof fetch; nu?: number } = {}): Promise<CatalogusProduct[]> {
  const sleutel = gemeente.trim().toLowerCase();
  const nu = opts.nu ?? Date.now();
  const hit = catalogusCache.get(sleutel);
  if (hit && hit.tot > nu) return hit.waarde;
  const waarde = haal(catalogusUrl(gemeente), opts.fetch ?? fetch).then((x) => parseCatalogi(x).producten);
  catalogusCache.set(sleutel, { tot: nu + DAG, waarde });
  waarde.catch(() => catalogusCache.delete(sleutel));
  return waarde;
}
