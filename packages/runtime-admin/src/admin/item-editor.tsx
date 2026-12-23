"use client";

import { useActionState, useState } from "react";
import { isoToLocalInput, localInputToIso, useMounted } from "./local-time";
import type { ContentType } from "@imprint/content-core";
import type { ActionResult, FormAction } from "./types";
import type { JsonSchema } from "../forms";
import { SchemaForm } from "./schema-form";
import { MenuEditor, type MenuItemV } from "./menu-editor";
import { ThemeEditor } from "./theme-editor";

/**
 * Form editor for site/product/release/menu items (pages have their own
 * visual studio). Fields come from the type's zod schema; menus get the
 * dedicated menu editor. Saving asserts a new version in the bitemporal
 * store — nothing is ever overwritten, so History can always roll back.
 */
export function ItemEditor({
  type,
  initialData,
  formSchema,
  isNew,
  validFrom,
  validTo,
  pages,
  lang,
  action,
}: {
  type: ContentType;
  initialData: Record<string, unknown>;
  formSchema: JsonSchema;
  isNew: boolean;
  validFrom?: string;
  validTo?: string;
  pages?: { slug: string; title: string }[];
  /** The language the item is stored under now (absent for a new one); posted as `originalLang`. */
  lang?: string;
  /** Saves the item as a new version; the form posts `type`, `data` (JSON), `originalLang`, `validFrom`, `validTo`. */
  action: FormAction;
}) {
  const [data, setData] = useState(initialData);
  // Validity is entered in the browser's time zone and posted as an ISO moment; null = not touched.
  const mounted = useMounted();
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(action, null);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="data" value={JSON.stringify(data)} />
      {lang && <input type="hidden" name="originalLang" value={lang} />}

      <SchemaForm
        schema={formSchema}
        value={data}
        // Keep every field the form does not know (menu items, theme tokens, a
        // page's body and layout): the form edits the scalars, nothing more.
        onChange={(next) => setData({ ...data, ...next })}
      />

      {type === "theme" && (
        <section className="rounded-xl border border-line bg-surface p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            Design tokens
          </h3>
          <ThemeEditor
            colors={(data.colors as Record<string, string>) ?? {}}
            fonts={(data.fonts as { sans?: string; mono?: string }) ?? {}}
            onColors={(colors) => setData({ ...data, colors })}
            onFonts={(fonts) => setData({ ...data, fonts })}
          />
        </section>
      )}

      {type === "menu" && (
        <section className="rounded-xl border border-line bg-surface p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            Menu items
          </h3>
          <MenuEditor
            items={(data.items as MenuItemV[]) ?? []}
            onChange={(items) => setData({ ...data, items })}
            pages={pages ?? []}
          />
        </section>
      )}

      <details className="rounded-xl border border-line p-4 text-sm">
        <summary className="cursor-pointer text-muted">
          Validity (scheduled publishing, in your own time zone)
        </summary>
        <input type="hidden" name="validFrom" value={from === null ? (validFrom ?? "") : localInputToIso(from)} />
        <input type="hidden" name="validTo" value={to === null ? (validTo ?? "") : localInputToIso(to)} />
        <div className="mt-3 flex flex-wrap gap-4">
          <label className="block">
            <span className="block text-xs font-medium uppercase tracking-wide text-muted">
              valid from
            </span>
            <input
              type="datetime-local"
              value={from ?? (mounted ? isoToLocalInput(validFrom) : "")}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 rounded-md border border-line bg-background px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium uppercase tracking-wide text-muted">
              valid to (empty = forever)
            </span>
            <input
              type="datetime-local"
              value={to ?? (mounted ? isoToLocalInput(validTo) : "")}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 rounded-md border border-line bg-background px-2.5 py-1.5 text-sm"
            />
          </label>
        </div>
      </details>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-background hover:bg-accent-strong disabled:opacity-50"
        >
          {pending ? "Saving…" : isNew ? "Create" : "Save new version"}
        </button>
        {state?.ok && <span className="text-sm text-emerald-400">Saved ✓</span>}
        {state?.error && <span className="whitespace-pre-line text-sm text-red-400">{state.error}</span>}
      </div>
    </form>
  );
}
