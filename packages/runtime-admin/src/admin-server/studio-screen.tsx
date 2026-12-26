import type { PageLayout, WidgetInstance } from "@imprint/content-core";
import { guardReads, localeReadOptions, userSubject } from "@imprint/content-core";
import {
  AddWidgetButton,
  CellChrome,
  InsertRowBar,
  PreviewAsPicker,
  RowChrome,
  StudioProvider,
  StudioSidebar,
  StudioTopBar,
  TranslateBar,
  WidgetShell,
} from "../admin/studio-parts";
import type { AdminContext } from "../admin-context";
import { viewTargetType } from "../default-view";
import { layoutRows } from "../layout";
import { Markdown } from "../markdown";
import { Widget, type WidgetContext } from "../page-renderer";
import { readOpts } from "../preview";
import type { PageDraft } from "../studio/layout-ops";
import type { AdminActions } from "./actions";
import { followedVersion, pageChanges, rowsOf } from "./compare-state";
import Link from "next/link";
import { translationsBehind } from "./translation-proposals";
import { ProposeBar } from "../admin/translation-changes";
import { draftKey, getDraft, setDraft } from "./drafts";
import { isOutdated } from "./translation-state";
import { availableTranslators } from "../translate/providers";
import { withAccessOptions, withLocaleOptions } from "../forms";
import { accessGroups } from "./members";
import { BesideTabs, isTranslatable, LanguageTabs, translationStart, translationState } from "./translations";

/**
 * Server half of the page studio: loads (or initialises) the draft, renders
 * the canvas with the *real* widget viewers inside the site's *real* chrome,
 * and hands selection, toolbars and sidebar to the client parts. Every draft
 * mutation triggers router.refresh(), which re-runs this component — that is
 * the "parameters aanpassen toont meteen het effect" loop.
 *
 * What the site supplies (`AdminContext.studio`): its viewers, its chrome
 * (one component around the canvas, design/fase-4 decision) and, optionally,
 * its widget editor. Everything else — drafts, forms, the widget context —
 * the package builds itself.
 *
 * With `beside`, a second language of the same page stands next to the
 * canvas, read only and row by row: the saved version of that language, to
 * translate from or to review against. Any pair of the site's languages.
 */
const changedMark = "border-l-4 border-accent pl-3";
const ChangedNote = () => (
  <p className="mb-2 text-xs font-semibold text-accent">Changed in the source since the version this translation follows</p>
);

export async function PageStudioScreen({
  admin,
  actions,
  slug,
  lang: givenLang,
  previewAs,
  beside: givenBeside,
}: {
  admin: AdminContext;
  actions: Pick<AdminActions, "studio" | "markTranslationCurrent" | "translations">;
  slug?: string;
  /** Absent = the site's base language. */
  lang?: string;
  /** When editing a default-view template, the sample item to bind as subject. */
  previewAs?: string;
  /** A second language to show next to the one being edited, read only. */
  beside?: string;
}) {
  const studio = admin.studio;
  if (!studio) {
    return (
      <p className="text-sm text-muted">
        This site has no studio: give the admin context a <code>studio</code> (viewers and chrome).
      </p>
    );
  }
  const session = (await admin.auth.editingSession())!; // the gate guarantees a session
  const store = admin.imprint.writableStore!;
  const { locales, defaultLocale } = admin.imprint;
  const lang = givenLang ?? defaultLocale;
  const key = draftKey(admin.imprint.id, session.name, slug, lang);

  // A page at slug "_view/<type>" is that content type's default view; while
  // editing it we bind a sample item as the subject so the preview fills in.
  const targetType = viewTargetType(slug);
  let subject: unknown;
  let samples: string[] = [];
  if (targetType) {
    const items = await store.listItems(targetType);
    samples = items.map((i) => i.slug);
    const chosen = previewAs ? items.find((i) => i.slug === previewAs) : items[0];
    subject = chosen?.data;
  }

  // The page's versions per language, on a site with more than one (the tabs above the canvas).
  const translations = slug && !targetType && isTranslatable(admin, "page") ? await translationState(admin, "page", slug) : null;

  let draft = getDraft(key);
  if (!draft) {
    const item = slug ? await store.getItem("page", slug, lang) : null;
    // No version in this language yet: a new translation starts as a copy of the base language's.
    const startFrom = !item && translations?.source && locales.includes(lang) ? translations.source : null;
    const data = (item?.data as Record<string, unknown>) ?? (startFrom ? translationStart(startFrom, lang) : null) ?? {
      slug: "",
      lang,
      title: "",
      description: "",
      draft: false,
    };
    const { body, layout, ...meta } = data as { body?: string; layout?: PageLayout } & Record<string, unknown>;
    draft = {
      meta,
      body: typeof body === "string" ? body : "",
      rows: layout ? layoutRows(layout) : [],
    } satisfies PageDraft;
    setDraft(key, draft);
  }

  // The canvas reads as the editor: restricted items included, drafts too.
  const who = userSubject(session.name, session.role);
  const ctx: WidgetContext = {
    store: admin.imprint.storeFor(who),
    writableStore: guardReads(store, who, admin.imprint.pdp),
    assets: admin.imprint.assets,
    readOptions: { ...(await readOpts()), includeDrafts: true },
    // A translation is previewed with the fixed texts of its own language.
    locale: locales.includes(lang) ? lang : admin.imprint.uiLocale,
    page: { slug: slug ?? String(draft.meta.slug ?? ""), title: String(draft.meta.title ?? "") },
  };
  // The language set next to the canvas: its saved version, read in its own language.
  const beside = givenBeside && givenBeside !== lang ? givenBeside : undefined;
  const besideItem = (beside && translations?.versions.find((v) => v.locale === beside)?.item) || null;
  const besideCtx: WidgetContext | null =
    beside && besideItem
      ? {
          ...ctx,
          readOptions: { ...localeReadOptions(beside, defaultLocale, await readOpts()), includeDrafts: true },
          locale: beside,
          pathPrefix: beside === defaultLocale ? undefined : `/${beside}`,
          page: { slug: slug!, title: String((besideItem.data as { title?: unknown }).title ?? "") },
        }
      : null;
  const besideRows = besideItem ? rowsOf(besideItem.data) : [];
  // Row next to row when both have the same build (a translation starts as a copy); else two columns of their own.
  const aligned =
    besideRows.length === draft.rows.length && besideRows.every((row, r) => row.cells.length === draft.rows[r]!.cells.length);
  // Next to the source of an outdated translation: what changed there since the version this one follows.
  const own = translations?.versions.find((v) => v.locale === lang);
  const changes =
    besideItem && translations?.source && beside === translations.source.lang && isOutdated(own?.item ?? null, translations.source, own?.follows)
      ? pageChanges(followedVersion(await store.listVersions("page", slug!, beside), own?.follows ?? null)?.data, besideItem.data)
      : null;
  // Machine translation on request: from the language set next to the canvas, else from the base language.
  const translateFrom = besideItem ? beside! : translations?.source && translations.source.lang !== lang ? translations.source.lang : undefined;
  const translators = translateFrom && actions.studio.translateDraft ? availableTranslators() : [];
  // On the base language: the translations that are behind, and the proposals that wait for review.
  const onSource = Boolean(slug && translations && actions.translations && lang === admin.imprint.defaultLocale);
  const behind = onSource ? await translationsBehind(admin, slug!) : [];
  const waiting = onSource ? ((await admin.imprint.users?.proposals("page", slug!)) ?? []).map((p) => p.lang) : [];
  const pageLang = typeof draft.meta.lang === "string" ? draft.meta.lang : lang;
  const widgetSchemas = admin.forms.widgets();
  const widgetLabel = (type: string) => widgetSchemas.find((w) => w.name === type)?.label ?? type;
  const title = targetType ? `Default view: ${targetType}` : String(draft.meta.title ?? "") || "Untitled";
  const Chrome = studio.chrome;

  /** Real viewer when the config validates; a friendly placeholder until then. */
  const preview = (widget: WidgetInstance, as: WidgetContext = ctx) => {
    let valid: WidgetInstance;
    try {
      valid = admin.imprint.widgets.parse(widget);
    } catch {
      return (
        <div className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
          <span className="font-medium text-foreground">{widgetLabel(widget.type)}</span> needs
          configuration — its settings are open in the sidebar.
        </div>
      );
    }
    return <Widget widget={valid} subject={subject} viewers={studio.viewers} ctx={as} />;
  };

  const two = besideItem ? "grid grid-cols-2 gap-6" : "";
  const besideBody = typeof (besideItem?.data as { body?: unknown } | undefined)?.body === "string" ? ((besideItem!.data as { body: string }).body) : "";

  /** One row of the canvas, with its toolbars. */
  const editRow = (row: PageDraft["rows"][number], r: number) => (
    <div key={r}>
      <RowChrome r={r} cellCount={row.cells.length}>
        <div
          className="grid items-start gap-3 lg:[grid-template-columns:var(--cols)]"
          style={{
            ["--cols" as string]: row.cells.map((cell) => `minmax(0,${cell.span}fr)`).join(" "),
          }}
        >
          {row.cells.map((cell, c) => (
            <CellChrome key={c} r={r} c={c} span={cell.span} canDelete={row.cells.length > 1}>
              {cell.widgets.map((widget, w) => (
                <WidgetShell key={w} path={{ r, c, w }} label={widgetLabel(widget.type)}>
                  {preview(widget)}
                </WidgetShell>
              ))}
              <AddWidgetButton r={r} c={c} widgetCount={cell.widgets.length} />
            </CellChrome>
          ))}
        </div>
      </RowChrome>
      <InsertRowBar at={r + 1} />
    </div>
  );

  /** The same row in the language set next to it: the real viewers, nothing to edit. */
  const besideRow = (r: number) => {
    const row = besideRows[r]!;
    return (
      <div key={r} lang={beside} className={`min-w-0 ${changes?.rows[r] ? changedMark : ""}`}>
        {changes?.rows[r] && <ChangedNote />}
        <div
          className="grid items-start gap-3 lg:[grid-template-columns:var(--cols)]"
          style={{ ["--cols" as string]: row.cells.map((cell) => `minmax(0,${cell.span}fr)`).join(" ") }}
        >
          {row.cells.map((cell, c) => (
            <div key={c} className="min-w-0 space-y-3">
              {cell.widgets.map((widget, w) => (
                <div key={w}>{preview(widget, besideCtx!)}</div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <StudioProvider
      // Another language is another draft: remount, so no field keeps the previous language's text.
      key={`${slug ?? ""}:${lang}`}
      slug={slug}
      lang={lang}
      meta={draft.meta}
      body={draft.body}
      rows={draft.rows}
      metaSchema={withLocaleOptions(withAccessOptions(admin.forms.content("page"), await accessGroups(admin)), locales)}
      widgetSchemas={widgetSchemas}
      actions={actions.studio}
      editor={studio.editor}
    >
      {/* data-wide: the admin shell lifts its reading-width cap for the studio */}
      <div data-wide="">
      <StudioTopBar isNew={!slug} />
      {slug && translations && <LanguageTabs type="page" slug={slug} current={lang} state={translations} markCurrent={actions.markTranslationCurrent} beside={beside} />}
      {slug && translations && <BesideTabs slug={slug} current={lang} beside={besideItem ? beside : undefined} state={translations} />}
      {slug && translateFrom && translators.length > 0 && (
        <TranslateBar slug={slug} lang={lang} from={translateFrom} services={translators} translate={actions.studio.translateDraft!} />
      )}
      {onSource && waiting.length > 0 && (
        <p className="mb-4 text-xs">
          <Link href={`/admin/page/changes/${slug}`} className="font-semibold underline underline-offset-2">
            Review the translation proposals ({waiting.join(", ")})
          </Link>
        </p>
      )}
      {onSource && (
        <ProposeBar
          slug={slug!}
          source={lang}
          behind={behind.filter((l) => !waiting.includes(l))}
          services={availableTranslators()}
          propose={actions.translations!.propose}
          reviewHref={`/admin/page/changes/${slug}`}
        />
      )}
      {!locales.includes(pageLang) && (
        <p role="alert" className="mb-4 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm">
          <span className="font-semibold">Language:</span> this page is stored as <code>{pageLang}</code>, and this site
          has {locales.length === 1 ? "only" : ""} <code>{locales.join(", ")}</code>.{" "}
          {pageLang === "en"
            ? "It is shown for now, as a page from before the site had its own language."
            : "Visitors do not see it."}{" "}
          Set <em>lang</em> to <code>{defaultLocale}</code> in the page settings and save.
        </p>
      )}
      {targetType && <PreviewAsPicker lang={lang} current={previewAs} samples={samples} />}
      <div className="flex items-start gap-4">
        <StudioSidebar />

        <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-line">
          <div className="flex min-h-[60vh] flex-col bg-background">
            <Chrome locale={locales.includes(lang) ? lang : undefined}>
              <div className={two}>
                {besideItem && (
                  <div lang={beside} className="min-w-0">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{beside} · read only</p>
                    <div className={changes?.title ? changedMark : ""}>
                      <h2 className="text-3xl font-semibold tracking-tight">{String((besideItem.data as { title?: unknown }).title ?? "")}</h2>
                    </div>
                    {besideBody && (
                      <div className={`mt-4 max-w-3xl ${changes?.body ? changedMark : ""}`}>
                        {changes?.body && <ChangedNote />}
                        <Markdown>{besideBody}</Markdown>
                      </div>
                    )}
                  </div>
                )}
                <div className="min-w-0">
                  {besideItem && <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{lang} · editing</p>}
                  <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
                  {draft.body && (
                    <div className="mt-4 max-w-3xl">
                      <Markdown>{draft.body}</Markdown>
                    </div>
                  )}
                </div>
              </div>
              {besideItem && aligned ? (
                <div className="mt-6">
                  {draft.rows.length === 0 && <InsertRowBar at={0} prominent />}
                  {draft.rows.map((row, r) => (
                    <div key={r} className={`${two} border-t border-line pt-4 ${r > 0 ? "mt-4" : ""}`}>
                      {besideRow(r)}
                      <div className="min-w-0">
                        {r === 0 && <InsertRowBar at={0} />}
                        {editRow(row, r)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {besideItem && besideRows.length + draft.rows.length > 0 && (
                    <p className="mt-4 text-xs text-muted">The two versions have a different build; the rows are not set next to each other.</p>
                  )}
                  <div className={`mt-6 ${two}`}>
                    {besideItem && <div className="min-w-0 space-y-6">{besideRows.map((_, r) => besideRow(r))}</div>}
                    <div className="min-w-0">
                      {draft.rows.length === 0 && <InsertRowBar at={0} prominent />}
                      {draft.rows.length > 0 && <InsertRowBar at={0} />}
                      {draft.rows.map((row, r) => editRow(row, r))}
                    </div>
                  </div>
                </>
              )}
            </Chrome>
          </div>
        </div>
      </div>
      </div>
    </StudioProvider>
  );
}
