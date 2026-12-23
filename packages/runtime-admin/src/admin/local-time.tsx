"use client";

import { useSyncExternalStore } from "react";

/**
 * Times in the admin are shown and entered in the time zone of the editor's
 * browser. The server does not know that zone, so the server render says UTC
 * (with the word, so it is never mistaken for local time) and the browser
 * replaces it after hydration.
 */

const subscribe = () => () => {};
/** False on the server and during hydration, true from then on. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** `2026-12-23 19:49` in the zone the code runs in (the browser's, in the browser). */
export function localStamp(date: Date, seconds = false): string {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}` +
    (seconds ? `:${pad(date.getSeconds())}` : "")
  );
}

/** The same shape in UTC: what the server renders. */
export function utcStamp(date: Date, seconds = false): string {
  return `${date.toISOString().slice(0, seconds ? 19 : 16).replace("T", " ")} UTC`;
}

/** ISO moment → value of an `<input type="datetime-local">` in this zone (minute precision). */
export function isoToLocalInput(iso: string | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : localStamp(date).replace(" ", "T");
}

/** Value of an `<input type="datetime-local">`, read in this zone → ISO moment ("" stays ""). */
export function localInputToIso(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/** A moment in the editor's own time zone; the tooltip names the zone. */
export function LocalTime({ at, seconds = false }: { at: Date | string; seconds?: boolean }) {
  const mounted = useMounted();
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return <>—</>;
  const zone = mounted ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";
  return (
    <time dateTime={date.toISOString()} title={mounted ? `Your time (${zone})` : undefined}>
      {mounted ? localStamp(date, seconds) : utcStamp(date, seconds)}
    </time>
  );
}
