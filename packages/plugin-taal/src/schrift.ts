/**
 * Languages in a script the learner cannot read yet: Hindi in Devanagari.
 * Pure (no store, no React): the browser, the lesson checks and the tests.
 *
 * Every text in Devanagari gets a romanisation beside it, made here
 * (`transliteratie`): consonant by consonant, with the rule for the inherent
 * *a* that Hindi drops (कमरा is *kamrā*, not *kamarā*). The rule has
 * exceptions; a lesson lists those under `uitspraak` (schemas.ts), keyed by
 * the whole text or one word, and `klinktAls` checks that a hand romanisation
 * still fits its script.
 *
 * - `latijn`: the romanisation of a text, the lesson's own or the machine's;
 *   `latijnPerWoord` the same per word (the ordering exercise);
 * - `los`: a loose key, so that *namaste*, *namastē* and *namastey* all count
 *   as the same typed answer.
 */

/** Whether a text has Devanagari in it. */
export const heeftSchrift = (s: string): boolean => /[ऀ-ॿ]/.test(s);

/** The languages written in a script of their own, so with a romanisation beside them. */
export const SCHRIFTTALEN = ["hi"];
export const metSchrift = (taal: string): boolean => SCHRIFTTALEN.includes(taal);

export type Uitspraak = Record<string, string>;

/** Punctuation around a word, kept as it is: `नमस्ते।` is `नमस्ते` and `।`. */
const RAND = /^([^\p{L}\p{M}]*)(.*?)([^\p{L}\p{M}]*)$/u;

/** One word: the lesson's own romanisation of it, else the machine's. */
function latijnWoord(uitspraak: Uitspraak | undefined, w: string): string {
  const [, voor = "", kern = "", na = ""] = RAND.exec(w) ?? [];
  const eigen = uitspraak?.[kern];
  return eigen ? `${transliteratie(voor)}${eigen}${transliteratie(na)}` : transliteratie(w);
}

/**
 * The romanisation of a text in Devanagari: the lesson's own for the whole
 * text, else word by word (the lesson's own for a word, else the machine's).
 * Null for a text without Devanagari. A Dutch gloss in brackets at the end, as
 * in a lesson title (नमस्ते! (kennismaken)), is already there to read: left out.
 */
export function latijn(uitspraak: Uitspraak | undefined, tekst: string): string | null {
  if (!heeftSchrift(tekst)) return null;
  const t = tekst.trim().replace(/\s*\([^()ऀ-ॿ]*\)$/, "");
  return uitspraak?.[t] ?? t.split(/(\s+)/).map((w) => (/\s/.test(w) ? w : latijnWoord(uitspraak, w))).join("");
}

/** The romanisation per word of a sentence, for the tiles of the ordering exercise. */
export function latijnPerWoord(uitspraak: Uitspraak | undefined, zin: string): string[] | null {
  const woorden = zin.trim().split(/\s+/);
  const geheel = uitspraak?.[zin.trim()]?.trim().split(/\s+/);
  if (geheel && geheel.length === woorden.length) return geheel;
  return heeftSchrift(zin) ? woorden.map((w) => latijnWoord(uitspraak, w)) : null;
}

const MEDEKLINKERS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "ṅ",
  च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "ñ",
  ट: "ṭ", ठ: "ṭh", ड: "ḍ", ढ: "ḍh", ण: "ṇ",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m",
  य: "y", र: "r", ल: "l", व: "v", श: "ś", ष: "ṣ", स: "s", ह: "h",
};
/** With a dot below (nukta): sounds from Persian and English, and the flapped r. */
const MET_NUKTA: Record<string, string> = { क: "q", ख: "kh", ग: "g", ज: "z", ड: "ṛ", ढ: "ṛh", फ: "f" };
const KLINKERS: Record<string, string> = { अ: "a", आ: "ā", इ: "i", ई: "ī", उ: "u", ऊ: "ū", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au", ऑ: "ô" };
const TEKENS: Record<string, string> = { "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "ô" };
const VIRAMA = "्";
const NUKTA = "़";
const NASAAL = /[ंँ]/;
const CIJFERS = "०१२३४५६७८९";

/** `nasaal`: the dot ं (a nasal vowel, or n/m before a consonant) or the moon-dot ँ (always a nasal vowel). */
type Klank = { c?: string; v: string | null; schwa: boolean; nasaal?: "ं" | "ँ" };

/**
 * A mechanical romanisation of one word: each consonant with its vowel, the
 * inherent *a* dropped at the end of the word and between a vowel and a
 * consonant+vowel (taken from the right, so समझना is *samajhnā*). Right for
 * most words; a lesson lists the rest under `uitspraak`.
 */
function woord(w: string): string {
  const klanken: Klank[] = [];
  const tekens = [...w.normalize("NFD")];
  for (let i = 0; i < tekens.length; i++) {
    const t = tekens[i]!;
    const vorige = klanken[klanken.length - 1];
    if (MEDEKLINKERS[t]) {
      const nukta = tekens[i + 1] === NUKTA;
      if (nukta) i++;
      klanken.push({ c: nukta ? (MET_NUKTA[t] ?? MEDEKLINKERS[t]) : MEDEKLINKERS[t], v: "a", schwa: true });
    } else if (KLINKERS[t]) {
      // ए after a vowel is written with a glide: चाहिए *chāhiye*, रुपए *rupaye*.
      const glijder = !!vorige?.v && /^(e|ai)$/.test(KLINKERS[t]!) && /[aāiīuūeo]$/.test(vorige.v) ? "y" : "";
      klanken.push({ v: glijder + KLINKERS[t]!, schwa: false });
    }
    else if (TEKENS[t] && vorige) Object.assign(vorige, { v: TEKENS[t], schwa: false });
    else if (t === VIRAMA && vorige) Object.assign(vorige, { v: null, schwa: false });
    else if (NASAAL.test(t) && vorige) vorige.nasaal = t as "ं" | "ँ";
    else if (t === "ः" && vorige) vorige.v = `${vorige.v ?? ""}h`;
    else if (CIJFERS.includes(t)) klanken.push({ v: String(CIJFERS.indexOf(t)), schwa: false });
    else klanken.push({ v: t, schwa: false });
  }
  const medeklinker = (k?: Klank) => !!k?.c;
  const klinker = (k?: Klank) => !!k && k.v !== null;
  // The last schwa of a word of more than one sound is silent.
  const laatste = klanken[klanken.length - 1];
  if (klanken.length > 1 && laatste?.schwa && !laatste.nasaal) laatste.v = null;
  for (let i = klanken.length - 2; i >= 1; i--) {
    const k = klanken[i]!;
    if (k.schwa && !k.nasaal && klinker(klanken[i - 1]) && medeklinker(klanken[i + 1]) && klinker(klanken[i + 1])) k.v = null;
  }
  // The dot before a consonant is that consonant's n (m before p and b): हिंदी is *hindī*, कंबल *kambal*; पाँच stays *pāṁch*.
  const nasaal = (i: number) => {
    const volgende = klanken[i + 1]?.c;
    return !volgende || klanken[i]!.nasaal === "ँ" ? "ṁ" : /^[pbm]/.test(volgende) ? "m" : "n";
  };
  // च्छ is written *cch* (अच्छा *acchā*), not *chchh*.
  return klanken
    .map((k, i) => `${k.c ?? ""}${k.v ?? ""}${k.nasaal ? nasaal(i) : ""}`)
    .join("")
    .replace(/chchh/g, "cch");
}

/** A mechanical romanisation of a Devanagari text (see `woord`); the danda । becomes a full stop. */
export const transliteratie = (tekst: string): string =>
  tekst
    .replace(/॥|।/g, ".")
    .split(/(\s+|[.,!?;:—–-]+)/)
    .map((stuk) => (heeftSchrift(stuk) ? woord(stuk) : stuk))
    .join("");

/**
 * A loose key for a romanisation: what a learner types on a plain keyboard.
 * No accents (ā is a, ṭ is t), sh for ś and ṣ, v for w, a doubled letter
 * once, ee/ii as i and oo/uu as u, c(h)(h) as c, a nasal n after a vowel
 * dropped (hãĩ, haiṁ, hain and hai are one), ei as e (mein for meṁ), a y
 * between vowels and an a at the end of a word left out (chāhie and
 * chahiye, bhārtīy and bhartiya are one).
 */
export function los(s: string): string {
  return s
    .toLowerCase()
    .replace(/[śṣ]/g, "sh")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[.,!?;:'"‘’“”…()\-–—]/g, " ")
    .replace(/w/g, "v")
    .replace(/ee|ii/g, "i")
    .replace(/oo|uu/g, "u")
    .replace(/(.)\1+/g, "$1")
    .replace(/(?:ch*)+/g, "c")
    .replace(/z/g, "j")
    .replace(/f/g, "ph")
    .replace(/q/g, "k")
    .replace(/ei/g, "e")
    .replace(/ey(?=\s|$)/g, "e")
    .replace(/([aeiou])y(?=[aeiou])/g, "$1")
    .replace(/([aeiou])y(?=\s|$)/g, "$1i")
    .replace(/([^aeiou\s])a(?=\s|$)/g, "$1")
    .replace(/([aeiou])[nm](?=\s|$)/g, "$1")
    .replace(/([aeiou])[nm](?=[^aeiouy\s])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Whether a hand romanisation fits its Devanagari: the mechanical one and the
 * hand one have the same letters once both are loose and without their *a*
 * (where the machine and the hand disagree on the inherent vowel).
 */
export const klinktAls = (devanagari: string, romanisering: string): boolean => {
  const skelet = (s: string) => los(s).replace(/y/g, "i").replace(/a/g, "").replace(/\s+/g, "");
  return skelet(transliteratie(devanagari)) === skelet(romanisering);
};
