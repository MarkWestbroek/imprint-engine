import { revalidatePath } from "next/cache";
import { recordTranslation } from "./translation-record";
import type { StudioResult } from "../admin/types";
import type { AdminContext } from "../admin-context";
import { applyOp, dropUnfilled, type DraftOp } from "../studio/layout-ops";
import { clearDraft, draftKey, getDraft, setDraft } from "./drafts";
import { layoutRows } from "../layout";
import { availableTranslators, translateWithUsage, usageNote, type TranslationUsage, type TranslatorId } from "../translate/providers";
import { pageSegments } from "../translate/segments";
import type { PageLayout } from "@imprint/content-core";

/**
 * The studio's actions, minus the `"use server"` directive (see actions.ts
 * for why a site wraps them): every edit lands in the server-side draft; the
 * client refreshes and the canvas re-renders from it. Only save writes to the
 * store — a new bitemporal version of the page.
 */

const key = async (admin: AdminContext, slug: string | undefined, lang: string) => {
  const session = await admin.auth.editingSession();
  return session ? { session, key: draftKey(admin.imprint.id, session.name, slug, lang) } : null;
};

/** A validation error (zod) as "title: …; slug: …", anything else as its message. */
function saveError(err: unknown): string {
  const issues = (err as { issues?: { path?: PropertyKey[]; message?: string }[] } | null)?.issues;
  if (Array.isArray(issues) && issues.length > 0) {
    return issues.map((i) => `${(i.path ?? []).map(String).join(".") || "page"}: ${i.message ?? "invalid"}`).join("; ");
  }
  return err instanceof Error ? err.message : String(err);
}

/** Apply one edit to the server-side draft; the client refreshes after. */
export async function draftOp(admin: AdminContext, slug: string | undefined, lang: string, op: DraftOp): Promise<StudioResult> {
  const k = await key(admin, slug, lang);
  if (!k) return { ok: false, error: "Not signed in" };
  const draft = getDraft(k.key);
  if (!draft) return { ok: false, error: "Draft expired — reload the page" };
  setDraft(k.key, applyOp(draft, op));
  return { ok: true };
}

/** Throw the draft away; the editor reloads it from the store. */
export async function resetDraft(admin: AdminContext, slug: string | undefined, lang: string): Promise<void> {
  const k = await key(admin, slug, lang);
  if (k) clearDraft(k.key);
}

/** Save = assert the draft as a new version of the page (bitemporal put). */
export async function savePageDraft(
  admin: AdminContext,
  slug: string | undefined,
  lang: string,
  validity: { validFrom?: string; validTo?: string }
): Promise<StudioResult & { slug?: string; lang?: string }> {
  const k = await key(admin, slug, lang);
  if (!k) return { ok: false, error: "Not signed in" };
  const store = admin.imprint.writableStore;
  if (!store) return { ok: false, error: "Editing requires DATABASE_URL" };

  const draft = getDraft(k.key);
  if (!draft) return { ok: false, error: "Draft expired — reload the page" };

  const newSlug = String(draft.meta.slug ?? "");
  if (!newSlug) return { ok: false, error: "Page needs a slug" };

  // A block that was added and never filled in is left out, instead of refusing the whole page.
  const widgets = admin.imprint.widgets;
  const { rows } = dropUnfilled(draft.rows, (w) => {
    try {
      widgets.parse(w);
      return true;
    } catch {
      return false;
    }
  });
  const data = {
    ...draft.meta,
    body: draft.body,
    ...(rows.length > 0 ? { layout: { rows } } : {}),
  };

  const newLang = typeof draft.meta.lang === "string" ? draft.meta.lang : lang;
  try {
    // A new translation follows the version of the source it was copied from.
    const newTranslation =
      newLang !== admin.imprint.defaultLocale && admin.imprint.locales.length > 1 && !(await store.getItem("page", newSlug, newLang));
    await store.putItem("page", newSlug, data, {
      lang: newLang,
      by: k.session.name,
      validFrom: validity.validFrom ? new Date(validity.validFrom) : undefined,
      validTo: validity.validTo ? new Date(validity.validTo) : undefined,
    });
    // Another language in the form relabels the page: the version under the old
    // language ends (its history stays), so the page does not exist twice.
    if (slug && slug === newSlug && newLang !== lang) await store.deleteItem("page", slug, lang);
    if (newTranslation) await recordTranslation(store, "page", newSlug, newLang, admin.imprint.defaultLocale, k.session.name);
  } catch (err) {
    return { ok: false, error: saveError(err) };
  }

  clearDraft(k.key);
  revalidatePath("/", "layout");
  return { ok: true, slug: newSlug, lang: newLang };
}

/**
 * Fill the draft of `lang` with a translation of the saved `from` version
 * of the page, made by the chosen service. Only the draft changes: the editor
 * reads it, corrects it and saves — or throws it away with "Undo changes".
 * Reader-facing strings only (translate/segments.ts); the build of the page,
 * its images and its settings are the source's.
 */
export async function translateDraft(
  admin: AdminContext,
  slug: string | undefined,
  lang: string,
  from: string,
  provider: string
): Promise<StudioResult & { note?: string }> {
  const k = await key(admin, slug, lang);
  if (!k) return { ok: false, error: "Not signed in" };
  const store = admin.imprint.writableStore;
  if (!store) return { ok: false, error: "Editing requires DATABASE_URL" };
  const { locales, defaultLocale } = admin.imprint;
  if (!slug) return { ok: false, error: "Save the page first" };
  if (from === lang || !locales.includes(from) || !locales.includes(lang)) return { ok: false, error: "Choose two different languages of this site" };
  const service = availableTranslators().find((t) => t.id === provider);
  if (!service) return { ok: false, error: "That translation service is not set up on this site" };
  const source = await store.getItem("page", slug, from);
  if (!source) return { ok: false, error: `There is no saved ${from} version of this page` };

  const schemas = admin.forms.widgets();
  const { texts, apply } = pageSegments(source.data, (type) => schemas.find((w) => w.name === type)?.schema as never, { from, to: lang, defaultLocale, locales });
  let data: Record<string, unknown>;
  let usage: TranslationUsage;
  try {
    const made = await translateWithUsage(service.id as TranslatorId, texts, from, lang);
    usage = made.usage;
    data = apply(made.texts);
  } catch (err) {
    // The services' own messages never contain the key (translate/providers.ts).
    return { ok: false, error: err instanceof Error ? err.message : "The translation failed" };
  }
  const { body, layout, ...meta } = data as { body?: string; layout?: PageLayout } & Record<string, unknown>;
  // Whether the page is a draft, and since when it is published, stay what they were in this language.
  const current = getDraft(k.key)?.meta;
  for (const keep of ["draft", "publishedAt"]) if (current && keep in current) meta[keep] = current[keep];
  setDraft(k.key, { meta: { ...meta, slug, lang }, body: typeof body === "string" ? body : "", rows: layout ? layoutRows(layout) : [] });
  // What it cost goes in the log behind Statistics; a failing log does not undo the translation.
  const { provider: used, ...numbers } = usage;
  await admin.imprint.users?.logTranslation({ provider: used, ...numbers, fromLang: from, toLang: lang, slug, userName: k.session.name }).catch(() => undefined);
  return { ok: true, note: usageNote(usage) };
}
