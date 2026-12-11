"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { ActionResult, Target, ThreadItem, ThreadStatus } from "./actions";
import { Margin } from "./margin";
import { AnnotationText } from "./text";

/**
 * The annotations on an item (design/annotaties.md): the thread below it
 * (annotations on the whole item, with their replies), and — when the type
 * allows it — the balloons in the margin for annotations on a segment of
 * the body (margin.tsx). A form for whoever the policy allows, edit and
 * remove on your own, hide for moderators, "bewerkt" with earlier versions,
 * and the flag that the item changed after an annotation was made. Fetched
 * in the browser, so the item's page stays prerendered.
 */
export type Run = (action: string, ...args: unknown[]) => Promise<boolean>;

/**
 * On paper the thread is off, unless the page asks for it (data-print-annotations,
 * runtime-admin/print.css): then the annotations print without forms and buttons,
 * and those on a passage as a list with their quote instead of balloons.
 * `printOnly`: the read-only variant for a print version of many items (a wiki
 * as one document): no forms, no margin, nothing when there are no annotations.
 */
export function AnnotationThread({
  target,
  call,
  loginHref,
  title = "Reacties",
  printOnly = false,
}: {
  target: Target;
  call?: PluginCall;
  loginHref: string;
  title?: string;
  printOnly?: boolean;
}) {
  const [status, setStatus] = useState<ThreadStatus | null | undefined>(undefined);
  const [items, setItems] = useState<ThreadItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!call) return;
    const [s, l] = await Promise.all([call("annotations", "status", target), call("annotations", "list", target)]);
    setStatus(s as ThreadStatus | null);
    setItems((l as ThreadItem[] | null) ?? []);
  }, [call, target]);

  useEffect(() => {
    refresh().catch(() => setStatus(null));
  }, [refresh]);

  if (!call || status === undefined || status === null || status.setting === "off") return null;
  if (printOnly && items.length === 0) return null;
  // Read-only in a print version: no reply, edit or moderation buttons.
  const shown: ThreadStatus = printOnly ? { ...status, canAnnotate: false, canModerate: false, name: null } : status;

  const run: Run = async (action, ...args) => {
    setError(null);
    // An `add` carries the page it happens on, so a notification can link back here.
    if (action === "add") args = [args[0], args[1], { ...((args[2] as object | undefined) ?? {}), href: window.location.pathname }];
    const result = (await call("annotations", action, ...args)) as ActionResult;
    if (!result.ok) setError(result.error ?? "Dat lukte niet.");
    await refresh();
    return result.ok;
  };

  const count = (list: ThreadItem[]): number => list.reduce((n, i) => n + 1 + count(i.replies), 0);
  const whole = items.filter((i) => i.selector.length === 0);
  const inline = items.filter((i) => i.selector.length > 0);

  return (
    <section data-print={items.length > 0 ? "annotations" : "hide"} className={`${printOnly ? "mt-6" : "mt-12"} max-w-3xl border-t border-line pt-6`} aria-label={title}>
      <h2 className="text-xl font-semibold">
        {title} <span className="font-normal text-muted">({count(items)})</span>
      </h2>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {items.length === 0 && <p className="mt-2 text-sm text-muted">Nog geen reacties.</p>}
      {status.inline && !printOnly && <Margin target={target} items={inline} status={status} run={run} call={call} />}
      {inline.length > 0 && (
        // On paper (and in a print version) the passages as a list with their quote; on screen the margin has them.
        <div className={printOnly ? "mt-4" : "mt-4 hidden print:block"}>
          <h3 className="text-sm font-semibold text-muted">Kanttekeningen bij de tekst</h3>
          <div className="mt-2 space-y-3">
            {inline.map((item) => (
              <div key={item.slug}>
                {item.quote && <blockquote className="border-l-2 border-line pl-3 text-sm italic text-muted">{item.quote}</blockquote>}
                <ul className="mt-1">
                  <Item item={item} status={shown} run={run} call={call} depth={0} compact />
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
      <ul className="mt-4 space-y-4">
        {whole.map((item) => (
          <Item key={item.slug} item={item} status={shown} run={run} call={call} depth={0} />
        ))}
      </ul>
      {printOnly ? null : status.canAnnotate ? (
        <Composer label="Reageer" onSubmit={(text) => run("add", target, text)} />
      ) : !status.signedIn ? (
        <p data-print="hide" className="mt-6 text-sm text-muted">
          <Link href={loginHref} className="underline">
            Log in
          </Link>{" "}
          om te reageren.
        </p>
      ) : null}
    </section>
  );
}

export function Composer({ label, initial = "", autoFocus, onSubmit, onCancel }: { label: string; initial?: string; autoFocus?: boolean; onSubmit: (text: string) => Promise<boolean>; onCancel?: () => void }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <form
      data-print="hide"
      className="mt-4 space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const ok = await onSubmit(text);
        if (ok) setText("");
        setBusy(false);
        if (ok) onCancel?.();
      }}
    >
      <textarea
        className="min-h-20 w-full rounded-md border border-line bg-background px-3 py-2"
        placeholder="Je reactie (Markdown mag)"
        value={text}
        onChange={(e) => setText(e.target.value)}
        required
        maxLength={20000}
        autoFocus={autoFocus}
      />
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-background hover:bg-accent-strong disabled:opacity-60">
          {busy ? "Bezig…" : label}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-sm text-muted underline-offset-2 hover:underline">
            Annuleren
          </button>
        )}
      </div>
    </form>
  );
}

const when = (iso: string) => new Date(iso).toLocaleString("nl-NL", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam" });

export function Item({ item, status, run, call, depth, compact }: { item: ThreadItem; status: ThreadStatus; run: Run; call: PluginCall; depth: number; compact?: boolean }) {
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [versions, setVersions] = useState<{ at: string; text: string }[] | null>(null);
  const own = !!status.name && item.author === status.name;
  const quiet = "text-xs text-muted underline-offset-2 hover:underline";
  return (
    <li className={`rounded-md border border-line ${compact ? "p-3" : "p-4"} ${item.hidden ? "opacity-60" : ""} ${depth > 0 ? "bg-surface" : "bg-background"}`}>
      <p className="text-xs text-muted">
        <span className="font-semibold text-foreground">{item.author}</span> · {when(item.created)}
        {item.motivation === "questioning" && " · vraag"}
        {item.edited && (
          <>
            {" · "}
            <button type="button" className={quiet} onClick={async () => setVersions(versions ? null : ((await call("annotations", "history", item.slug)) as { at: string; text: string }[] | null) ?? [])}>
              bewerkt
            </button>
          </>
        )}
        {item.hidden && " · verborgen door een beheerder"}
        {item.changedSince && <span className="ml-2 rounded-full bg-surface px-2 py-0.5">de tekst is sindsdien gewijzigd</span>}
      </p>
      {editing ? (
        <Composer label="Opslaan" initial={item.text} onSubmit={(t) => run("edit", item.slug, t)} onCancel={() => setEditing(false)} />
      ) : (
        <AnnotationText text={item.text} className={`mt-2 leading-relaxed ${compact ? "text-sm" : "text-[15px]"}`} />
      )}
      {versions && versions.length > 1 && (
        <ul className="mt-2 space-y-1 border-l-2 border-line pl-3 text-sm text-muted">
          {versions.slice(1).map((v) => (
            <li key={v.at}>
              <span className="text-xs">{when(v.at)}:</span> {v.text}
            </li>
          ))}
        </ul>
      )}
      <div data-print="hide" className="mt-2 flex flex-wrap gap-3">
        {status.canAnnotate && depth < 4 && !replying && (
          <button type="button" className={quiet} onClick={() => setReplying(true)}>
            beantwoorden
          </button>
        )}
        {own && !editing && (
          <button type="button" className={quiet} onClick={() => setEditing(true)}>
            bewerken
          </button>
        )}
        {own && (
          <button type="button" className={quiet} onClick={() => confirm("Deze reactie verwijderen?") && run("remove", item.slug)}>
            verwijderen
          </button>
        )}
        {status.canModerate && !own && (
          <button type="button" className={quiet} onClick={() => run("hide", item.slug, !item.hidden)}>
            {item.hidden ? "weer tonen" : "verbergen"}
          </button>
        )}
      </div>
      {replying && <Composer label="Beantwoord" autoFocus onSubmit={(t) => run("add", { type: "annotation", slug: item.slug }, t)} onCancel={() => setReplying(false)} />}
      {item.replies.length > 0 && (
        <ul className={`mt-3 space-y-3 ${compact ? "pl-2" : "pl-4"}`}>
          {item.replies.map((r) => (
            <Item key={r.slug} item={r} status={status} run={run} call={call} depth={depth + 1} compact={compact} />
          ))}
        </ul>
      )}
    </li>
  );
}
