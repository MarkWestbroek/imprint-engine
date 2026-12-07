"use server";

import * as actions from "@imprint/runtime-admin/admin-server";
import { admin } from "@/lib/admin";
import { mayEditType, NOT_IN_DEMO, visitorSignedIn } from "@/lib/demo-guard";

/** Same shape as the package's ActionResult (a re-export trips the "use server" scanner). */
export type ActionResult = { ok: boolean; error?: string };

/**
 * The shared admin's actions bound to this site's context. One line each: a
 * "use server" module may only export plain async functions, so the context
 * is passed rather than closed over.
 */
export async function loginAction(prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return actions.signIn(admin, prev, formData);
}

export async function logoutAction(): Promise<void> {
  return actions.signOut(admin);
}

export async function saveItemAction(prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  if (!(await mayEditType(formData.get("type")))) return { ok: false, error: NOT_IN_DEMO };
  return actions.saveItem(admin, prev, formData);
}

export async function deleteItemAction(formData: FormData): Promise<void> {
  if (!(await mayEditType(formData.get("type")))) throw new Error(NOT_IN_DEMO);
  return actions.deleteItem(admin, formData);
}

export async function restoreVersionAction(formData: FormData): Promise<void> {
  if (!(await mayEditType(formData.get("type")))) throw new Error(NOT_IN_DEMO);
  return actions.restoreVersion(admin, formData);
}

/** The plugin hook (design/fase-5 §3.3): one dispatcher for every plugin's actions. */
export async function pluginAction(plugin: string, action: string, ...args: unknown[]): Promise<unknown> {
  return actions.runPluginAction(admin, plugin, action, args);
}

/** The media library (design/beeldbibliotheek.md). */
export async function saveAssetAction(slug: string, meta: Record<string, unknown>): Promise<ActionResult> {
  if (await visitorSignedIn()) return { ok: false, error: NOT_IN_DEMO };
  return actions.saveAsset(admin, slug, meta);
}

export async function deleteAssetAction(slug: string, opts?: { group?: boolean }): Promise<ActionResult> {
  if (await visitorSignedIn()) return { ok: false, error: NOT_IN_DEMO };
  return actions.deleteAsset(admin, slug, opts);
}

export async function editTagAction(list: string, tag: string, change: { label?: string; remove?: boolean }): Promise<ActionResult & { affected?: number }> {
  if (await visitorSignedIn()) return { ok: false, error: NOT_IN_DEMO };
  return actions.editTag(admin, list, tag, change);
}

export async function deleteTaglistAction(list: string): Promise<ActionResult & { affected?: number }> {
  if (await visitorSignedIn()) return { ok: false, error: NOT_IN_DEMO };
  return actions.deleteTaglist(admin, list);
}

export async function saveTaglistAction(slug: string | null, list: Record<string, unknown>): Promise<ActionResult & { slug?: string }> {
  if (await visitorSignedIn()) return { ok: false, error: NOT_IN_DEMO };
  return actions.saveTaglist(admin, slug, list);
}

export async function saveRelationsAction(prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  if (await visitorSignedIn()) return { ok: false, error: NOT_IN_DEMO };
  return actions.saveRelations(admin, prev, formData);
}
