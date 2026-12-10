import { latijn, type Uitspraak } from "./schrift";

/**
 * The romanisation under a text in a script the learner cannot read yet
 * (schrift.ts): small and grey, so the script stays the text. Nothing for a
 * text in Latin letters. No hooks: the server viewers and the exercises both
 * use it.
 */
export function Latijn({ tekst, taal, uitspraak, inline = false }: { tekst: string; taal: string; uitspraak?: Uitspraak; inline?: boolean }) {
  const rom = latijn(uitspraak, tekst);
  if (!rom) return null;
  return (
    <span lang={`${taal}-Latn`} className={`${inline ? "ml-2" : "block"} text-sm font-normal italic text-muted`}>
      {rom}
    </span>
  );
}
