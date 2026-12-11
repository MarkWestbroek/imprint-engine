/**
 * Ages that keep themselves up to date: a page writes `{{leeftijd:1969}}`,
 * `{{leeftijd:1969-03}}` or `{{leeftijd:1969-03-15}}` in its markdown, and the
 * text viewer shows the age. Worked out on the server only, so a birth date
 * never appears in the page; the pages revalidate once a day
 * (`revalidate` in the page routes), which keeps the age current.
 *
 * With only a year the birthday counts as 1 January, with a month as the
 * first of that month: a year alone can be one too high for part of the year.
 */

/** `{{leeftijd:YYYY[-MM[-DD]]}}` in markdown. */
export const LEEFTIJD_TOKEN = /\{\{\s*leeftijd:(\d{4}(?:-\d{2}(?:-\d{2})?)?)\s*\}\}/g;

/** The marker the text viewer turns a token into: inline code, which its `code` renderer picks up. */
export const LEEFTIJD_CODE = /^leeftijd:(\d{4}(?:-\d{2}(?:-\d{2})?)?)$/;

/** Rewrite the tokens to inline code (`leeftijd:1969-03`), for the markdown renderer. */
export const leeftijdNaarCode = (markdown: string) => markdown.replace(LEEFTIJD_TOKEN, (_m, datum: string) => `\`leeftijd:${datum}\``);

/** The age in whole years on `op` of someone born on `geboren` (YYYY, YYYY-MM or YYYY-MM-DD). */
export function leeftijd(geboren: string, op: Date): number {
  const [jaar, maand = 1, dag = 1] = geboren.split("-").map(Number) as [number, number?, number?];
  const nogNietJarig = op.getMonth() + 1 < maand || (op.getMonth() + 1 === maand && op.getDate() < dag);
  return op.getFullYear() - jaar - (nogNietJarig ? 1 : 0);
}
