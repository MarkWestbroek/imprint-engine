"use client";

import { useState } from "react";
import type { Answer } from "./store";

/** Small shared pieces of the prikker's islands, on the site's tokens only. */

export const inputClass = "rounded-md border border-line bg-background px-3 py-2 text-foreground focus:outline-2 focus:outline-accent";
export const primaryButton = "rounded-md bg-accent px-4 py-2 font-semibold text-background hover:bg-accent-strong disabled:opacity-50";
export const secondaryButton = "rounded-md border border-line px-4 py-2 hover:bg-surface disabled:opacity-50";

export function Field({ id, label, hint, required, children }: { id: string; label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold">
        {label}
        {required && <span className="text-muted"> (verplicht)</span>}
      </label>
      {children}
      {hint && <span className="text-sm text-muted">{hint}</span>}
    </div>
  );
}

export function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md border border-accent px-3 py-2 font-semibold">
      {error}
    </p>
  );
}

export function CopyLink({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <span className="font-semibold">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <input readOnly value={url} aria-label={label} className={`${inputClass} min-w-0 flex-1 font-mono text-sm`} onFocus={(e) => e.currentTarget.select()} />
        <button
          type="button"
          className={secondaryButton}
          onClick={async () => {
            await navigator.clipboard?.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Gekopieerd" : "Kopieer"}
        </button>
      </div>
    </div>
  );
}

/** An answer as symbol and word — never by colour alone (NL Design System). */
export const ANSWER_LABEL: Record<Answer, string> = { yes: "ja", maybe: "misschien", no: "nee" };
const SYMBOL: Record<Answer, string> = { yes: "✓", maybe: "?", no: "✗" };
const STYLE: Record<Answer, string> = { yes: "bg-accent text-background", maybe: "border border-dashed border-accent", no: "text-muted" };

export function AnswerMark({ answer }: { answer: Answer | undefined }) {
  if (!answer) return <span className="text-muted" aria-label="geen antwoord">–</span>;
  return (
    <span className={`inline-flex min-w-7 items-center justify-center rounded px-1 ${STYLE[answer]}`}>
      <span aria-hidden="true">{SYMBOL[answer]}</span>
      <span className="sr-only">{ANSWER_LABEL[answer]}</span>
    </span>
  );
}
