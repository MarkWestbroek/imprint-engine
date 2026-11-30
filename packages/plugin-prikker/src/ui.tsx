"use client";

import { useState } from "react";
import type { Answer } from "./store";

/**
 * Small shared pieces of the prikker's islands, on the site's tokens only.
 * A border that means something (an input, a button without fill) is `muted`,
 * not `line`: `line` is decorative and misses the 3:1 of WCAG 1.4.11.
 */

export const inputClass = "min-h-11 w-full rounded-md border-[1.5px] border-muted bg-background px-3 py-2.5 text-foreground";
export const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border-2 border-accent-strong bg-accent-strong px-[1.15rem] py-3 font-bold leading-tight text-background hover:border-accent hover:bg-accent disabled:opacity-60";
export const secondaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border-2 border-muted bg-transparent px-[1.15rem] py-3 font-bold leading-tight text-foreground hover:border-foreground hover:bg-surface disabled:opacity-60";

/** Line icons of the design (decorative: the text next to them says it). */
const iconProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-[1.1rem] flex-none" } as const;
export const ICON = {
  pin: (
    <svg {...iconProps}>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  ),
  clock: (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  person: (
    <svg {...iconProps}>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </svg>
  ),
  info: (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      <circle cx="12" cy="8" r=".6" fill="currentColor" />
    </svg>
  ),
  lock: (
    <svg {...iconProps}>
      <path d="M7 11V8a5 5 0 0 1 9.6-2" />
      <rect x="5" y="11" width="14" height="10" rx="2" />
    </svg>
  ),
  calendar: (
    <svg {...iconProps}>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </svg>
  ),
  copy: (
    <svg {...iconProps}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5" />
    </svg>
  ),
};

/** A quiet note on the surface with an icon (design: `.notice`). */
export function Notice({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-md bg-surface px-4 py-3.5 text-[.95rem] text-foreground [&>svg]:mt-[.15rem] [&>svg]:size-5 [&>svg]:text-accent">
      {icon}
      <div>{children}</div>
    </div>
  );
}

export function Field({ id, label, hint, required, optional, children }: { id: string; label: string; hint?: string; required?: boolean; optional?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-bold">
        {label}
        {required && <span className="font-normal text-muted"> (verplicht)</span>}
        {optional && <span className="font-normal text-muted"> (optioneel)</span>}
      </label>
      {children}
      {hint && <span className="text-[.92rem] text-muted">{hint}</span>}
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
          {ICON.copy}
          {copied ? "Gekopieerd" : "Kopieer"}
        </button>
      </div>
    </div>
  );
}

/** An answer as shape, sign and word — never by colour alone (NL Design System; design AGENDAAS-DESIGN). */
export const ANSWER_LABEL: Record<Answer, string> = { yes: "ja", maybe: "misschien", no: "nee" };
const SYMBOL: Record<Answer, string> = { yes: "✓", maybe: "?", no: "×" };
/** ja = filled circle, misschien = dashed circle, nee = thin circle. */
const STYLE: Record<Answer, string> = {
  yes: "bg-accent-strong text-background",
  maybe: "border-2 border-dashed border-accent text-accent font-bold",
  no: "border border-muted text-muted",
};

export function AnswerMark({ answer }: { answer: Answer | undefined }) {
  if (!answer)
    return (
      <span className="text-muted">
        <span aria-hidden="true">–</span>
        <span className="sr-only">geen antwoord</span>
      </span>
    );
  return (
    <span className={`inline-grid size-7 place-items-center rounded-full text-sm leading-none ${STYLE[answer]}`}>
      <span aria-hidden="true">{SYMBOL[answer]}</span>
      <span className="sr-only">{ANSWER_LABEL[answer]}</span>
    </span>
  );
}

/** The "open plek" of the design: --color-accent-2 where a site has it, else the accent. */
export const SPOT_BG = "bg-[var(--color-accent-2,var(--color-accent))]";
export const SPOT_BAND = "bg-[color-mix(in_srgb,var(--color-accent-2,var(--color-accent))_16%,transparent)]";

/** A label "Beste" on the open spot; text in the foreground colour (never yellow text). */
export function BestLabel() {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--color-on-spot,var(--color-foreground))] ${SPOT_BG}`}>Beste</span>;
}
