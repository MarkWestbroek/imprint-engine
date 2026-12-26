import { z } from "zod";

/**
 * A score as data (the `score` widget): which voice plays which note when.
 * One JSON file in the media library, made by whoever made the music. React-
 * free, so a producer can validate with it too.
 *
 * Times are seconds from the start of the recording or film. A name is a
 * plain text or one text per language, so one file serves every language.
 */

/** "Flute", or `{ "nl": "Fluit", "en": "Flute" }`. */
const ScoreName = z.union([z.string().min(1), z.record(z.string(), z.string().min(1)).refine((r) => Object.keys(r).length > 0, "Give at least one language")]);
export type ScoreName = z.infer<typeof ScoreName>;

/** Whether `new URL` takes it: the viewer builds links with it, and an address it refuses would take the page down. */
export function isWebAddress(value: string, base?: string): boolean {
  try {
    return /^https?:$/.test(new URL(value, base).protocol);
  } catch {
    return false;
  }
}

/** A file next to the score: a library asset, a path on the site, or a full address. */
const fileRef = z
  .string()
  .refine((v) => /^asset:./.test(v) || (/^(\/(?![/\\])|https?:\/\/)/.test(v) && isWebAddress(v, "https://site.invalid")), "Use asset:<slug>, a path starting with / or an http(s) address");

/** [start, duration, MIDI note, velocity] */
const ScoreNote = z.tuple([z.number().min(0), z.number().positive(), z.number().min(0).max(127), z.number().min(0).max(127)]);
export type ScoreNote = z.infer<typeof ScoreNote>;

const ScoreVoice = z.object({
  name: ScoreName,
  /** The sound's slug in the patch library; without it the name is no link. */
  patch: z.string().regex(/^[\w-]+$/).optional(),
  /** Knobs that differ from the patch: "module.control=value". */
  set: z.array(z.string().regex(/^[^.=\s]+\.[^.=\s]+=\S+$/, 'Write "module.control=value"')).default([]),
  /** This voice's part as a .mid. */
  midi: fileRef.optional(),
  notes: z.array(ScoreNote).max(20_000),
});
export type ScoreVoice = z.infer<typeof ScoreVoice>;

export const ScoreSchema = z.object({
  type: z.literal("imprint-score"),
  version: z.literal(1),
  /** Length in seconds. */
  duration: z.number().positive(),
  /** The parts of the piece; each runs until the next one starts. */
  sections: z
    .array(z.object({ t: z.number().min(0), name: ScoreName, /** Its separate tracks, a .mmbsong.zip. */ song: fileRef.optional() }))
    .default([])
    .transform((s) => [...s].sort((a, b) => a.t - b.t)),
  /** One moment worth pointing at. */
  accent: z.object({ t: z.number().min(0), name: ScoreName }).optional(),
  voices: z.array(ScoreVoice).min(1).max(64),
});
export type Score = z.infer<typeof ScoreSchema>;

/** Text of a score file → the score, or an Error that says what is wrong and where. */
export function parseScore(text: string): Score {
  let doc: unknown;
  try {
    doc = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("The score is not valid JSON");
  }
  const parsed = ScoreSchema.safeParse(doc);
  if (parsed.success) return parsed.data;
  const shown = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".") || "score"}: ${i.message}`);
  const more = parsed.error.issues.length - shown.length;
  throw new Error(shown.join("; ") + (more > 0 ? `; and ${more} more` : ""));
}

export function scoreName(name: ScoreName, locale = "en"): string {
  return typeof name === "string" ? name : (name[locale] ?? name.en ?? Object.values(name)[0]!);
}

// ---- links to the editor ----------------------------------------------------

function editorLink(base: string, params: [string, string][], locale?: string): string {
  const url = new URL(base);
  for (const [key, value] of params) url.searchParams.append(key, value);
  // The editor speaks Dutch and English; anyone else gets English.
  if ((locale ?? "en") !== "nl") url.searchParams.set("lang", "en");
  return url.toString();
}

const sets = (voice: Pick<ScoreVoice, "set">): [string, string][] => voice.set.map((s) => ["set", s]);

/** The sound of a voice, ready to play. */
export const soundLink = (base: string, voice: Pick<ScoreVoice, "patch" | "set">, locale?: string): string | undefined =>
  voice.patch ? editorLink(base, [["patch", voice.patch], ["mode", "play"], ...sets(voice)], locale) : undefined;

/** The sound with its part from the piece; `midi` is a full address. */
export const partLink = (base: string, voice: Pick<ScoreVoice, "patch" | "set">, midi: string | undefined, locale?: string): string | undefined =>
  voice.patch && midi ? editorLink(base, [["patch", voice.patch], ["midi", midi], ...sets(voice)], locale) : undefined;

/** A section as separate tracks; `song` is a full address. */
export const songLink = (base: string, song: string | undefined, locale?: string): string | undefined =>
  song ? editorLink(base, [["song", song]], locale) : undefined;
