import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { AdminContext } from "../admin-context";
import type { AdminActions } from "./actions";
import { translationKey } from "@imprint/content-core";
import { ItemList } from "../admin/item-list";
import type { ListItem } from "../admin/list-rows";
import { translationRecords } from "./translation-record";
import { isOutdated, isTranslatable } from "./translations";

function title(data: unknown, slug: string): string {
  const d = data as Record<string, unknown>;
  return String(d.title ?? d.name ?? slug);
}

/**
 * The generic list of one content type: every current item, with edit, history
 * and delete. On a site with more languages an item is one row with its
 * languages behind it (`ItemList` reads the chosen language from `?lang=`).
 */
export async function ListScreen({
  admin,
  type,
  actions,
}: {
  admin: AdminContext;
  type: string;
  actions: Pick<AdminActions, "deleteItem">;
}) {
  if (!admin.imprint.contentTypes.has(type, "listable")) notFound();
  const records = await admin.imprint.writableStore!.listItems(type);
  const translatable = isTranslatable(admin, type);
  const { locales, defaultLocale } = admin.imprint;
  const source = (slug: string) => records.find((i) => i.slug === slug && i.lang === defaultLocale) ?? null;
  const follows = translatable ? await translationRecords(admin.imprint.writableStore!) : new Map();
  const items: ListItem[] = records.map((item) => ({
    id: String(item.id),
    slug: item.slug,
    lang: item.lang,
    title: title(item.data, item.slug),
    validFrom: item.validFrom.toISOString(),
    savedAt: item.txFrom.toISOString(),
    createdBy: item.createdBy ?? null,
    outdated: translatable && isOutdated(item, source(item.slug), follows.get(translationKey(type, item.slug, item.lang))),
  }));

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold capitalize tracking-tight">{type}s</h1>
        <Link
          href={`/admin/${type}/edit`}
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-background hover:bg-accent-strong"
        >
          + New {type}
        </Link>
      </div>
      {/* useSearchParams in ItemList wants a boundary */}
      <Suspense>
        <ItemList type={type} items={items} locales={locales} defaultLocale={defaultLocale} translatable={translatable} deleteAction={actions.deleteItem} />
      </Suspense>
    </div>
  );
}
