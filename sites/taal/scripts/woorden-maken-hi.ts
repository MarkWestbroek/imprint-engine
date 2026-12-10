import { createReadStream, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { parseGrammatica, parseLes } from "@imprint/plugin-taal/import";
import { HindiWoordenlijst, hindiZoekvorm, type HindiNaamwoord, type HindiWerkwoord } from "@imprint/plugin-taal/woorden";

/**
 * Make the Hindi word list for "check a word" (woorden/hi.json), like
 * woorden-maken-pl.ts does for Polish, from the same two kinds of open source
 * (both CC BY-SA 4.0): Wiktionary as JSON lines (kaikki.org: gender and the
 * direct, oblique and vocative forms of the nouns; the participles, the future
 * and the imperative of the verbs; a short English gloss) and the subtitle
 * frequency list (`hi_full.txt`).
 *
 *   npx tsx --tsconfig tsconfig.test.json scripts/woorden-maken-hi.ts <kaikki-Hindi.jsonl> <hi_full.txt> [nouns=1500] [verbs=300]
 *
 * The downloads are big and not in the repo; the result is. Hand-made
 * corrections live in woorden/hi-aanvullingen.json.
 *
 * Hindi subtitles are few (the list has some 20,000 words), so the counts are
 * rough; every noun and verb of the Hindi lessons and of the bold examples in
 * the grammar is in the list whatever its count. Verb forms are written the
 * current way (किए, गई, कीजिए), as the lessons do; Wiktionary's tables still
 * have the older spelling with a glide (किये, गयी, कीजिये).
 */

const [jsonl, freqFile, nNoun = "1500", nVerb = "300"] = process.argv.slice(2);
if (!jsonl || !freqFile) throw new Error("usage: woorden-maken-hi.ts <kaikki-Hindi.jsonl> <hi_full.txt> [nouns] [verbs]");
const DIR = path.resolve(import.meta.dirname, "../woorden");
const aanvullingen = JSON.parse(readFileSync(path.join(DIR, "hi-aanvullingen.json"), "utf8")) as { houd: string[]; weg: string[]; ingang: Record<string, string>; betekenis: Record<string, string> };
const weg = new Set(aanvullingen.weg);
const houd = new Set(aanvullingen.houd);

/** A form as the search compares it: no nukta (subtitles often leave it out), ँ as ं, किये as किए. */
const sl = (v: string) => hindiZoekvorm(v.normalize("NFC"));

/** word → count in the subtitles. */
const freq = new Map<string, number>();
for (const line of readFileSync(freqFile, "utf8").split("\n")) {
  const [w, n] = line.trim().split(" ");
  if (w && n) freq.set(sl(w), (freq.get(sl(w)) ?? 0) + Number(n));
}
const aantal = (v: string) => freq.get(sl(v)) ?? 0;

type Vorm = { form: string; tags?: string[] };
type Entry = {
  word: string;
  pos: string;
  forms?: Vorm[];
  head_templates?: { name: string; args: Record<string, string> }[];
  senses?: { tags?: string[]; glosses?: string[]; form_of?: unknown; alt_of?: unknown; categories?: { name: string }[] }[];
};

const GROF = ["vulgar", "offensive", "derogatory", "slur", "ethnic", "pejorative"];
const ONGEBRUIKELIJK = [...GROF, "obsolete", "archaic", "misspelling", "dated", "rare", "dialectal", "historical", "regional", "literary", "poetic"];
const VLEES = /^(hi:)?(Meats|Seafood|Sausages|Fish)$/;
/** Devanagari letters and signs only: no space, hyphen or Latin. */
const LETTERS = /^[ऀ-ॣॱ-ॿ]+$/;

const eigenSenses = (e: Entry) => (e.senses ?? []).filter((s) => !s.alt_of && !s.form_of && !s.tags?.includes("form-of"));
const gewoon = (s: { tags?: string[] }) => !s.tags?.some((t) => ONGEBRUIKELIJK.includes(t));

function bruikbaar(e: Entry): boolean {
  if (!LETTERS.test(e.word) || weg.has(e.word)) return false;
  const senses = eigenSenses(e);
  if (senses.length === 0) return false;
  // A coarse first sense leaves the word out; a coarse slang sense further down (लेना) does not: the gloss shown is the first usual one.
  if (senses[0]!.tags?.some((t) => GROF.includes(t))) return false;
  if (senses[0]!.glosses?.some((g) => /^nuqtaless form of /.test(g))) return false;
  if (!senses.some(gewoon)) return false;
  if (senses.some((s) => s.categories?.some((c) => VLEES.test(c.name)))) return false;
  return true;
}

/** The first usual sense, in a few words: "to eat, consume (food)" → "to eat, consume". */
function betekenis(e: Entry): string | undefined {
  const ruw = eigenSenses(e).find(gewoon)?.glosses?.at(-1);
  if (!ruw) return undefined;
  const kort = ruw
    .replace(/\s*\([^()]*\)/g, "")
    .replace(/\s*\([^()]*\)/g, "")
    .split(/[;:]/)[0]!
    .replace(/\s+/g, " ")
    .trim();
  if (!kort) return undefined;
  return kort.length <= 48 ? kort : kort.slice(0, 48).replace(/[,\s]+\S*$/, "") + "…";
}

const NIET_DEZE = ["archaic", "dialectal", "obsolete", "rare", "alternative", "dated", "colloquial", "nonstandard", "proscribed", "romanization"];
const goed = (f: Vorm) => LETTERS.test(f.form) && !f.tags?.some((t) => NIET_DEZE.includes(t));
const met = (e: Entry, ...tags: string[]) => (e.forms ?? []).find((f) => goed(f) && tags.every((t) => f.tags?.includes(t)) && !f.tags?.includes("adjectival") && !f.tags?.includes("agentive"))?.form;

/** The current spelling of a verb form: किये → किए, गयी → गई, कीजिये → कीजिए. */
const nu = (v: string) => v.replace(/([ा-ौअ-औक-ह])य([ेी])/g, (_, k: string, t: string) => k + (t === "े" ? "ए" : "ई"));

const rom = (e: Entry) => (e.forms ?? []).find((f) => f.tags?.includes("romanization"))?.form;

type NwKandidaat = HindiNaamwoord;
const naamwoorden = new Map<string, NwKandidaat>();
const werkwoorden = new Map<string, HindiWerkwoord>();
/** Every form of the adjectives, pronouns, postpositions and the like: `बड़े`, `मेरे`, `के` say nothing about a noun or a verb. */
const andereVormen = new Set<string>();
const BUIGT = ["adj", "pron", "num", "det", "postp", "adv", "conj", "particle", "intj"];

async function lees(): Promise<void> {
  const rl = createInterface({ input: createReadStream(jsonl!, "utf8"), crlfDelay: Infinity });
  for await (const line of rl) {
    const e = JSON.parse(line) as Entry;
    if (BUIGT.includes(e.pos) && eigenSenses(e).length > 0) {
      andereVormen.add(sl(e.word));
      for (const f of e.forms ?? []) if (LETTERS.test(f.form)) andereVormen.add(sl(f.form));
    }
    if ((e.pos !== "noun" && e.pos !== "verb") || !bruikbaar(e)) continue;

    if (e.pos === "noun") {
      const head = e.head_templates?.find((h) => h.name === "hi-noun");
      const g = (head?.args["1"] ?? "")[0];
      if (g !== "m" && g !== "f") continue;
      const ev = [met(e, "direct", "singular"), met(e, "oblique", "singular"), met(e, "vocative", "singular")];
      const mv = [met(e, "direct", "plural"), met(e, "oblique", "plural"), met(e, "vocative", "plural")];
      if (!ev.every(Boolean) || !mv.every(Boolean)) continue;
      // Two entries for one word are two words (साल: year, sal tree, house…); Wiktionary puts the usual one first.
      // Unless the corrections name the entry by its meaning: the first कार is "tax", the usual one "car" (feminine).
      const ingang = aanvullingen.ingang[e.word];
      if (ingang ? !eigenSenses(e).some((s) => s.glosses?.some((g) => g.includes(ingang))) : naamwoorden.has(e.word)) continue;
      const b = betekenis(e);
      const r = rom(e);
      naamwoorden.set(e.word, { w: e.word, ...(r ? { rom: r } : {}), g, ev: ev as HindiNaamwoord["ev"], mv: mv as HindiNaamwoord["mv"], ...(b ? { b } : {}), r: 0 });
    } else {
      if (werkwoorden.has(e.word) || !e.forms?.some((f) => f.form === "hi-conj")) continue;
      const stam = met(e, "stem");
      const gewoon4 = [met(e, "direct", "habitual", "masculine", "singular"), met(e, "habitual", "masculine", "plural"), met(e, "habitual", "feminine", "singular"), met(e, "habitual", "feminine", "plural")];
      const vt4 = [met(e, "direct", "perfective", "masculine", "singular"), met(e, "perfective", "masculine", "plural"), met(e, "perfective", "feminine", "singular"), met(e, "perfective", "feminine", "plural")];
      const tk = (g: "masculine" | "feminine") => [
        met(e, "future", "indicative", g, "first-person", "singular"),
        met(e, "future", "indicative", g, "third-person", "singular"),
        (e.forms ?? []).find((f) => goed(f) && ["future", "indicative", g, "second-person", "plural"].every((t) => f.tags?.includes(t)) && !f.tags?.includes("formal"))?.form,
        met(e, "future", "indicative", g, "first-person", "plural"),
      ];
      const tkM = tk("masculine");
      const tkF = tk("feminine");
      const tum = (e.forms ?? []).find((f) => goed(f) && ["imperative", "present", "second-person", "plural"].every((t) => f.tags?.includes(t)) && !f.tags?.includes("formal") && !f.tags?.includes("third-person"))?.form;
      const aap = (e.forms ?? []).find((f) => goed(f) && ["imperative", "present", "formal"].every((t) => f.tags?.includes(t)))?.form;
      const alle = [stam, ...gewoon4, ...vt4, ...tkM, ...tkF, tum, aap];
      if (!alle.every(Boolean)) continue;
      const b = betekenis(e);
      const r = rom(e);
      werkwoorden.set(e.word, {
        w: e.word,
        ...(r ? { rom: r } : {}),
        stam: stam!,
        gewoon: gewoon4.map((v) => nu(v!)) as HindiWerkwoord["gewoon"],
        vt: vt4.map((v) => nu(v!)) as HindiWerkwoord["vt"],
        tk: [tkM.map((v) => nu(v!)), tkF.map((v) => nu(v!))] as HindiWerkwoord["tk"],
        gb: [nu(tum!), nu(aap!)],
        ...(b ? { b } : {}),
        r: 0,
      });
    }
  }
}

/** The Hindi of the lessons and the bold examples of the grammar, as words. */
function lesWoorden(): Set<string> {
  const root = path.resolve(import.meta.dirname, "..");
  const bestanden = (map: string) => (readdirSync(path.join(root, map), { recursive: true }) as string[]).filter((f) => f.endsWith(".md")).map((f) => path.join(root, map, f));
  const teksten: string[] = [];
  for (const f of bestanden("lessen/hi")) {
    const les = parseLes(f, readFileSync(f, "utf8"));
    teksten.push(...les.dialoog.map((r) => r.hi ?? ""), ...les.brokken);
    for (const o of les.oefeningen) {
      if (o.type === "luister") teksten.push(o.tekst);
      if (o.type === "orden") teksten.push(o.zin);
      if (o.type === "typ" || o.type === "zeg") teksten.push(...o.antwoorden);
    }
  }
  for (const f of bestanden("grammatica/hi")) {
    const g = parseGrammatica(path.relative(path.join(root, "grammatica"), f), readFileSync(f, "utf8"));
    for (const [, vet] of (g.tekst.nl ?? "").matchAll(/\*\*([^*]+)\*\*/g)) teksten.push(vet!);
  }
  return new Set(teksten.flatMap((t) => t.normalize("NFC").match(/[ऀ-ॣॱ-ॿ]+/gu) ?? []).map(sl));
}

async function main(): Promise<void> {
  await lees();
  // "synonym of बीवी" → what बीवी means; then the meanings set by hand (गोली is a bullet or a pill more than a ball).
  for (const n of naamwoorden.values()) {
    const syn = /^synonym of (\S+)$/.exec(n.b ?? "")?.[1];
    const b = syn ? naamwoorden.get(syn)?.b : undefined;
    if (b) n.b = b;
  }
  for (const [w, b] of Object.entries(aanvullingen.betekenis)) {
    const x = naamwoorden.get(w) ?? werkwoorden.get(w);
    if (x) x.b = b;
  }
  // The forms of a word that can count for it: not a form of a pronoun, postposition, adjective… (की is "of" far more than "did").
  const telt = (f: string) => !andereVormen.has(f);
  const vormenNw = (n: HindiNaamwoord) => [...new Set([...n.ev, ...n.mv].map(sl))].filter(telt);
  const vormenWw = (v: HindiWerkwoord) => [...new Set([v.w, v.stam, ...v.gewoon, ...v.vt, ...v.tk.flat(), ...v.gb].map(sl))].filter(telt);
  type K = { w: string; soort: "n" | "v"; vormen: string[] };
  const alle: K[] = [
    ...[...naamwoorden.values()].map((n) => ({ w: n.w, soort: "n" as const, vormen: vormenNw(n) })),
    ...[...werkwoorden.values()].map((v) => ({ w: v.w, soort: "v" as const, vormen: vormenWw(v) })),
  ];
  const sleutel = (k: K) => `${k.soort}:${k.w}`;
  // A form shared by several words (कर: the stem of करना and a noun "hand"; दिया: "gave" and "lamp")
  // counts for the word that is used most in the forms it has alone, as for Polish.
  const houders = new Map<string, number>();
  for (const k of alle) for (const f of k.vormen) houders.set(f, (houders.get(f) ?? 0) + 1);
  const alleen = new Map(alle.map((k) => [sleutel(k), k.vormen.filter((f) => houders.get(f) === 1).reduce((s, f) => s + aantal(f), 0)]));
  const eigenaar = new Map<string, string>();
  for (const k of alle) {
    for (const f of k.vormen) {
      const nu = eigenaar.get(f);
      if (!nu || alleen.get(sleutel(k))! > alleen.get(nu)!) eigenaar.set(f, sleutel(k));
    }
  }
  const score = new Map(alle.map((k) => [sleutel(k), k.vormen.filter((f) => eigenaar.get(f) === sleutel(k)).reduce((s, f) => s + aantal(f), 0)]));
  const punten = (soort: "n" | "v", w: string) => {
    const s = score.get(`${soort}:${w}`) ?? 0;
    return houd.has(w) ? Math.max(s, Math.round(aantal(w) / 2), 1) : s;
  };

  // The words of the lessons: a form found there brings in the word it counts for.
  const uitLes = new Set([...lesWoorden()].map((f) => eigenaar.get(f)).filter(Boolean));
  const kies = <T extends { w: string }>(alleVan: T[], soort: "n" | "v", n: number) => {
    const gesorteerd = alleVan.map((x) => ({ x, n: punten(soort, x.w) })).sort((a, b) => b.n - a.n);
    const top = gesorteerd.filter((y) => y.n > 0).slice(0, n);
    const erbij = gesorteerd.filter((y) => !top.includes(y) && (houd.has(y.x.w) || uitLes.has(`${soort}:${y.x.w}`))).map((y) => ({ x: y.x, n: Math.max(y.n, 1) }));
    return [...top, ...erbij];
  };
  const nouns = kies([...naamwoorden.values()], "n", Number(nNoun));
  const verbs = kies([...werkwoorden.values()], "v", Number(nVerb));
  [...nouns, ...verbs].sort((a, b) => b.n - a.n).forEach((y, i) => (y.x.r = i));

  const lijst = HindiWoordenlijst.parse({
    taal: "hi",
    bron: "Wiktionary (CC BY-SA 4.0, kaikki.org) · FrequencyWords / OpenSubtitles 2018 (CC BY-SA 4.0)",
    naamwoorden: nouns.map(({ x }) => x).sort((a, b) => a.r - b.r),
    werkwoorden: verbs.map(({ x }) => x).sort((a, b) => a.r - b.r),
  });

  const regels = (xs: unknown[]) => xs.map((x) => "    " + JSON.stringify(x)).join(",\n");
  writeFileSync(
    path.join(DIR, "hi.json"),
    `{\n  "taal": ${JSON.stringify(lijst.taal)},\n  "bron": ${JSON.stringify(lijst.bron)},\n  "naamwoorden": [\n${regels(lijst.naamwoorden)}\n  ],\n  "werkwoorden": [\n${regels(lijst.werkwoorden)}\n  ]\n}\n`,
  );
  console.log(`${lijst.naamwoorden.length} nouns, ${lijst.werkwoorden.length} verbs → woorden/hi.json`);
  console.log(`first nouns: ${lijst.naamwoorden.slice(0, 80).map((n) => `${n.w} ${n.b ?? ""}`).join(" | ")}`);
  console.log(`first verbs: ${lijst.werkwoorden.slice(0, 60).map((v) => `${v.w} ${v.b ?? ""}`).join(" | ")}`);
  console.log(`last nouns: ${lijst.naamwoorden.slice(-30).map((n) => `${n.w} ${n.b ?? ""}`).join(" | ")}`);
  const inLijst = new Set([...lijst.naamwoorden, ...lijst.werkwoorden].flatMap((x) => ("stam" in x ? vormenWw(x) : vormenNw(x))));
  console.log(`lesson words not found as a noun or verb form (fine for function words): ${[...lesWoorden()].filter((w) => !inLijst.has(w) && !andereVormen.has(w)).join(" ")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
