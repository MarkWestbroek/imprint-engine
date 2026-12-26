import { LocalTime } from "../admin/local-time";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { guardReads, localeReadOptions, userSubject, type ContentRecord, type WidgetInstance } from "@imprint/content-core";
import type { AdminContext } from "../admin-context";
import { Markdown } from "../markdown";
import { Widget, type WidgetContext } from "../page-renderer";
import { readOpts } from "../preview";
import { fieldChanges, followedVersion, pageChanges, rowsOf } from "./compare-state";
import { translationRecord } from "./translation-record";
import { isOutdated } from "./translation-state";
import { isTranslatable } from "./translations";

/**
 * Two languages of one item side by side (design/meertaligheid.md layer 4),
 * to check a translation. A page is rendered twice with the site's real
 * viewers, one column per language; a translation starts as a copy, so the
 * rows usually match and are set next to each other, row by row, which keeps
 * a long page aligned. Where the structure differs, the two columns stand on
 * their own. What changed in the source since the version the translation
 * follows is marked. Other types show their fields side by side. Read only:
 * the language tabs lead to the editors.
 */

const when = (date: Date) => <LocalTime at={date} />;

const changedMark = "border-l-4 border-accent pl-3";
const ChangedNote = () => (
  <p className="mb-2 text-xs font-semibold text-accent">Changed in the source since the version this translation follows</p>
);

export async function CompareScreen({
  admin,
  type,
  slug,
  lang,
}: {
  admin: AdminContext;
  type: string;
  slug: string;
  /** The translation to check; absent = the first language after the base. */
  lang?: string;
}) {
  if (!admin.imprint.contentTypes.has(type, "editable") || !isTranslatable(admin, type)) notFound();
  const session = (await admin.auth.editingSession())!; // the gate guarantees a session
  const store = admin.imprint.writableStore!;
  const { locales, defaultLocale } = admin.imprint;
  const right = lang && locales.includes(lang) && lang !== defaultLocale ? lang : locales.find((l) => l !== defaultLocale)!;
  const left = defaultLocale;

  const [source, translation] = await Promise.all([store.getItem(type, slug, left), store.getItem(type, slug, right)]);
  if (!source && !translation) notFound();
  const follows = await translationRecord(store, type, slug, right);
  const then = follows && source ? followedVersion(await store.listVersions(type, slug, left), follows) : null;
  const outdated = isOutdated(translation, source, follows);

  const header = (
    <div className="mb-4">
      <p className="text-sm text-muted">
        <Link href={`/admin/${type}`} className="hover:text-foreground">
          ← {type}s
        </Link>
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Side by side: {type} {slug}
      </h1>
      <nav aria-label="Languages" className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">
          <code>{left}</code> next to
        </span>
        {locales
          .filter((l) => l !== left)
          .map((l) =>
            l === right ? (
              <span key={l} aria-current="page" className="rounded-md bg-accent px-3 py-1 font-semibold text-background">
                {l}
              </span>
            ) : (
              <Link key={l} href={`/admin/${type}/compare/${slug}?lang=${l}`} className="rounded-md border border-line px-3 py-1 text-muted hover:border-accent hover:text-foreground">
                {l}
              </Link>
            )
          )}
        <span className="ml-auto flex gap-3">
          <Link href={editHref(type, slug, left)} className="underline-offset-2 hover:underline">
            Edit {left}
          </Link>
          <Link href={editHref(type, slug, right)} className="underline-offset-2 hover:underline">
            {translation ? `Edit ${right}` : `Translate into ${right}`}
          </Link>
        </span>
      </nav>
      <p className="mt-3 text-sm text-muted">
        {!translation
          ? `There is no ${right} version yet.`
          : follows
            ? (
              <>
                The {right} version follows the {left} version of {when(new Date(follows.source.version))}
                {outdated ? "; the source changed since: the marked parts." : ", the current one."}
              </>
            )
            : `It is not known which ${left} version the ${right} version follows (a translation from before this was recorded).`}
      </p>
    </div>
  );

  if (type !== "page") {
    const changed = outdated ? fieldChanges(then?.data, source?.data) : null;
    const a = (source?.data ?? {}) as Record<string, unknown>;
    const b = (translation?.data ?? {}) as Record<string, unknown>;
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    return (
      <div data-wide="">
        {header}
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="w-40 py-2 pr-4">Field</th>
              <th className="py-2 pr-4">{left}</th>
              <th className="py-2">{right}</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k} className="border-b border-line align-top">
                <td className="py-2 pr-4 font-mono text-xs text-muted">{k}</td>
                <td className={`py-2 pr-4 ${changed?.has(k) ? changedMark : ""}`}>
                  <FieldValue value={a[k]} />
                </td>
                <td className="py-2">
                  <FieldValue value={b[k]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // Each column reads as the editor, in its own language: restricted items and drafts included.
  const who = userSubject(session.name, session.role);
  const base = await readOpts();
  const ctxFor = (locale: string, record: ContentRecord | null): WidgetContext => ({
    store: admin.imprint.storeFor(who),
    writableStore: guardReads(store, who, admin.imprint.pdp),
    assets: admin.imprint.assets,
    readOptions: { ...localeReadOptions(locale, defaultLocale, base), includeDrafts: true },
    locale,
    pathPrefix: locale === defaultLocale ? undefined : `/${locale}`,
    page: { slug, title: String((record?.data as { title?: unknown } | null)?.title ?? "") },
  });
  const viewers = admin.studio?.viewers ?? {};
  const render = (widget: WidgetInstance, ctx: WidgetContext) => {
    try {
      return <Widget widget={admin.imprint.widgets.parse(widget)} viewers={viewers} ctx={ctx} />;
    } catch {
      return <p className="rounded-xl border border-dashed border-line p-3 text-sm text-muted">{widget.type}: not configured</p>;
    }
  };
  const ctxLeft = ctxFor(left, source);
  const ctxRight = ctxFor(right, translation);
  const changes = outdated ? pageChanges(then?.data, source?.data) : null;
  const rowsLeft = rowsOf(source?.data);
  const rowsRight = rowsOf(translation?.data);
  // Rows side by side when both have the same build (a translation starts as a copy); else two columns of their own.
  const aligned = rowsLeft.length === rowsRight.length && rowsLeft.every((row, r) => row.cells.length === rowsRight[r]!.cells.length);

  const Row = ({ row, ctx }: { row: (typeof rowsLeft)[number]; ctx: WidgetContext }) => (
    <div className="grid items-start gap-3 lg:[grid-template-columns:var(--cols)]" style={{ ["--cols" as string]: row.cells.map((c) => `minmax(0,${c.span}fr)`).join(" ") }}>
      {row.cells.map((cell, c) => (
        <div key={c} className="min-w-0 space-y-3">
          {cell.widgets.map((w, i) => (
            <div key={i}>{render(w, ctx)}</div>
          ))}
        </div>
      ))}
    </div>
  );
  const Head = ({ record, locale, mark }: { record: ContentRecord | null; locale: string; mark?: { title: boolean; body: boolean } | null }) => {
    const data = (record?.data ?? {}) as { title?: unknown; body?: unknown };
    return (
      <div lang={locale}>
        <div className={mark?.title ? changedMark : ""}>
          <h2 className="text-3xl font-semibold tracking-tight">{String(data.title ?? "")}</h2>
        </div>
        {typeof data.body === "string" && data.body && (
          <div className={`mt-4 ${mark?.body ? changedMark : ""}`}>
            {mark?.body && <ChangedNote />}
            <Markdown>{data.body}</Markdown>
          </div>
        )}
      </div>
    );
  };
  const Column = ({ locale, children }: { locale: string; children: ReactNode }) => (
    <div className="min-w-0">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{locale}</p>
      {children}
    </div>
  );
  const missing = <p className="text-sm text-muted">No {right} version yet.</p>;

  return (
    <div data-wide="">
      {header}
      <div className="rounded-xl border border-line bg-background p-4">
        <div className="grid grid-cols-2 gap-6">
          <Column locale={left}>{source ? <Head record={source} locale={left} mark={changes} /> : null}</Column>
          <Column locale={right}>{translation ? <Head record={translation} locale={right} /> : missing}</Column>
        </div>
        {aligned ? (
          rowsLeft.map((row, r) => (
            <div key={r} className="mt-6 grid grid-cols-2 gap-6 border-t border-line pt-6">
              <div lang={left} className={`min-w-0 ${changes?.rows[r] ? changedMark : ""}`}>
                {changes?.rows[r] && <ChangedNote />}
                <Row row={row} ctx={ctxLeft} />
              </div>
              <div lang={right} className="min-w-0">
                <Row row={rowsRight[r]!} ctx={ctxRight} />
              </div>
            </div>
          ))
        ) : (
          <>
            {translation && rowsLeft.length + rowsRight.length > 0 && (
              <p className="mt-4 text-xs text-muted">The two versions have a different build; the rows are not set next to each other.</p>
            )}
            <div className="mt-6 grid grid-cols-2 gap-6 border-t border-line pt-6">
              <div lang={left} className="min-w-0 space-y-6">
                {rowsLeft.map((row, r) => (
                  <div key={r} className={changes?.rows[r] ? changedMark : ""}>
                    {changes?.rows[r] && <ChangedNote />}
                    <Row row={row} ctx={ctxLeft} />
                  </div>
                ))}
              </div>
              <div lang={right} className="min-w-0 space-y-6">
                {rowsRight.map((row, r) => (
                  <Row key={r} row={row} ctx={ctxRight} />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const editHref = (type: string, slug: string, lang: string) => `/admin/${type}/edit/${slug}?lang=${lang}`;

/** A field's value as an editor reads it: text as text, the rest as JSON. */
function FieldValue({ value }: { value: unknown }) {
  if (value === undefined || value === null || value === "") return <span className="text-muted">—</span>;
  if (typeof value === "string") return <span className="whitespace-pre-wrap">{value}</span>;
  if (typeof value === "number" || typeof value === "boolean") return <span>{String(value)}</span>;
  return <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(value, null, 2)}</pre>;
}
