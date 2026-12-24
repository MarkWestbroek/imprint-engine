import Link from "next/link";
import { notFound } from "next/navigation";
import { AcceptAll, ProposalButtons, ProposeBar, ProposeOutcomes } from "../admin/translation-changes";
import { LocalTime } from "../admin/local-time";
import type { AdminContext } from "../admin-context";
import { availableTranslators } from "../translate/providers";
import { wordDiff, type DiffPart } from "../translate/word-diff";
import type { AdminActions } from "./actions";
import { staleReason, translationsBehind } from "./translation-proposals";

/**
 * `/admin/page/changes/<slug>`: the proposals of "translate my changes"
 * side by side — per language what the source said and says, and what the
 * translation said and would say — for an editor to accept, edit or discard.
 * Texts the source did not change are not listed: they stay as they are.
 */

const Parts = ({ parts, kind }: { parts: DiffPart[]; kind: "gone" | "new" }) => (
  <>
    {parts.map((part, i) =>
      part.changed ? (
        kind === "gone" ? (
          <del key={i} className="bg-red-500/15 text-muted">
            {part.text}
          </del>
        ) : (
          <ins key={i} className="bg-accent/20 font-medium no-underline">
            {part.text}
          </ins>
        )
      ) : (
        <span key={i}>{part.text}</span>
      )
    )}
  </>
);

/** A text before and after, with what went and what came marked; a new text has no "before". */
function BeforeAfter({ before, after, lang }: { before: string | null; after: string; lang: string }) {
  if (before === null) {
    return (
      <div lang={lang} className="whitespace-pre-wrap">
        <span className="mr-2 rounded bg-accent/20 px-1.5 py-0.5 text-xs font-semibold">new</span>
        {after}
      </div>
    );
  }
  const diff = wordDiff(before, after);
  return (
    <div lang={lang} className="space-y-2">
      <p className="whitespace-pre-wrap text-muted">
        <Parts parts={diff.before} kind="gone" />
      </p>
      <p className="whitespace-pre-wrap">
        <Parts parts={diff.after} kind="new" />
      </p>
    </div>
  );
}

export async function TranslationChangesScreen({ admin, slug, actions }: { admin: AdminContext; slug: string; actions: Pick<AdminActions, "translations"> }) {
  const { locales, defaultLocale } = admin.imprint;
  const store = admin.imprint.writableStore;
  const users = admin.imprint.users;
  if (!actions.translations || !store || !users || locales.length < 2) notFound();
  if (!(await admin.auth.editingSession())) notFound();
  const source = await store.getItem("page", slug, defaultLocale);
  if (!source) notFound();
  const title = String((source.data as { title?: unknown }).title ?? "") || slug;
  const [open, behind] = await Promise.all([users.proposals("page", slug), translationsBehind(admin, slug)]);
  const proposals = await Promise.all(open.map(async (p) => ({ ...p, stale: await staleReason(admin, p) })));
  const waiting = behind.filter((lang) => !proposals.some((p) => p.lang === lang && !p.stale));
  const studio = (lang: string, beside?: string) => `/admin/page/edit/${slug}?lang=${lang}${beside ? `&beside=${beside}` : ""}`;
  const here = `/admin/page/changes/${slug}`;

  return (
    <div className="space-y-6" data-wide="">
      <p className="text-sm">
        <Link href={studio(defaultLocale)} className="underline underline-offset-2">
          ← {title} in the studio
        </Link>
      </p>
      <div>
        <h1 className="text-2xl font-semibold">Translate my changes: {title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Each proposal is the translation as it is, with only the texts changed that you changed in the <code>{defaultLocale}</code> version. Nothing
          is saved until you accept. Accepting saves a new version of that language and marks it as following the <code>{defaultLocale}</code> version
          again.
        </p>
      </div>

      <ProposeOutcomes slug={slug} />

      {waiting.length > 0 && <ProposeBar slug={slug} source={defaultLocale} behind={waiting} services={availableTranslators()} propose={actions.translations.propose} reviewHref={here} />}

      {proposals.length === 0 ? (
        <p className="text-sm text-muted">{behind.length === 0 ? "Every translation of this page follows the current version. There is nothing to review." : "There are no proposals to review yet."}</p>
      ) : (
        <>
          <AcceptAll slug={slug} langs={proposals.filter((p) => !p.stale).map((p) => p.lang)} accept={actions.translations.accept} />
          {proposals.map((p) => (
            <section key={p.lang} aria-label={`Proposal for ${p.lang}`} className="rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <h2 className="text-lg font-semibold">
                  <code>{p.lang}</code>
                  <span className="ml-2 text-sm font-normal text-muted">
                    {p.changes.length === 0 ? "no texts changed" : `${p.changes.length} ${p.changes.length === 1 ? "text" : "texts"} changed`}
                  </span>
                </h2>
                <span className="ml-auto">
                  <ProposalButtons slug={slug} lang={p.lang} stale={p.stale} editHref={studio(p.lang, defaultLocale)} actions={actions.translations!} />
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                Made <LocalTime at={p.createdAt} /> by {p.createdBy}
                {p.note ? ` — ${p.note}` : ""}
              </p>
              {p.stale && (
                <p role="alert" className="mt-3 rounded-md border border-line bg-surface px-3 py-2 text-sm">
                  {p.stale}
                </p>
              )}
              {p.changes.length === 0 ? (
                <p className="mt-3 text-sm text-muted">
                  The build or the settings of the page changed (a row, an image, a link), not its texts. Accepting brings the <code>{p.lang}</code>{" "}
                  version in line.
                </p>
              ) : (
                <table className="mt-3 w-full table-fixed text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                      <th className="w-40 py-2 pr-4">Where</th>
                      <th className="py-2 pr-4">{p.sourceLang}</th>
                      <th className="py-2">{p.lang}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.changes.map((c, i) => (
                      <tr key={i} className="border-b border-line align-top last:border-0">
                        <td className="py-3 pr-4 text-xs text-muted">{c.where}</td>
                        <td className="py-3 pr-4">
                          <BeforeAfter before={c.sourceBefore} after={c.sourceNow} lang={p.sourceLang} />
                        </td>
                        <td className="py-3">
                          <BeforeAfter before={c.before} after={c.after} lang={p.lang} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
