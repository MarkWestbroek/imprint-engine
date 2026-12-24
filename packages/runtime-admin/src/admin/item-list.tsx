"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ALL_VERSIONS, listRows, ownValidity, type ListItem } from "./list-rows";
import { LocalTime } from "./local-time";

/**
 * The table of the admin's item list. On a site with more languages an item
 * is one row, shown in the language chosen above the table (`?lang=`, the
 * site's base language by default), with its other languages behind it;
 * "All versions" is the flat list, one row per language version.
 */
export function ItemList({
  type,
  items,
  locales,
  defaultLocale,
  translatable,
  deleteAction,
}: {
  type: string;
  items: ListItem[];
  locales: string[];
  defaultLocale: string;
  /** Items of this type have translations on this site. */
  translatable: boolean;
  deleteAction: (formData: FormData) => Promise<void>;
}) {
  const asked = useSearchParams().get("lang");
  const lang = !translatable ? ALL_VERSIONS : asked === ALL_VERSIONS || (asked && locales.includes(asked)) ? asked : defaultLocale;
  const flat = lang === ALL_VERSIONS;
  const rows = listRows(items, lang, defaultLocale);
  const tab = (on: boolean) =>
    on ? "rounded-md bg-accent px-3 py-1 font-semibold text-background" : "rounded-md border border-line px-3 py-1 text-muted hover:border-accent hover:text-foreground";
  const chip = "rounded border border-line px-1.5 py-0.5 text-xs text-muted hover:border-accent hover:text-foreground";
  const badge = "ml-2 rounded-full border border-line px-2 py-0.5 text-xs font-normal text-muted";

  return (
    <>
      {translatable && (
        <nav aria-label="Language of the list" className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs uppercase tracking-wide text-muted">Language</span>
          {locales.map((l) =>
            l === lang ? (
              <span key={l} aria-current="true" className={tab(true)}>
                {l}
              </span>
            ) : (
              <Link key={l} href={`/admin/${type}?lang=${l}`} className={tab(false)}>
                {l}
              </Link>
            )
          )}
          {flat ? (
            <span aria-current="true" className={`ml-2 ${tab(true)}`}>
              All versions
            </span>
          ) : (
            <Link href={`/admin/${type}?lang=${ALL_VERSIONS}`} className={`ml-2 ${tab(false)}`} title="One row per language version">
              All versions
            </Link>
          )}
          <span className="ml-auto text-xs text-muted">
            {new Set(items.map((i) => i.slug)).size} {type}s{flat ? `, ${items.length} versions` : ""}
          </span>
        </nav>
      )}

      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
            <th className="py-2 pr-4">Title</th>
            <th className="py-2 pr-4">Slug</th>
            {(flat || !translatable) && <th className="py-2 pr-4">Lang</th>}
            {translatable && <th className="py-2 pr-4">{flat ? "Translations" : "Other languages"}</th>}
            <th className="py-2 pr-4">Saved</th>
            <th className="py-2 pr-4">By</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ slug, shown, inLang, versions }) => {
            const rowLang = flat ? shown.lang : lang;
            const edit = `/admin/${type}/edit/${slug}?lang=${rowLang}`;
            return (
              <tr key={flat ? shown.id : slug} className="border-b border-line">
                <td className="py-2.5 pr-4 font-medium">
                  <Link href={edit} className={inLang ? "hover:underline" : "text-muted hover:underline"}>
                    {shown.title}
                  </Link>
                  {!inLang && <span className={badge}>no {rowLang} version yet</span>}
                  {inLang && !flat && shown.outdated && (
                    <span className={badge} title={`The ${defaultLocale} version was changed after this translation`}>
                      outdated
                    </span>
                  )}
                </td>
                <td className="py-2.5 pr-4 font-mono text-xs text-muted">{slug}</td>
                {(flat || !translatable) && (
                  <td className="py-2.5 pr-4 text-muted">
                    {shown.lang}
                    {translatable && shown.outdated && (
                      <span className={badge} title={`The ${defaultLocale} version was changed after this translation`}>
                        outdated
                      </span>
                    )}
                  </td>
                )}
                {translatable && (
                  <td className="py-2.5 pr-4">
                    <span className="flex flex-wrap gap-1.5">
                      {locales
                        .filter((l) => l !== rowLang)
                        .map((l) => {
                          const v = versions[l];
                          return (
                            <Link
                              key={l}
                              href={`/admin/${type}/edit/${slug}?lang=${l}`}
                              className={chip}
                              title={!v ? `Make the ${l} version` : v.outdated ? `The ${defaultLocale} version was changed after this translation` : undefined}
                            >
                              {!v ? `+ ${l}` : v.outdated ? `${l} ⚠` : `${l} ✓`}
                            </Link>
                          );
                        })}
                    </span>
                  </td>
                )}
                <td className="py-2.5 pr-4 text-muted">
                  {inLang ? (
                    <>
                      <LocalTime at={shown.savedAt} />
                      {ownValidity(shown) && (
                        <span className="block text-xs">
                          valid from <LocalTime at={shown.validFrom} />
                        </span>
                      )}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2.5 pr-4 text-muted">{inLang ? (shown.createdBy ?? "—") : "—"}</td>
                <td className="py-2.5 text-right">
                  <span className="flex justify-end gap-2">
                    <Link href={edit} className="rounded border border-line px-2 py-1 hover:border-accent">
                      {inLang ? "Edit" : "Translate"}
                    </Link>
                    {inLang && (
                      <>
                        <Link href={`/admin/${type}/history/${slug}?lang=${rowLang}`} className="rounded border border-line px-2 py-1 text-muted hover:border-accent">
                          History
                        </Link>
                        <form action={deleteAction}>
                          <input type="hidden" name="type" value={type} />
                          <input type="hidden" name="slug" value={slug} />
                          <input type="hidden" name="lang" value={shown.lang} />
                          <button
                            className="rounded border border-line px-2 py-1 text-muted hover:border-red-400 hover:text-red-400"
                            title={translatable ? `Deletes the ${shown.lang} version only` : undefined}
                          >
                            Delete{translatable && !flat ? ` ${shown.lang}` : ""}
                          </button>
                        </form>
                      </>
                    )}
                  </span>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="py-6 text-center text-muted">
                Nothing here yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
