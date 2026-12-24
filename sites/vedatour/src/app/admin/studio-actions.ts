"use server";

import * as studio from "@imprint/runtime-admin/admin-server";
import type { DraftOp } from "@imprint/runtime-admin/studio";
import { admin } from "@/lib/admin";

/** Same shape as the package's StudioResult (a re-export trips the "use server" scanner). */
export type StudioResult = { ok: boolean; error?: string };

// One-line wrappers around the shared studio's actions; see app/admin/actions.ts.
export async function draftOpAction(slug: string | undefined, lang: string, op: DraftOp): Promise<StudioResult> {
  return studio.draftOp(admin, slug, lang, op);
}

export async function resetDraftAction(slug: string | undefined, lang: string): Promise<void> {
  return studio.resetDraft(admin, slug, lang);
}

export async function savePageDraftAction(
  slug: string | undefined,
  lang: string,
  validity: { validFrom?: string; validTo?: string }
): Promise<StudioResult & { slug?: string }> {
  return studio.savePageDraft(admin, slug, lang, validity);
}

/** Machine translation into the draft, with the service the editor chose (docs/handleiding.md). */
/** "Translate my changes": proposals for the translations that are behind (design/meertaligheid.md). */
export async function proposeTranslationsAction(slug: string, provider: string) {
  return studio.proposeTranslations(admin, slug, provider);
}

export async function acceptProposalAction(slug: string, lang: string) {
  return studio.acceptProposal(admin, slug, lang);
}

export async function discardProposalAction(slug: string, lang: string) {
  return studio.discardProposal(admin, slug, lang);
}

export async function editProposalAction(slug: string, lang: string) {
  return studio.editProposal(admin, slug, lang);
}

export async function translateDraftAction(slug: string | undefined, lang: string, from: string, provider: string): Promise<StudioResult> {
  return studio.translateDraft(admin, slug, lang, from, provider);
}
