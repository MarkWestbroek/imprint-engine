import { permit } from "@imprint/content-core";
import type { AdminContext } from "@imprint/runtime-admin";
import { subjectFor } from "@imprint/runtime-admin/admin-server";
import { getPatch, replacementRefused } from "./patches";
import { touchPatch } from "./revalidate";
import { Pool, PatchSchema, type Patch } from "./schemas";

/**
 * Moderating the pool from the admin (doc/plans/patch-pool.md §4): move a
 * patch to another pool, mark a question answered, or reject it. For the
 * people who edit the site; the PDP decides as for every other write. The
 * licence is the submitter's: `centraal` asks CC0 (the schema), and only a
 * patch's own author may turn their CC BY into CC0 here — someone else's
 * patch keeps its licence until they choose otherwise.
 */

export type ModerateResult = { ok: boolean; error?: string };

async function editable(admin: AdminContext, slug: string): Promise<{ patch: Patch; by: string } | ModerateResult> {
  const session = await admin.auth.editingSession();
  if (!session) return { ok: false, error: "Alleen voor de redactie." };
  const store = admin.imprint.writableStore;
  if (!store) return { ok: false, error: "Geen database." };
  const patch = await getPatch(store, slug);
  if (!patch) return { ok: false, error: "Onbekende patch." };
  const subject = await subjectFor(admin, session);
  if (!(await permit(admin.imprint.pdp, subject, "update", { type: "patch", id: slug, properties: { access: patch.access, author: patch.author } }))) {
    return { ok: false, error: "Je mag deze patch niet wijzigen." };
  }
  return { patch, by: session.name };
}

async function save(admin: AdminContext, patch: Patch, next: Partial<Patch>, by: string): Promise<ModerateResult> {
  const parsed = PatchSchema.safeParse({ ...patch, ...next });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Ongeldige patch." };
  await admin.imprint.writableStore!.putItem("patch", patch.slug, parsed.data, { lang: "en", by });
  touchPatch(patch.slug);
  return { ok: true };
}

/** To another pool. `cc0`: the author moves their own CC BY patch to centraal as CC0. */
export async function moderate(admin: AdminContext, slug: string, pool: string, opts: { cc0?: boolean } = {}): Promise<ModerateResult> {
  const got = await editable(admin, slug);
  if ("ok" in got) return got;
  const target = Pool.safeParse(pool);
  if (!target.success) return { ok: false, error: "Onbekende pool." };
  const { patch, by } = got;
  if (target.data === "centraal" && patch.license !== "CC0") {
    if (!(opts.cc0 && patch.author === by)) {
      return { ok: false, error: `De centrale set is CC0, en ${patch.author || "de inzender"} koos ${patch.license}. Vraag de inzender om CC0, of zet hem in het lab.` };
    }
    return save(admin, patch, { pool: "centraal", license: "CC0" }, by);
  }
  // Back from the rejected pool: the reason goes with it (History keeps it).
  return save(admin, patch, { pool: target.data, rejection: target.data === "afgewezen" ? patch.rejection : undefined }, by);
}

/** A question answered (or not any more). */
export async function answered(admin: AdminContext, slug: string, value: boolean): Promise<ModerateResult> {
  const got = await editable(admin, slug);
  if ("ok" in got) return got;
  return save(admin, got.patch, { answered: !!value }, got.by);
}

/**
 * Reject: the patch goes to the pool `afgewezen`, with the reason. It is not
 * deleted, so its author (and a script that resubmits the standard set) sees
 * it through the API instead of sending it again; "Terug naar voorstel" undoes it.
 * `replacedBy`: it is a duplicate of that patch, and its address forwards there.
 */
export async function reject(admin: AdminContext, slug: string, reason = "", replacedBy = ""): Promise<ModerateResult> {
  const got = await editable(admin, slug);
  if ("ok" in got) return got;
  // A duplicate: the other patch must be one a visitor can land on, or the old address would forward to nothing.
  const other = String(replacedBy).trim();
  const refused = other ? await replacementRefused(admin.imprint.writableStore!, slug, other) : null;
  if (refused) return { ok: false, error: refused };
  const rejection = { reason: String(reason).trim().slice(0, 2000), at: new Date().toISOString().slice(0, 10), by: got.by, ...(other ? { replacedBy: other } : {}) };
  return save(admin, got.patch, { pool: "afgewezen", rejection }, got.by);
}

export const moderationActions = { moderate, answered, reject };
