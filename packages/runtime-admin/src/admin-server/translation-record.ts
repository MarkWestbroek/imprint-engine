import { TranslationSchema, translationKey, type ContentType, type Translation, type WritableContentStore } from "@imprint/content-core";

/**
 * The record of which source version a translation follows (content-core
 * `TranslationSchema`), read and written through the store, so it has a
 * history of its own: when a translation was made and each time it was checked.
 */

/** The record of one translation, or null (an older translation, or none). */
export async function translationRecord(store: WritableContentStore, type: ContentType, slug: string, lang: string): Promise<Translation | null> {
  const record = await store.getItem("translation", translationKey(type, slug, lang));
  const parsed = record ? TranslationSchema.safeParse(record.data) : null;
  return parsed?.success ? parsed.data : null;
}

/** Every record, by `translationKey`: for a list of many items. */
export async function translationRecords(store: WritableContentStore): Promise<Map<string, Translation>> {
  const out = new Map<string, Translation>();
  for (const record of await store.listItems("translation")) {
    const parsed = TranslationSchema.safeParse(record.data);
    if (parsed.success) out.set(translationKey(parsed.data.type, parsed.data.item, parsed.data.lang), parsed.data);
  }
  return out;
}

/** The translation `type/slug` in `lang` follows the current version of the source in `sourceLang`. False when there is no source. */
export async function recordTranslation(
  store: WritableContentStore,
  type: ContentType,
  slug: string,
  lang: string,
  sourceLang: string,
  by: string
): Promise<boolean> {
  if (lang === sourceLang) return false;
  const source = await store.getItem(type, slug, sourceLang);
  if (!source || source.lang !== sourceLang) return false;
  const data: Translation = { type, item: slug, lang, source: { lang: sourceLang, version: source.txFrom.toISOString() } };
  await store.putItem("translation", translationKey(type, slug, lang), data, { by });
  return true;
}
