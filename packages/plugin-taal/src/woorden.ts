import { z } from "zod";
import { heeftSchrift, los, transliteratie } from "./schrift";

/**
 * The word list behind "check a word" (pure: server, client and Node
 * scripts), one per language taught. Dutch: basic nouns with their article,
 * plural and diminutive, and basic verbs with their forms and their auxiliary
 * in the perfect. Polish: basic nouns with their gender and all their cases,
 * and basic verbs with their aspect, its partner and their forms. Made by
 * sites/taal/scripts/woorden-maken*.ts from Wiktionary; the site hands a list
 * to the plugin as data, it is not content in the store.
 */

/** Gender as Wiktionary gives it: m, f, n, or more than one, the usual first (`f/n`: de school). */
export const Geslacht = z.string().regex(/^[mfn](\/[mfn])*$/);

export const Naamwoord = z.object({
  /** The word: `huis`. */
  w: z.string().min(1),
  g: Geslacht,
  /** Plural(s), the usual first; empty = no plural (`melk`). */
  mv: z.array(z.string()).default([]),
  /** Diminutive (always `het`), if there is one. */
  vk: z.string().optional(),
  /** Frequency rank: low = common. Orders the suggestions across nouns and verbs. */
  r: z.number().int().min(0),
});
export type Naamwoord = z.infer<typeof Naamwoord>;

export const Werkwoord = z.object({
  /** The infinitive: `lopen`. */
  w: z.string().min(1),
  /** Present tense: ik, jij, hij/zij, wij/jullie/zij (main clause: `sta op`). */
  tt: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  /** Past tense: singular, plural. */
  vt: z.tuple([z.string(), z.string()]),
  /** Past participle: `gelopen`. */
  vd: z.string(),
  /** The auxiliary of the perfect: hebben, zijn, or both (`heeft/is gelopen`, by meaning). */
  hulp: z.enum(["hebben", "zijn", "beide"]),
  /** Not by the regular pattern (strong or irregular). */
  sterk: z.boolean().default(false),
  r: z.number().int().min(0),
});
export type Werkwoord = z.infer<typeof Werkwoord>;

/** Where the words come from, to show on the page (the licence asks for it). */
const Bron = z.string();

/** An emoji by its code points: `1f34e`, `1f3ca-200d-2642`. */
const Code = z.string().regex(/^[0-9a-f]+(-[0-9a-f]+)*$/);
/** word → at most two pictures: two meanings (bank 🏦 🛋, zamek 🏰 🔒). */
const PerWoord = z.record(z.string(), z.array(Code).min(1).max(2));

/** The pictures of a list: where they are (`pad` + code + `.svg`), and which word has which. */
export const LijstBeelden = z.object({ bron: z.string(), pad: z.string(), woorden: PerWoord });
export type LijstBeelden = z.infer<typeof LijstBeelden>;

/** The pictures of every list, as sites/taal/scripts/beelden-maken.ts writes them. */
export const Beelden = z.object({ bron: z.string(), pad: z.string() }).catchall(PerWoord);
export type Beelden = z.infer<typeof Beelden>;

/** A list with its pictures: the word list as made, plus the pictures of its language. */
export function metBeelden<T extends { taal: string }>(lijst: T, beelden: unknown): T & { beelden?: LijstBeelden } {
  const b = Beelden.parse(beelden);
  const woorden = b[lijst.taal];
  return woorden && typeof woorden === "object" ? { ...lijst, beelden: { bron: b.bron, pad: b.pad, woorden } } : lijst;
}

export const NederlandseWoordenlijst = z.object({
  taal: z.literal("nl"),
  bron: Bron,
  beelden: LijstBeelden.optional(),
  naamwoorden: z.array(Naamwoord),
  werkwoorden: z.array(Werkwoord),
});
export type NederlandseWoordenlijst = z.infer<typeof NederlandseWoordenlijst>;

/** The seven cases, in the order of the Polish school grammar; the forms of a noun follow it. */
export const NAAMVALLEN = ["nom", "gen", "dat", "acc", "ins", "loc", "voc"] as const;

/** Seven forms, one per case; empty = the word has no such number (`drzwi`: plural only). */
const Verbuiging = z.array(z.string().min(1)).refine((v) => v.length === 0 || v.length === NAAMVALLEN.length, "seven cases, or none");

export const PoolsNaamwoord = z
  .object({
    /** The word, as the dictionary has it: `sklep`, `drzwi`. */
    w: z.string().min(1),
    /** Gender; a word that is plural only has none: `p` (drzwi), or `pv` when it means men or a mixed group (rodzice). */
    g: z.enum(["m", "f", "n", "p", "pv"]),
    /** Singular, the seven cases. */
    ev: Verbuiging,
    /** Plural, the seven cases. */
    mv: Verbuiging,
    /** What it means, in a few English words (Wiktionary's gloss). */
    b: z.string().optional(),
    r: z.number().int().min(0),
  })
  .refine((n) => n.ev.length > 0 || n.mv.length > 0, "a singular or a plural");
export type PoolsNaamwoord = z.infer<typeof PoolsNaamwoord>;

const Zes = z.tuple([z.string(), z.string(), z.string(), z.string(), z.string(), z.string()]);

export const PoolsWerkwoord = z.object({
  /** The infinitive: `robić`. */
  w: z.string().min(1),
  /** Only used with `się`: bać się. The forms are stored without it. */
  sie: z.boolean().optional(),
  /** Aspect: imperfective (doing), perfective (done), or both. */
  asp: z.enum(["ndk", "dk", "beide"]),
  /** The verb(s) of the other aspect: `zrobić`. */
  paar: z.array(z.string()).default([]),
  /** The forms without a helper: ja, ty, on/ona, my, wy, oni/one. The present of an imperfective verb, the future of a perfective one. */
  tt: Zes,
  /** Past tense: ja (a man), ja (a woman), on, ona, oni, one. */
  vt: Zes,
  b: z.string().optional(),
  r: z.number().int().min(0),
});
export type PoolsWerkwoord = z.infer<typeof PoolsWerkwoord>;

export const PoolseWoordenlijst = z.object({
  taal: z.literal("pl"),
  bron: Bron,
  beelden: LijstBeelden.optional(),
  naamwoorden: z.array(PoolsNaamwoord),
  werkwoorden: z.array(PoolsWerkwoord),
});
export type PoolseWoordenlijst = z.infer<typeof PoolseWoordenlijst>;

/** Three forms of a Hindi noun in one number: direct, oblique (before a postposition: घर में), vocative. */
const Drie = z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]);
/** Four forms of a Hindi participle: masculine singular, masculine plural, feminine singular, feminine plural. */
const Vier = z.tuple([z.string().min(1), z.string().min(1), z.string().min(1), z.string().min(1)]);

export const HindiNaamwoord = z.object({
  /** The word in Devanagari: `घर`. */
  w: z.string().min(1),
  /** Wiktionary's romanisation of the word (`ghar`); the forms are romanised by the site. */
  rom: z.string().optional(),
  g: z.enum(["m", "f"]),
  ev: Drie,
  mv: Drie,
  b: z.string().optional(),
  r: z.number().int().min(0),
});
export type HindiNaamwoord = z.infer<typeof HindiNaamwoord>;

export const HindiWerkwoord = z.object({
  /** The infinitive: `करना`. */
  w: z.string().min(1),
  rom: z.string().optional(),
  /** The stem: `कर` (कर रहा है, कर सकता है). */
  stam: z.string().min(1),
  /** The habitual participle (मैं करता हूँ): m sg, m pl, f sg, f pl. */
  gewoon: Vier,
  /** The perfective participle, the past (मैं गया, मैंने किया): m sg, m pl, f sg, f pl. */
  vt: Vier,
  /** The future, masculine then feminine: मैं, तू/यह/वह, तुम, हम/आप/ये/वे. */
  tk: z.tuple([Vier, Vier]),
  /** The imperative: to तुम, and the polite one to आप. */
  gb: z.tuple([z.string().min(1), z.string().min(1)]),
  b: z.string().optional(),
  r: z.number().int().min(0),
});
export type HindiWerkwoord = z.infer<typeof HindiWerkwoord>;

export const HindiWoordenlijst = z.object({
  taal: z.literal("hi"),
  bron: Bron,
  beelden: LijstBeelden.optional(),
  naamwoorden: z.array(HindiNaamwoord),
  werkwoorden: z.array(HindiWerkwoord),
});
export type HindiWoordenlijst = z.infer<typeof HindiWoordenlijst>;

export const Woordenlijst = z.discriminatedUnion("taal", [NederlandseWoordenlijst, PoolseWoordenlijst, HindiWoordenlijst]);
export type Woordenlijst = z.infer<typeof Woordenlijst>;

/**
 * The article of a noun: n → het, m and f → de. The first gender is the
 * usual one (Wiktionary's order); `ook` is the other article, when a second
 * gender takes one (`n/f`: het hart, also de).
 */
export function lidwoord(g: string): { hoofd: "de" | "het"; ook?: "de" | "het" } {
  const art = (x: string) => (x === "n" ? "het" : "de");
  const [eerste = "m", ...rest] = g.split("/");
  const hoofd = art(eerste);
  const ander = rest.map(art).find((a) => a !== hoofd);
  return ander ? { hoofd, ook: ander } : { hoofd };
}

/** Polish has no article; "this" shows the gender: ten sklep, ta torba, to okno; plural only: te drzwi, ci rodzice. */
export function aanwijzend(g: PoolsNaamwoord["g"]): "ten" | "ta" | "to" | "te" | "ci" {
  return ({ m: "ten", f: "ta", n: "to", p: "te", pv: "ci" } as const)[g];
}

/** For comparing what is typed: lower case, no accents (`ë` → `e`, `ą` → `a`, and the Polish `ł` → `l`), no spaces around. */
export const zoekvorm = (s: string): string =>
  s
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l");

/**
 * Hindi, for comparing: Devanagari without nukta (ज़ = ज), ँ as ं, and the
 * older spelling with a glide as the current one (किये = किए, गयी = गई); Latin
 * as loose as the exercises take it (`los`: *aap* = *āp*, *chahiye* = *cāhie*).
 */
export function hindiZoekvorm(s: string): string {
  const t = s.trim();
  if (!heeftSchrift(t)) return los(t);
  return t
    .normalize("NFD")
    .replace(/़/g, "")
    .replace(/ँ/g, "ं")
    .replace(/([ा-ौअ-औक-ह])य([ेी])/g, (_, v: string, k: string) => v + (k === "े" ? "ए" : "ई"))
    .normalize("NFC");
}

type Woord = Naamwoord | Werkwoord | PoolsNaamwoord | PoolsWerkwoord | HindiNaamwoord | HindiWerkwoord;
export type Treffer<N extends Woord = Naamwoord, V extends Woord = Werkwoord> = { soort: "naamwoord"; woord: N } | { soort: "werkwoord"; woord: V };
export type PoolseTreffer = Treffer<PoolsNaamwoord, PoolsWerkwoord>;
export type HindiTreffer = Treffer<HindiNaamwoord, HindiWerkwoord>;

/** A Hindi word: every form, then each also in Latin letters (Wiktionary's for the word, the site's for the forms). */
function hindiVormen(woord: HindiNaamwoord | HindiWerkwoord): string[] {
  const dev = "stam" in woord ? [woord.w, woord.stam, ...woord.gewoon, ...woord.vt, ...woord.tk.flat(), ...woord.gb] : [woord.w, ...woord.ev, ...woord.mv];
  const lat = [...(woord.rom ? [woord.rom] : []), ...dev.map((v) => transliteratie(v))];
  // ड़ is ṛ, but often typed as d: laṛkā as ladka, paṛhnā as padhna.
  return [...dev, ...lat, ...lat.filter((v) => v.includes("ṛ")).map((v) => v.replace(/ṛ/g, "d"))];
}

/** Every form a word can be found by: the word itself first, then its other forms. */
function vormenVan(woord: Naamwoord | Werkwoord | PoolsNaamwoord | PoolsWerkwoord): string[] {
  // Polish noun: every case, singular and plural.
  if ("ev" in woord) return [woord.w, ...woord.ev, ...woord.mv];
  // Polish verb: its forms (not its partner: that is a word of its own).
  if ("asp" in woord) return [woord.w, ...woord.tt, ...woord.vt];
  if ("g" in woord) return [woord.w, ...woord.mv, ...(woord.vk ? [woord.vk] : [])];
  // `sta op` is found by `sta` as well.
  return [woord.w, ...woord.tt, ...woord.vt, woord.vd].flatMap((v) => [v, v.split(" ")[0]!]);
}

type Ingang = { t: Treffer<Woord, Woord>; vormen: string[] };
/** The forms of a list, made once: a list is searched at every key. */
const index = new WeakMap<object, Ingang[]>();
function ingangen(lijst: Woordenlijst): Ingang[] {
  let alle = index.get(lijst);
  if (!alle) {
    const hindi = lijst.taal === "hi";
    const maak = (t: Treffer<Woord, Woord>): Ingang => ({
      t,
      vormen: hindi
        ? [...new Set(hindiVormen(t.woord as HindiNaamwoord | HindiWerkwoord).map(hindiZoekvorm))].filter(Boolean)
        : [...new Set(vormenVan(t.woord as Naamwoord | Werkwoord | PoolsNaamwoord | PoolsWerkwoord).map(zoekvorm))],
    });
    alle = [
      ...lijst.naamwoorden.map((woord) => maak({ soort: "naamwoord", woord })),
      ...lijst.werkwoorden.map((woord) => maak({ soort: "werkwoord", woord })),
    ];
    index.set(lijst, alle);
  }
  return alle;
}

/**
 * What is typed → the words that fit, best first: the word itself, then a word
 * with that form (`liep` → lopen, `sklepie` → sklep), then words that start
 * with it, then forms that start with it. Within each, the most common first
 * (`r`). A noun and a verb with the same form (`werk`, `werken`) both come.
 */
export function zoek(lijst: NederlandseWoordenlijst, invoer: string, max?: number): Treffer[];
export function zoek(lijst: PoolseWoordenlijst, invoer: string, max?: number): PoolseTreffer[];
export function zoek(lijst: HindiWoordenlijst, invoer: string, max?: number): HindiTreffer[];
export function zoek(lijst: Woordenlijst, invoer: string, max = 8): Treffer<Woord, Woord>[] {
  const q = lijst.taal === "hi" ? hindiZoekvorm(invoer) : zoekvorm(invoer);
  if (!q) return [];
  const rang = ({ vormen }: Ingang): number => {
    if (vormen[0] === q) return 0;
    if (vormen.includes(q)) return 1;
    if (vormen[0]!.startsWith(q)) return 2;
    if (vormen.some((v) => v.startsWith(q))) return 3;
    return 9;
  };
  return ingangen(lijst)
    .map((x) => ({ t: x.t, r: rang(x) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r || a.t.woord.r - b.t.woord.r)
    .slice(0, max)
    .map((x) => x.t);
}
