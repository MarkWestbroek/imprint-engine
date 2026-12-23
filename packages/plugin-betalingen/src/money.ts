/** Money is whole cents everywhere; text only at the edges. Euros only (the first version). */

/** "12", "12.50" or "12,50" as cents; null when it is not a price. */
export function parsePrice(text: string): number | null {
  const m = /^(\d{1,5})(?:[.,](\d{2}))?$/.exec(text.trim());
  return m ? Number(m[1]) * 100 + Number(m[2] ?? 0) : null;
}

/** 1250 as "12.50", the way Mollie writes amounts. */
export const amountValue = (cents: number): string => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;

export const formatMoney = (cents: number, locale: string): string =>
  new Intl.NumberFormat(locale === "en" ? "en-IE" : locale, { style: "currency", currency: "EUR" }).format(cents / 100);
