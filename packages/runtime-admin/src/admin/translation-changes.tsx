"use client";

import { useEffect, useState, useTransition } from "react";
import type { TranslationActions } from "./types";

type Outcome = { lang: string; state: string; texts?: number; note?: string; error?: string };
const outcomesKey = (slug: string) => `imprint-proposals:${slug}`;
const button = "rounded-md border border-line px-2.5 py-0.5 font-semibold hover:border-accent disabled:opacity-50";

/**
 * "Translate my changes": asks a translation service for a proposal for
 * every language that is behind the saved source, then opens the review
 * screen. Nothing is saved by this.
 */
export function ProposeBar({
  slug,
  source,
  behind,
  services,
  propose,
  reviewHref,
}: {
  slug: string;
  source: string;
  /** The languages that are behind the saved source. */
  behind: string[];
  services: { id: string; label: string }[];
  propose: TranslationActions["propose"];
  reviewHref: string;
}) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (behind.length === 0 || services.length === 0) return null;
  const run = (service: { id: string; label: string }) => {
    if (!window.confirm(`Ask ${service.label} to bring ${behind.join(", ")} in line with the saved ${source} version?\n\nOnly the texts you changed are translated. You review each proposal before anything is saved.`)) return;
    setError(null);
    startTransition(async () => {
      const result = await propose(slug, service.id);
      if (!result.ok) return setError(result.error ?? "That did not work");
      window.sessionStorage.setItem(outcomesKey(slug), JSON.stringify(result.outcomes ?? []));
      window.location.assign(reviewHref);
    });
  };
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted">
        Behind this version: <code>{behind.join(", ")}</code>. Translate my changes with:
      </span>
      {services.map((service) => (
        <button key={service.id} type="button" disabled={busy} onClick={() => run(service)} className={button}>
          {service.label}
        </button>
      ))}
      {busy && <span className="text-muted">translating… this can take a minute</span>}
      {error && (
        <span role="alert" className="text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}

/** What the last round of proposals did, per language: shown once on the review screen. */
export function ProposeOutcomes({ slug }: { slug: string }) {
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  useEffect(() => {
    const raw = window.sessionStorage.getItem(outcomesKey(slug));
    if (!raw) return;
    window.sessionStorage.removeItem(outcomesKey(slug));
    try {
      setOutcomes(JSON.parse(raw) as Outcome[]);
    } catch {
      // Nothing to show.
    }
  }, [slug]);
  if (outcomes.length === 0) return null;
  return (
    <ul role="status" className="mb-4 space-y-1 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm">
      {outcomes.map((o) => (
        <li key={o.lang}>
          <code>{o.lang}</code>:{" "}
          {o.state === "proposed"
            ? `${o.texts ?? 0} ${o.texts === 1 ? "text" : "texts"} translated${o.note ? ` — ${o.note}` : ""}`
            : o.state === "current"
              ? "nothing to translate: it follows the source again"
              : `failed: ${o.error ?? "unknown error"}`}
        </li>
      ))}
    </ul>
  );
}

/** Accept, edit or discard one proposal. */
export function ProposalButtons({
  slug,
  lang,
  stale,
  editHref,
  actions,
}: {
  slug: string;
  lang: string;
  /** Why it can no longer be accepted, or null. */
  stale: string | null;
  editHref: string;
  actions: Pick<TranslationActions, "accept" | "discard" | "edit">;
}) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (what: () => Promise<{ ok: boolean; error?: string }>, then: () => void) => {
    setError(null);
    startTransition(async () => {
      const result = await what();
      if (result.ok) then();
      else setError(result.error ?? "That did not work");
    });
  };
  const reload = () => window.location.reload();
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <button type="button" disabled={busy || Boolean(stale)} onClick={() => run(() => actions.accept(slug, lang), reload)} className="rounded-md bg-accent px-3 py-1 font-semibold text-background disabled:opacity-50">
        Accept
      </button>
      <button type="button" disabled={busy || Boolean(stale)} onClick={() => run(() => actions.edit(slug, lang), () => window.location.assign(editHref))} className={button}>
        Edit in the studio
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (window.confirm(`Discard the proposal for ${lang}? The ${lang} version stays as it is.`)) run(() => actions.discard(slug, lang), reload);
        }}
        className={button}
      >
        Discard
      </button>
      {busy && <span className="text-muted">working…</span>}
      {error && (
        <span role="alert" className="text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}

/** Accept every proposal that can still be accepted, one after the other. */
export function AcceptAll({ slug, langs, accept }: { slug: string; langs: string[]; accept: TranslationActions["accept"] }) {
  const [busy, startTransition] = useTransition();
  const [errors, setErrors] = useState<string[]>([]);
  if (langs.length < 2) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (!window.confirm(`Accept the proposals for ${langs.join(", ")}? Each becomes the new version of that language.`)) return;
          setErrors([]);
          startTransition(async () => {
            const failed: string[] = [];
            for (const lang of langs) {
              const result = await accept(slug, lang);
              if (!result.ok) failed.push(`${lang}: ${result.error ?? "failed"}`);
            }
            if (failed.length === 0) window.location.reload();
            else setErrors(failed);
          });
        }}
        className="rounded-md bg-accent px-4 py-1.5 font-semibold text-background disabled:opacity-50"
      >
        Accept all ({langs.length})
      </button>
      {busy && <span className="text-muted">saving…</span>}
      {errors.length > 0 && (
        <span role="alert" className="text-red-400">
          {errors.join(" · ")} <button type="button" className="underline" onClick={() => window.location.reload()}>Reload</button>
        </span>
      )}
    </div>
  );
}
