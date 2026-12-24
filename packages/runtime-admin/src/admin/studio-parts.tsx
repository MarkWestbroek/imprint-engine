"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { localInputToIso } from "./local-time";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LayoutRow } from "@imprint/content-core";
import type { DraftOp, WidgetPath } from "../studio/layout-ops";
import type { JsonSchema } from "../forms";
import { MarkdownEditor } from "./markdown-editor";
import { SchemaForm } from "./schema-form";
import type { StudioActions } from "./types";
import { DefaultWidgetEditor, type WidgetEditor } from "./widget-editor";

/**
 * When editing a default-view template (_view/<type>), pick a sample item to
 * bind as the preview subject; the canvas widgets fill in with its data. The
 * choice rides in a ?previewAs= query param so the server canvas re-renders.
 */
export function PreviewAsPicker({
  lang,
  current,
  samples,
}: {
  lang: string;
  current?: string;
  samples: string[];
}) {
  const router = useRouter();
  const select = (slug: string) => {
    const params = new URLSearchParams({ lang });
    if (slug) params.set("previewAs", slug);
    router.replace(`?${params.toString()}`);
    router.refresh();
  };
  return (
    <div className="mb-3 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm">
      <span className="text-muted">Preview as:</span>
      {samples.length > 0 ? (
        <select
          className="rounded-md border border-line bg-background px-2 py-1"
          value={current ?? samples[0]}
          onChange={(e) => select(e.target.value)}
        >
          {samples.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      ) : (
        <span className="text-muted">no sample items of this type yet</span>
      )}
      <span className="text-xs text-muted">
        — the widgets below render with this item&apos;s data
      </span>
    </div>
  );
}

/**
 * Client half of the page studio. The canvas itself is server-rendered
 * (real widget viewers, real data, real site chrome); these components add
 * the editing skin on top: selection outlines, toolbars, "+" affordances
 * and the sidebar that edits one widget (or the page settings) at a time.
 * Every mutation goes to the server-side draft, then router.refresh()
 * re-renders the canvas — that's what makes changes visible immediately.
 */

type WidgetSchemaDef = {
  name: string;
  label: string;
  version?: string;
  help?: string;
  schema: JsonSchema;
};

type StudioCtx = {
  slug?: string;
  lang: string;
  meta: Record<string, unknown>;
  body: string;
  rows: LayoutRow[];
  metaSchema: JsonSchema;
  widgetSchemas: WidgetSchemaDef[];
  sel: WidgetPath | null;
  setSel: (sel: WidgetPath | null) => void;
  /** The settings panel can fold away so the canvas gets the width of the real page. */
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  dispatch: (op: DraftOp, after?: () => void) => void;
  pending: boolean;
  actions: StudioActions;
  /** The site's widget editor (falls back to the schema form). */
  editor: WidgetEditor;
};

const Ctx = createContext<StudioCtx | null>(null);
function useStudio(): StudioCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("Studio components must live inside <StudioProvider>");
  return ctx;
}

export function StudioProvider({
  slug,
  lang,
  meta,
  body,
  rows,
  metaSchema,
  widgetSchemas,
  actions,
  editor = DefaultWidgetEditor,
  children,
}: {
  slug?: string;
  lang: string;
  meta: Record<string, unknown>;
  body: string;
  rows: LayoutRow[];
  metaSchema: JsonSchema;
  widgetSchemas: WidgetSchemaDef[];
  /** The site's "use server" wrappers of the studio actions. */
  actions: StudioActions;
  editor?: WidgetEditor;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [sel, setSelState] = useState<WidgetPath | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Selecting a widget in the canvas must never land in a folded panel.
  const setSel = (next: WidgetPath | null) => {
    setSelState(next);
    if (next) setPanelOpen(true);
  };

  const dispatch = (op: DraftOp, after?: () => void) => {
    startTransition(async () => {
      await actions.draftOp(slug, lang, op);
      after?.();
      router.refresh();
    });
  };

  return (
    <Ctx.Provider
      value={{
        slug,
        lang,
        meta,
        body,
        rows,
        metaSchema,
        widgetSchemas,
        sel,
        setSel,
        panelOpen,
        setPanelOpen,
        dispatch,
        pending: isPending,
        actions,
        editor,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

/* ---------- top bar ---------- */

export function StudioTopBar({ isNew }: { isNew: boolean }) {
  const { slug, lang, meta, pending, actions } = useStudio();
  const router = useRouter();
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const result = await actions.savePageDraft(slug, lang, { validFrom: localInputToIso(validFrom), validTo: localInputToIso(validTo) });
      if (result.ok && result.slug) {
        setMessage({ ok: true, text: "Saved ✓" });
        if (result.slug !== slug || (result.lang && result.lang !== lang)) {
          // The language set next to the canvas stays, also after a rename.
          const beside = new URLSearchParams(window.location.search).get("beside");
          router.replace(`/admin/page/edit/${result.slug}?lang=${result.lang ?? lang}${beside ? `&beside=${beside}` : ""}`);
        }
        router.refresh();
      } else {
        setMessage({ ok: false, text: result.error ?? "Save failed" });
      }
    });

  const reset = () =>
    startTransition(async () => {
      await actions.resetDraft(slug, lang);
      setMessage(null);
      router.refresh();
    });

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5">
      <Link href="/admin/page" className="text-sm text-muted hover:text-foreground">
        ← Pages
      </Link>
      <span className="text-sm font-semibold">
        {isNew ? "New page" : `/${String(meta.slug ?? "")}`}
      </span>
      {/* The saved page on the site, in a new tab — what visitors see now, not the draft. */}
      {!isNew && !String(meta.slug ?? "").startsWith("_view/") && (
        <a
          href={`/${String(meta.slug ?? "")}`}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-muted hover:text-foreground"
          title="Opens the saved version on the site in a new tab"
        >
          View page ↗
        </a>
      )}
      {(pending || busy) && <span className="text-xs text-muted">syncing…</span>}
      {message && (
        <span className={`text-sm ${message.ok ? "text-emerald-400" : "text-red-400"}`}>
          {message.text}
        </span>
      )}
      <span className="ml-auto flex items-center gap-2 text-xs text-muted">
        <label>
          <span title="In your own time zone">valid from</span>{" "}
          <input
            type="datetime-local"
            value={validFrom}
            onChange={(e) => setValidFrom(e.target.value)}
            className="rounded border border-line bg-background px-1.5 py-1"
          />
        </label>
        <label>
          to{" "}
          <input
            type="datetime-local"
            value={validTo}
            onChange={(e) => setValidTo(e.target.value)}
            className="rounded border border-line bg-background px-1.5 py-1"
          />
        </label>
        <button
          type="button"
          onClick={reset}
          className="rounded-md border border-line px-3 py-1.5 text-sm text-foreground hover:border-accent"
        >
          Undo changes
        </button>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="rounded-md bg-accent px-4 py-1.5 text-sm font-semibold text-background hover:bg-accent-strong disabled:opacity-50"
        >
          {isNew ? "Create page" : "Save new version"}
        </button>
      </span>
    </div>
  );
}

/* ---------- sidebar ---------- */

export function StudioSidebar() {
  const { sel, rows, widgetSchemas, panelOpen, setPanelOpen } = useStudio();
  const widget = sel ? rows[sel.r]?.cells[sel.c]?.widgets[sel.w] : undefined;

  if (!panelOpen) {
    return (
      <aside className="sticky top-4 shrink-0 self-start">
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="rounded-xl border border-line bg-surface px-2.5 py-2 text-sm text-muted hover:border-accent hover:text-foreground"
          title="Show the settings panel"
          aria-label="Show settings"
        >
          »
        </button>
      </aside>
    );
  }

  return (
    <aside className="sticky top-4 max-h-[calc(100vh-2rem)] w-80 shrink-0 self-start overflow-y-auto rounded-xl border border-line bg-surface p-4">
      <button
        type="button"
        onClick={() => setPanelOpen(false)}
        className="float-right -mr-1 -mt-1 px-1.5 py-0.5 text-sm text-muted hover:text-foreground"
        title="Hide the panel so the canvas gets the full width"
        aria-label="Hide settings"
      >
        «
      </button>
      {sel && widget ? (
        <WidgetPane
          key={`${sel.r}-${sel.c}-${sel.w}-${widget.type}`}
          path={sel}
          type={widget.type}
          config={(widget.config ?? {}) as Record<string, unknown>}
          note={(widget as { note?: string }).note ?? ""}
          def={widgetSchemas.find((d) => d.name === widget.type)}
        />
      ) : sel ? (
        // Selected but not in the rows yet: a new widget whose refresh is still on its way.
        // Showing the page settings here would put the next click in the wrong form.
        <p className="text-sm text-muted" role="status">
          Loading widget…
        </p>
      ) : (
        <PageSettingsPane />
      )}
    </aside>
  );
}

/** Edits one widget's config; changes flow to the draft (debounced). */
function WidgetPane({
  path,
  type,
  config,
  note,
  def,
}: {
  path: WidgetPath;
  type: string;
  config: Record<string, unknown>;
  /** The editors' note on this widget (never on the site). */
  note: string;
  def?: WidgetSchemaDef;
}) {
  const { dispatch, setSel, editor: Editor } = useStudio();
  const [local, setLocal] = useState(config);
  useDebouncedOp(local, config, (value) => ({
    kind: "widget-config",
    path,
    config: value,
  }));
  const [localNote, setLocalNote] = useState(note);
  useDebouncedOp(localNote, note, (value) => ({ kind: "widget-note", path, note: value }));

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          {def?.label ?? type}
          {def?.version && (
            <span
              className="rounded bg-background px-1 py-0.5 text-[10px] font-normal text-muted"
              title={`${type} widget v${def.version}`}
            >
              v{def.version}
            </span>
          )}
          {def?.help && (
            <span className="cursor-help text-xs text-muted" title={def.help}>
              ⓘ
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={() => setSel(null)}
          className="text-xs text-muted hover:text-foreground"
        >
          ✓ Done
        </button>
      </div>
      {def?.help && <p className="mb-3 text-xs text-muted">{def.help}</p>}
      {def && (
        <Editor
          type={type}
          schema={def.schema}
          config={local}
          onChange={setLocal}
        />
      )}
      <label className="mt-4 block border-t border-line pt-3 text-xs text-muted">
        Note for editors (never shown on the site)
        <textarea
          value={localNote}
          onChange={(e) => setLocalNote(e.target.value)}
          rows={localNote ? 6 : 2}
          placeholder="How it was made, what to watch out for…"
          className="mt-1 block w-full rounded-md border border-line bg-background px-2 py-1 text-sm text-foreground"
        />
      </label>
      <div className="mt-4 flex gap-2 border-t border-line pt-3 text-xs">
        <Mini label="↑" title="Move up" onClick={() => moveSel(dispatch, setSel, path, "up")} />
        <Mini label="↓" title="Move down" onClick={() => moveSel(dispatch, setSel, path, "down")} />
        <Mini label="◀" title="Move to box left" onClick={() => moveSel(dispatch, setSel, path, "left")} />
        <Mini label="▶" title="Move to box right" onClick={() => moveSel(dispatch, setSel, path, "right")} />
        <Mini
          label="✕ delete"
          onClick={() => {
            setSel(null);
            dispatch({ kind: "widget-delete", path });
          }}
        />
      </div>
    </div>
  );
}

function moveSel(
  dispatch: StudioCtx["dispatch"],
  setSel: StudioCtx["setSel"],
  path: WidgetPath,
  dir: "up" | "down" | "left" | "right"
) {
  dispatch({ kind: "widget-move", path, dir });
  // Follow the widget so the sidebar stays attached to it.
  if (dir === "up") setSel({ ...path, w: Math.max(0, path.w - 1) });
  if (dir === "down") setSel({ ...path, w: path.w + 1 });
  if (dir === "left") setSel(null);
  if (dir === "right") setSel(null);
}

/** Page settings (meta + markdown body) when no widget is selected. */
function PageSettingsPane() {
  const { meta, body, metaSchema } = useStudio();
  const [localMeta, setLocalMeta] = useState(meta);
  const [localBody, setLocalBody] = useState(body);
  useDebouncedOp(localMeta, meta, (value) => ({ kind: "meta", patch: value }));
  useDebouncedOp(localBody, body, (value) => ({ kind: "body", body: value }));

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold">Page settings</h2>
      <p className="mb-3 text-xs text-muted">
        Click a widget in the canvas to edit it; its settings appear here.
      </p>
      <SchemaForm schema={metaSchema} value={localMeta} onChange={setLocalMeta} />
      <label className="mt-3 block">
        <span className="block text-xs font-medium uppercase tracking-wide text-muted">
          body (markdown, above the widgets)
        </span>
        <div className="mt-1">
          <MarkdownEditor value={localBody} onChange={setLocalBody} rows={6} />
        </div>
      </label>
    </div>
  );
}

/** Push local edits to the server draft ~350ms after the last keystroke. */
function useDebouncedOp<T>(local: T, server: T, toOp: (value: T) => DraftOp) {
  const { dispatch } = useStudio();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (JSON.stringify(local) === JSON.stringify(server)) return;
    const timer = setTimeout(() => dispatch(toOp(local)), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local]);
}

/* ---------- canvas chrome ---------- */

/** Clickable frame around one server-rendered widget preview. */
export function WidgetShell({
  path,
  label,
  children,
}: {
  path: WidgetPath;
  label: string;
  children: React.ReactNode;
}) {
  const { sel, setSel } = useStudio();
  const selected = sel?.r === path.r && sel?.c === path.c && sel?.w === path.w;
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        setSel(path);
      }}
      className={`relative cursor-pointer rounded-xl outline-offset-2 transition ${
        selected ? "outline-2 outline-accent" : "hover:outline-2 hover:outline-line"
      }`}
      title={`Edit ${label}`}
    >
      {selected && (
        <span className="absolute -top-2.5 left-3 z-10 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-background">
          {label}
        </span>
      )}
      {/* Previews are real widgets; keep their links from navigating. */}
      <div className="pointer-events-none">{children}</div>
    </div>
  );
}

export function CellChrome({
  r,
  c,
  span,
  canDelete,
  children,
}: {
  r: number;
  c: number;
  span: number;
  canDelete: boolean;
  children: React.ReactNode;
}) {
  const { dispatch } = useStudio();
  return (
    <div className="min-w-0 rounded-xl border border-dashed border-line/70 p-2">
      <div className="mb-1.5 flex items-center justify-between text-xs text-muted/80">
        <span className="flex items-center gap-1">
          <Mini label="−" title="Narrower" onClick={() => dispatch({ kind: "cell-resize", r, c, delta: -1 })} />
          <span className="w-3 text-center">{span}</span>
          <Mini label="+" title="Wider" onClick={() => dispatch({ kind: "cell-resize", r, c, delta: 1 })} />
        </span>
        {canDelete && (
          <Mini
            label="✕"
            title="Remove box (widgets move to the neighbour)"
            onClick={() => dispatch({ kind: "cell-delete", r, c })}
          />
        )}
      </div>
      <div className="space-y-6">{children}</div>
    </div>
  );
}

export function AddWidgetButton({ r, c, widgetCount }: { r: number; c: number; widgetCount: number }) {
  const { widgetSchemas, dispatch, setSel } = useStudio();
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 w-full rounded-lg border border-dashed border-line py-2 text-sm text-muted hover:border-accent hover:text-accent"
      >
        ＋ Add widget
      </button>
    );
  }
  return (
    <div className="mt-2 grid grid-cols-2 gap-1.5">
      {widgetSchemas.map((d) => (
        <button
          key={d.name}
          type="button"
          className="rounded-lg border border-line px-2 py-1.5 text-xs hover:border-accent"
          onClick={() => {
            setOpen(false);
            // Select the new widget so its editor opens immediately.
            dispatch({ kind: "widget-add", r, c, type: d.name }, () =>
              setSel({ r, c, w: widgetCount })
            );
          }}
        >
          {d.label}
        </button>
      ))}
      <button
        type="button"
        className="rounded-lg px-2 py-1.5 text-xs text-muted hover:text-foreground"
        onClick={() => setOpen(false)}
      >
        cancel
      </button>
    </div>
  );
}

export function RowChrome({
  r,
  cellCount,
  children,
}: {
  r: number;
  cellCount: number;
  children: React.ReactNode;
}) {
  const { dispatch } = useStudio();
  return (
    <div className="flex items-stretch gap-1.5">
      <EdgeButton title="Add box left" onClick={() => dispatch({ kind: "cell-add", r, at: 0 })} />
      <div className="min-w-0 flex-1">{children}</div>
      <EdgeButton
        title="Add box right"
        onClick={() => dispatch({ kind: "cell-add", r, at: cellCount })}
      />
      <div className="flex flex-col justify-center">
        <Mini label="✕" title="Remove row" onClick={() => dispatch({ kind: "row-delete", r })} />
      </div>
    </div>
  );
}

export function InsertRowBar({ at, prominent = false }: { at: number; prominent?: boolean }) {
  const { dispatch } = useStudio();
  if (prominent) {
    return (
      <div className="flex justify-center py-10">
        <button
          type="button"
          onClick={() => dispatch({ kind: "row-add", at })}
          className="rounded-xl border border-line bg-surface px-6 py-3 text-sm font-semibold shadow hover:border-accent"
        >
          ＋ Add row
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      title="Add row here"
      onClick={() => dispatch({ kind: "row-add", at })}
      className="group my-1 flex w-full items-center gap-2 py-1 text-xs text-muted/40 hover:text-accent"
    >
      <span className="h-px flex-1 bg-line/60 group-hover:bg-accent" />
      ＋
      <span className="h-px flex-1 bg-line/60 group-hover:bg-accent" />
    </button>
  );
}

function EdgeButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="w-5 rounded-md border border-dashed border-line/70 text-xs text-muted/50 hover:border-accent hover:text-accent"
    >
      ＋
    </button>
  );
}

function Mini({
  label,
  title,
  onClick,
}: {
  label: string;
  title?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="rounded border border-line px-1.5 py-0.5 text-muted hover:border-accent hover:text-foreground"
    >
      {label}
    </button>
  );
}

/**
 * "Translate from en with …": fills the draft with a machine translation of
 * the saved version of another language. One button per service the site has
 * a key for; nothing is saved until the editor saves.
 */
export function TranslateBar({
  slug,
  lang,
  from,
  services,
  translate,
}: {
  slug: string;
  lang: string;
  from: string;
  services: { id: string; label: string }[];
  translate: NonNullable<StudioActions["translateDraft"]>;
}) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // What the last translation of this page used: kept over the reload that shows the new draft.
  const noteKey = `imprint-translation-note:${slug}:${lang}`;
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    setNote(window.sessionStorage.getItem(noteKey));
  }, [noteKey]);
  const run = (service: { id: string; label: string }) => {
    if (!window.confirm(`Replace the ${lang} draft with a translation of the saved ${from} version, made by ${service.label}?\n\nNothing is saved until you press Save; "Undo changes" brings the saved ${lang} version back.`)) return;
    setError(null);
    startTransition(async () => {
      const result = await translate(slug, lang, from, service.id);
      // A full reload: every field of the sidebar must show the new draft.
      if (result.ok) {
        if (result.note) window.sessionStorage.setItem(noteKey, result.note);
        else window.sessionStorage.removeItem(noteKey);
        window.location.reload();
      } else setError(result.error ?? "The translation failed");
    });
  };
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted">
        Translate from <code>{from}</code> with:
      </span>
      {services.map((service) => (
        <button
          key={service.id}
          type="button"
          disabled={busy}
          onClick={() => run(service)}
          className="rounded-md border border-line px-2.5 py-0.5 font-semibold hover:border-accent disabled:opacity-50"
        >
          {service.label}
        </button>
      ))}
      {busy && <span className="text-muted">translating… this can take a minute</span>}
      {!busy && !error && note && <span className="text-muted">Last translation — {note}</span>}
      {error && (
        <span role="alert" className="text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}
