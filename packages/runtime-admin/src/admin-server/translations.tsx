import { LocalTime } from "../admin/local-time";
import Link from "next/link";
import { LANGUAGE_TYPES, type ContentRecord, type ContentType, type Translation } from "@imprint/content-core";
import type { AdminContext } from "../admin-context";
import { translationRecord } from "./translation-record";
import { isOutdated } from "./translation-state";

export { isOutdated, translationStart } from "./translation-state";

/**
 * Translations in the admin (design/meertaligheid.md layer 4). A translation
 * is the same item (type + slug) under another language, with its own
 * history. Nothing here writes: "making a translation" is opening the item in
 * a language it does not have yet, which starts the form from the version in
 * the base language; the ordinary Save creates it.
 */

/** Whether items of this type have translations on this site: a type with a language, on a site with more than one. */
export function isTranslatable(admin: AdminContext, type: ContentType): boolean {
  return admin.imprint.locales.length > 1 && LANGUAGE_TYPES.includes(type);
}

export type TranslationState = {
  /** The site's languages, each with the current version of the item in it (or none), and the source version it follows. */
  versions: { locale: string; item: ContentRecord | null; follows: Translation | null }[];
  /** The version a new translation starts from: the base language's, else the first there is. */
  source: ContentRecord | null;
};

/** The versions of one item per language of the site. */
export async function translationState(admin: AdminContext, type: ContentType, slug: string): Promise<TranslationState> {
  const store = admin.imprint.writableStore!;
  const versions = await Promise.all(
    admin.imprint.locales.map(async (locale) => ({
      locale,
      item: await store.getItem(type, slug, locale),
      follows: await translationRecord(store, type, slug, locale),
    }))
  );
  const source = versions.find((v) => v.locale === admin.imprint.defaultLocale)?.item ?? versions.find((v) => v.item)?.item ?? null;
  return { versions, source };
}

const when = (date: Date) => <LocalTime at={date} />;

/**
 * The language tabs above an item's form and in the studio: one per language
 * of the site. A language without a version yet is offered as "+ en"; the
 * notices below say what opening it means and when a translation is behind.
 */
export function LanguageTabs({
  type,
  slug,
  current,
  state,
  markCurrent,
  beside,
}: {
  type: string;
  slug: string;
  current: string;
  state: TranslationState;
  /** The site's action "this translation follows the source again"; without it, no button. */
  markCurrent?: (formData: FormData) => Promise<void>;
  /** The studio's second language: kept when switching; switching to it swaps the two. */
  beside?: string;
}) {
  const own = state.versions.find((v) => v.locale === current);
  const here = own?.item ?? null;
  const follows = own?.follows ?? null;
  return (
    <div className="mb-4">
      <nav aria-label="Languages" className="flex flex-wrap items-center gap-2 text-sm">
        {state.versions.map(({ locale, item }) =>
          locale === current ? (
            <span key={locale} aria-current="page" className="rounded-md bg-accent px-3 py-1 font-semibold text-background">
              {locale}
              {!item && " (new)"}
            </span>
          ) : (
            <Link
              key={locale}
              href={`/admin/${type}/edit/${slug}?lang=${locale}${beside ? `&beside=${beside === locale ? current : beside}` : ""}`}
              className="rounded-md border border-line px-3 py-1 text-muted hover:border-accent hover:text-foreground"
            >
              {item ? locale : `+ ${locale}`}
              {isOutdated(item, state.source, state.versions.find((v) => v.locale === locale)?.follows) && " ⚠"}
            </Link>
          )
        )}
        {state.versions.filter((v) => v.item).length > 1 && (
          <Link
            href={`/admin/${type}/compare/${slug}${current !== state.source?.lang ? `?lang=${current}` : ""}`}
            className="ml-auto text-xs text-muted underline-offset-2 hover:text-foreground hover:underline"
          >
            Side by side
          </Link>
        )}
      </nav>
      {!here && state.source && (
        <p role="status" className="mt-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm">
          <span className="font-semibold">New translation:</span> there is no <code>{current}</code> version yet. This starts
          as a copy of the <code>{state.source.lang}</code> version{"draft" in (state.source.data as object) ? ", as a draft" : ""}.
          Nothing is saved until you save.
        </p>
      )}
      {isOutdated(here, state.source, follows) && state.source && here && (
        <div role="status" className="mt-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm">
          <p>
            <span className="font-semibold">Outdated:</span> the <code>{state.source.lang}</code> version was changed on{" "}
            {when(state.source.txFrom)}, after the version this translation follows (
            {when(follows ? new Date(follows.source.version) : here.txFrom)}).{" "}
            <Link href={`/admin/${type}/history/${slug}?lang=${state.source.lang}`} className="underline">
              See what changed
            </Link>
            .{" "}
            {markCurrent
              ? "Saving the translation does not change this: when it says what the source says again, mark it below."
              : "Saving this translation marks it as up to date."}
          </p>
          {markCurrent && (
            <form action={markCurrent} className="mt-2">
              <input type="hidden" name="type" value={type} />
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="lang" value={current} />
              <button type="submit" className="rounded-md border border-line px-3 py-1 text-xs font-semibold hover:border-accent">
                Checked: follows the {state.source.lang} version of {when(state.source.txFrom)}
              </button>
            </form>
          )}
        </div>
      )}
      {follows && here && state.source && !isOutdated(here, state.source, follows) && (
        <p className="mt-2 text-xs text-muted">
          Follows the <code>{follows.source.lang}</code> version of {when(new Date(follows.source.version))}.
        </p>
      )}
    </div>
  );
}

/**
 * The studio's choice of a second language to set next to the one being
 * edited (read only): every other language that has a version, and "off".
 * Nothing to choose from = nothing shown.
 */
export function BesideTabs({ slug, current, beside, state }: { slug: string; current: string; beside?: string; state: TranslationState }) {
  const others = state.versions.filter((v) => v.item && v.locale !== current).map((v) => v.locale);
  if (others.length === 0) return null;
  const tab = "rounded-md border border-line px-2.5 py-0.5 text-muted hover:border-accent hover:text-foreground";
  const on = "rounded-md border border-accent px-2.5 py-0.5 font-semibold text-foreground";
  const href = (l?: string) => `/admin/page/edit/${slug}?lang=${current}${l ? `&beside=${l}` : ""}`;
  return (
    <nav aria-label="Language next to this one" className="mb-4 flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted">Show next to it:</span>
      {beside ? (
        <Link href={href()} className={tab}>
          off
        </Link>
      ) : (
        <span aria-current="true" className={on}>
          off
        </span>
      )}
      {others.map((l) =>
        l === beside ? (
          <span key={l} aria-current="true" className={on}>
            {l}
          </span>
        ) : (
          <Link key={l} href={href(l)} className={tab}>
            {l}
          </Link>
        )
      )}
    </nav>
  );
}
