/**
 * Comparing what a learner typed or said with the answers of an exercise.
 * Pure (no store, no React): used in the browser and in the tests.
 */
import { heeftSchrift, latijn, los, type Uitspraak } from "./schrift";

/**
 * Lenient: case, diacritics (also the Polish ł, which is a letter of its own),
 * punctuation and double spaces do not count. In Devanagari the danda । is
 * punctuation, the dot below (nukta: ज़ for ज) does not count, and the
 * moon-dot ँ is the dot ं.
 */
export const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u093c]/g, "")
    .replace(/ł/g, "l")
    .replace(/\u0901/g, "\u0902")
    .replace(/[.,!?¿¡‘’'"“”„…।॥]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Levenshtein distance. */
export function afstand(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length]!;
}

/** Speech recognition makes small mistakes ("pinne" for "pinnen"): 85% alike is right. */
export function lijktOp(gehoord: string, goed: string): boolean {
  const a = norm(gehoord);
  const b = norm(goed);
  return a === b || 1 - afstand(a, b) / Math.max(b.length, 1) >= 0.85;
}

/**
 * A typed answer is right when it equals one of the answers, leniently. An
 * answer in a script of its own (Hindi) may also be typed in Latin letters:
 * then it is compared with the answer's romanisation (schrift.ts), loosely.
 */
export const typGoed = (invoer: string, antwoorden: string[], uitspraak?: Uitspraak): boolean =>
  antwoorden.some((a) => {
    if (norm(a) === norm(invoer)) return true;
    const rom = !heeftSchrift(invoer) ? latijn(uitspraak, a) : null;
    return !!rom && los(rom) === los(invoer);
  });

/** What was heard is right when one of the recogniser's alternatives resembles one of the answers. */
export const zegGoed = (alternatieven: string[], antwoorden: string[]): boolean =>
  alternatieven.some((alt) => antwoorden.some((a) => lijktOp(alt, a)));

/** The words of a sentence, for the ordering exercise. */
export const woorden = (zin: string): string[] => zin.split(/\s+/).filter(Boolean);

/**
 * Forms that depend on who the learner is: Polish says "Pracowałem" (a man)
 * or "Pracowałam" (a woman). A text in the support language writes both as
 * `Pracował{em|am}`; the learner's choice picks one, and without a choice
 * both show the way Polish forms do: "Pracowałem/am".
 */
export type Vorm = "m" | "v";
const VORMEN = /\{([^{}|]*)\|([^{}|]*)\}/g;
export const vormen = (tekst: string, vorm?: Vorm | null): string =>
  tekst.replace(VORMEN, (_, m: string, v: string) => (vorm === "m" ? m : vorm === "v" ? v : `${m}/${v}`));
export const heeftVormen = (tekst: string): boolean => new RegExp(VORMEN.source).test(tekst);
/** What is left of a text without its forms still has a brace: a form that is not `{a|b}`. */
export const vormenKloppen = (tekst: string): boolean => !/[{}]/.test(tekst.replace(VORMEN, ""));

/** BCP 47 tags for speech synthesis and recognition in the browser. */
/** Whether a bold piece of a grammar text is a whole word or phrase a voice can say (not `-en`, `ge-…-t` or one letter). */
export const uitspreekbaar = (tekst: string): boolean => /\p{L}{2,}/u.test(tekst) && !/…|^[-–]|[-–]$/.test(tekst.trim());

export const LOCALES: Record<string, string> = { nl: "nl-NL", pl: "pl-PL", it: "it-IT", de: "de-DE", en: "en-GB", hi: "hi-IN", pa: "pa-IN" };
export const localeOf = (taal: string): string => LOCALES[taal] ?? taal;
