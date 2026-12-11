import { readOpts } from "@imprint/runtime-admin";
import type { WidgetContext } from "@imprint/runtime-admin";
import { imprint } from "@/lib/content";
import { pageReadOptions, pathPrefix } from "@/lib/locale";

/**
 * The WidgetContext for this site (architecture.md §3): the visitor's stores
 * plus the read options of the as-of preview (the admin's Time travel).
 * With a `locale` (a page under /en): the texts, the links and the reads of
 * the widgets in that language.
 */
export async function widgetContext(locale?: string): Promise<WidgetContext> {
  const base = { store: imprint.store, writableStore: imprint.writableStore };
  if (!locale) return { ...base, readOptions: await readOpts(), locale: imprint.uiLocale };
  return { ...base, readOptions: await pageReadOptions(locale), locale, pathPrefix: pathPrefix(locale) };
}
