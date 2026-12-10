"use client";

/**
 * "Afdrukken / PDF": opens the browser's print dialog, where "Opslaan als
 * PDF" makes the file. What is printed is shaped by print.css (data-print).
 */
export function PrintButton({ label = "Afdrukken / PDF", className }: { label?: string; className?: string }) {
  return (
    <button
      type="button"
      data-print="hide"
      onClick={() => window.print()}
      className={className ?? "text-xs text-muted underline-offset-2 hover:text-foreground hover:underline"}
    >
      {label}
    </button>
  );
}
