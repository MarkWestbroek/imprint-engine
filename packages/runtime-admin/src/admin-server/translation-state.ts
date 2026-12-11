import type { ContentRecord, Translation } from "@imprint/content-core";

/** The pure half of translations in the admin (translations.tsx): no React, no store. */

/**
 * A translation is outdated when the source has a later version than the one
 * it follows. With a record (`Translation`, written when the translation was
 * made or checked) that is the exact source version; without one (older
 * translations) the moments of both versions are compared, as before.
 */
export function isOutdated(translation: ContentRecord | null, source: ContentRecord | null, follows?: Translation | null): boolean {
  if (!translation || !source || translation.lang === source.lang) return false;
  if (follows && follows.source.lang === source.lang) return source.txFrom.getTime() > new Date(follows.source.version).getTime();
  return source.txFrom.getTime() > translation.txFrom.getTime();
}

/** The data a new translation starts with: a copy of the source in the new language, as a draft where the type has drafts. */
export function translationStart(source: ContentRecord, lang: string): Record<string, unknown> {
  const data = { ...(source.data as Record<string, unknown>) };
  if ("lang" in data) data.lang = lang;
  if ("draft" in data) data.draft = true;
  return data;
}
