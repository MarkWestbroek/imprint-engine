import { revalidatePath } from "next/cache";
import type { ContentRecord, PageLayout, Translation } from "@imprint/content-core";
import type { AdminContext } from "../admin-context";
import { layoutRows } from "../layout";
import { planChanges, samePage } from "../translate/changes";
import { availableTranslators, translateWithUsage, usageNote, type TranslatorId } from "../translate/providers";
import { followedVersion } from "./compare-state";
import { draftKey, setDraft } from "./drafts";
import { recordTranslation, translationRecord } from "./translation-record";
import { isOutdated } from "./translation-state";

/**
 * "Translate my changes" (design/meertaligheid.md): the source of a page
 * changed, and every translation that is behind gets a proposal — the
 * translation as it is, with only the changed texts translated again
 * (translate/changes.ts). A proposal waits in the user store until an editor
 * accepts it (a new version of the translation, following the source again),
 * takes it into the studio to edit, or discards it. The `"use server"`
 * wrappers are the site's (see actions.ts for why).
 */

export type ProposalOutcome = {
  lang: string;
  /** proposed: waits for review · current: nothing to translate, marked as following · failed: see `error`. */
  state: "proposed" | "current" | "failed";
  texts?: number;
  note?: string;
  error?: string;
};
export type ProposeResult = { ok: boolean; error?: string; outcomes?: ProposalOutcome[] };
export type ProposalResult = { ok: boolean; error?: string };

const TYPE = "page";

type Gate = { error: string } | { session: { name: string }; store: NonNullable<AdminContext["imprint"]["writableStore"]>; users: NonNullable<AdminContext["imprint"]["users"]> };

async function gate(admin: AdminContext): Promise<Gate> {
  const session = await admin.auth.editingSession();
  const store = admin.imprint.writableStore;
  const users = admin.imprint.users;
  if (!session) return { error: "Not signed in" };
  if (!store || !users) return { error: "Editing requires DATABASE_URL" };
  return { session, store, users };
}

/** The source version a translation was made from: its record, else the source as it was when the translation was saved. */
function sourceThen(versions: ContentRecord[], translation: ContentRecord, follows: Translation | null, sourceLang: string): ContentRecord | null {
  const record: Translation = follows ?? { type: TYPE, item: translation.slug, lang: translation.lang, source: { lang: sourceLang, version: translation.txFrom.toISOString() } };
  return followedVersion(versions, record);
}

/** The languages of a page that are behind its source, and so can get a proposal. */
export async function translationsBehind(admin: AdminContext, slug: string): Promise<string[]> {
  const store = admin.imprint.writableStore;
  if (!store) return [];
  const { locales, defaultLocale } = admin.imprint;
  const source = await store.getItem(TYPE, slug, defaultLocale);
  if (!source || source.lang !== defaultLocale) return [];
  const behind: string[] = [];
  for (const lang of locales) {
    if (lang === defaultLocale) continue;
    const item = await store.getItem(TYPE, slug, lang);
    if (item && item.lang === lang && isOutdated(item, source, await translationRecord(store, TYPE, slug, lang))) behind.push(lang);
  }
  return behind;
}

/** Make a proposal for every translation of the page that is behind the saved source. */
export async function proposeTranslations(admin: AdminContext, slug: string, provider: string): Promise<ProposeResult> {
  const g = await gate(admin);
  if ("error" in g) return { ok: false, error: g.error };
  const { session, store, users } = g;
  const { locales, defaultLocale } = admin.imprint;
  const service = availableTranslators().find((t) => t.id === provider);
  if (!service) return { ok: false, error: "That translation service is not set up on this site" };
  const source = await store.getItem(TYPE, slug, defaultLocale);
  if (!source || source.lang !== defaultLocale) return { ok: false, error: `There is no saved ${defaultLocale} version of this page` };
  const behind = await translationsBehind(admin, slug);
  if (behind.length === 0) return { ok: true, outcomes: [] };
  const versions = await store.listVersions(TYPE, slug, defaultLocale);
  const schemas = admin.forms.widgets();
  const schemaOf = (type: string) => schemas.find((w) => w.name === type)?.schema as never;

  const outcomes = await Promise.all(
    behind.map(async (lang): Promise<ProposalOutcome> => {
      try {
        const item = (await store.getItem(TYPE, slug, lang))!;
        const follows = await translationRecord(store, TYPE, slug, lang);
        const then = sourceThen(versions, item, follows, defaultLocale);
        const plan = planChanges(then?.data ?? null, source.data, item.data, schemaOf, { from: defaultLocale, to: lang, defaultLocale, locales });
        if (plan.changes.length === 0 && samePage(plan.apply([]).data, item.data)) {
          // The source changed nothing a translation holds: it simply follows again.
          await recordTranslation(store, TYPE, slug, lang, defaultLocale, session.name);
          return { lang, state: "current" };
        }
        const made = await translateWithUsage(
          service.id as TranslatorId,
          plan.changes.map((c) => c.sourceNow),
          defaultLocale,
          lang,
          plan.changes.map((c) => (c.sourceBefore !== null && c.before !== null ? { sourceBefore: c.sourceBefore, before: c.before } : null))
        );
        const done = plan.apply(made.texts);
        const note = plan.changes.length > 0 ? usageNote(made.usage) : "";
        await users.putProposal({
          type: TYPE,
          slug,
          lang,
          sourceLang: defaultLocale,
          sourceVersion: source.txFrom.toISOString(),
          baseVersion: item.txFrom.toISOString(),
          data: done.data,
          changes: done.changes.map(({ where, sourceBefore, sourceNow, before, after }) => ({ where, sourceBefore, sourceNow, before, after })),
          note,
          createdBy: session.name,
        });
        if (plan.changes.length > 0) {
          const { provider: used, ...numbers } = made.usage;
          await users.logTranslation({ provider: used, ...numbers, fromLang: defaultLocale, toLang: lang, slug, userName: session.name }).catch(() => undefined);
        }
        return { lang, state: "proposed", texts: plan.changes.length, note };
      } catch (err) {
        // The services' own messages never contain the key (translate/providers.ts).
        return { lang, state: "failed", error: err instanceof Error ? err.message : "The translation failed" };
      }
    })
  );
  revalidatePath("/admin", "layout");
  return { ok: true, outcomes };
}

type Ready =
  | { error: string }
  | { session: { name: string }; store: NonNullable<AdminContext["imprint"]["writableStore"]>; users: NonNullable<AdminContext["imprint"]["users"]>; proposal: Awaited<ReturnType<NonNullable<AdminContext["imprint"]["users"]>["proposals"]>>[number] };

/** The proposal, if it is still about the current source and the current translation. */
async function ready(admin: AdminContext, slug: string, lang: string): Promise<Ready> {
  const g = await gate(admin);
  if ("error" in g) return { error: g.error };
  const proposal = (await g.users.proposals(TYPE, slug)).find((p) => p.lang === lang);
  if (!proposal) return { error: `There is no proposal for ${lang}` };
  const stale = await staleReason(admin, proposal);
  if (stale) return { error: stale };
  return { ...g, proposal };
}

/** Why a proposal can no longer be used as it is, or null. */
export async function staleReason(admin: AdminContext, proposal: { slug: string; lang: string; sourceLang: string; sourceVersion: string; baseVersion: string }): Promise<string | null> {
  const store = admin.imprint.writableStore;
  if (!store) return "Editing requires DATABASE_URL";
  const [source, item] = await Promise.all([store.getItem(TYPE, proposal.slug, proposal.sourceLang), store.getItem(TYPE, proposal.slug, proposal.lang)]);
  if (!source || source.txFrom.toISOString() !== proposal.sourceVersion) return `The ${proposal.sourceLang} version was changed after this proposal was made. Make the proposals again.`;
  if (!item || item.lang !== proposal.lang || item.txFrom.toISOString() !== proposal.baseVersion) return `The ${proposal.lang} version was changed after this proposal was made. Make the proposals again.`;
  return null;
}

/** Save a proposal as the new version of the translation; it follows the source again. */
export async function acceptProposal(admin: AdminContext, slug: string, lang: string): Promise<ProposalResult> {
  const r = await ready(admin, slug, lang);
  if ("error" in r) return { ok: false, error: r.error };
  try {
    await r.store.putItem(TYPE, slug, r.proposal.data, { lang, by: r.session.name });
    await recordTranslation(r.store, TYPE, slug, lang, r.proposal.sourceLang, r.session.name);
    await r.users.removeProposal(TYPE, slug, lang);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Throw a proposal away; the translation stays as it is, and behind. */
export async function discardProposal(admin: AdminContext, slug: string, lang: string): Promise<ProposalResult> {
  const g = await gate(admin);
  if ("error" in g) return { ok: false, error: g.error };
  await g.users.removeProposal(TYPE, slug, lang);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/**
 * Take a proposal into the studio: it becomes the editor's draft of that
 * language, to correct and save there. The proposal itself is gone; after
 * saving, "Checked" in the studio marks the translation as following.
 */
export async function editProposal(admin: AdminContext, slug: string, lang: string): Promise<ProposalResult> {
  const r = await ready(admin, slug, lang);
  if ("error" in r) return { ok: false, error: r.error };
  const { body, layout, ...meta } = r.proposal.data as { body?: string; layout?: PageLayout } & Record<string, unknown>;
  setDraft(draftKey(admin.imprint.id, r.session.name, slug, lang), { meta: { ...meta, slug, lang }, body: typeof body === "string" ? body : "", rows: layout ? layoutRows(layout) : [] });
  await r.users.removeProposal(TYPE, slug, lang);
  return { ok: true };
}
