import type { DraftOp } from "../studio/layout-ops";

/**
 * What the generic admin components expect from a server action. The site
 * (later: the shared admin) owns the actions; the components only render and
 * submit, so they take the action as a prop instead of importing it.
 */
export type ActionResult = { ok: boolean; error?: string };

export type UserActionResult = { ok: boolean; error?: string; message?: string };

/** A `useActionState`-shaped server action. */
export type FormAction<R = ActionResult> = (prev: R | null, formData: FormData) => Promise<R>;

export type UserAction = FormAction<UserActionResult>;

export type UserActions = {
  createUser: UserAction;
  setRole: UserAction;
  resetPassword: UserAction;
  deleteUser: UserAction;
};

export type StudioResult = { ok: boolean; error?: string };

/** The studio's server actions as the client parts call them (a site's "use server" wrappers). */
export type StudioActions = {
  draftOp(slug: string | undefined, lang: string, op: DraftOp): Promise<StudioResult>;
  resetDraft(slug: string | undefined, lang: string): Promise<void>;
  savePageDraft(
    slug: string | undefined,
    lang: string,
    validity: { validFrom?: string; validTo?: string }
  ): Promise<StudioResult & { slug?: string; lang?: string }>;
  /** Fill the draft of `lang` with a translation of the saved `from` version (a site that offers it wires it); `note` says what it used. */
  translateDraft?(slug: string | undefined, lang: string, from: string, provider: string): Promise<StudioResult & { note?: string }>;
};

/** Answer of the token actions; `token` only right after creating one (shown once). */
export type TokenActionResult = { ok: boolean; error?: string; token?: string };
export type TokenAction = FormAction<TokenActionResult>;
export type TokenActions = { create: TokenAction; revoke: TokenAction };

/** The media library's server actions (design/beeldbibliotheek.md), as the client calls them. */
export type MediaActions = {
  /** Merge the editable fields (AssetMeta) into the asset; the file part is untouched. */
  saveAsset(slug: string, meta: Record<string, unknown>): Promise<ActionResult>;
  /** A tombstone like any delete: the files stay for History and time travel. With `group`, the whole group. */
  deleteAsset(slug: string, opts?: { group?: boolean }): Promise<ActionResult>;
  /** Create (slug null) or update a tag list; tags as `{ label }`, their slugs follow from the label. */
  saveTaglist(slug: string | null, list: Record<string, unknown>): Promise<ActionResult & { slug?: string }>;
  /** Rename (label; the slug follows, files are updated, onto an existing tag = merge) or remove a tag. */
  editTag(list: string, tag: string, change: { label?: string; remove?: boolean }): Promise<ActionResult & { affected?: number }>;
  /** Remove a tag list and its tags from every file. */
  deleteTaglist(list: string): Promise<ActionResult & { affected?: number }>;
};

/** "Translate my changes": proposals for the translations that are behind, and what an editor does with one. */
export type TranslationActions = {
  propose(slug: string, provider: string): Promise<{ ok: boolean; error?: string; outcomes?: { lang: string; state: string; texts?: number; note?: string; error?: string }[] }>;
  accept(slug: string, lang: string): Promise<{ ok: boolean; error?: string }>;
  discard(slug: string, lang: string): Promise<{ ok: boolean; error?: string }>;
  edit(slug: string, lang: string): Promise<{ ok: boolean; error?: string }>;
};
