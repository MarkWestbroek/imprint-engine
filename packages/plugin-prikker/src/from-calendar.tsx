"use client";

import { useEffect, useId, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { Busy, Moment, Suggestion } from "./busy";
import { ErrorText, ICON, inputClass, secondaryButton } from "./ui";

/** Largest file read: a calendar export of years stays well below this. */
const MAX_BYTES = 20 * 1024 * 1024;
/** Where the address is kept when the participant asks for it (this device only). */
const REMEMBER_KEY = "agendaas:agenda-adres";

type Mode = "file" | "url";

/**
 * "Vul in vanuit mijn agenda" (plan §5.2). Two ways in, one outcome: an
 * answer per moment to check and send.
 * - A file (level A): the browser reads the export (busy.ts, loaded only
 *   now). Nothing of it leaves this page.
 * - A published address (level B): browsers may not fetch most calendar
 *   addresses themselves, so the server fetches it once and sends back only
 *   the busy times around these moments, without subjects
 *   (`calendarFromUrl`). Address and calendar are not stored.
 */
export function FromCalendar({
  moments,
  durationMinutes,
  zone,
  maybe,
  onSuggest,
  call,
  token,
}: {
  moments: Moment[];
  durationMinutes: number | null;
  zone: string;
  maybe: boolean;
  onSuggest: (s: Record<string, Suggestion>) => void;
  call?: PluginCall;
  token: string;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("file");
  const [url, setUrl] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const id = useId();

  useEffect(() => {
    const kept = window.localStorage.getItem(REMEMBER_KEY);
    if (kept) {
      setUrl(kept);
      setRemember(true);
      setMode("url");
    }
  }, []);

  /** Shared by both ways in: busy blocks (+ the period an export covers) → suggestions and a status line. */
  const apply = async (busy: Busy[], covered: [number, number] | null, source: string) => {
    const { suggest } = await import("./busy");
    const s = suggest(moments, busy, { durationMinutes, zone, maybe, covered });
    const outside = Object.values(s).filter((x) => x.answer === null).length;
    if (outside === moments.length) {
      // Nothing to fill in: say why instead of a page full of "yes".
      setError(`${source} loopt van ${period(covered!, zone)}; de momenten vallen daarbuiten. Kies een periode met de momenten erin (zie hieronder).`);
      return;
    }
    onSuggest(s);
    const n = Object.values(s).filter((x) => x.busy.length).length;
    const filled = moments.length - outside;
    setDone(
      (busy.length === 0
        ? `Je agenda is leeg rond ${outside ? `${filled} van de ${moments.length} momenten` : "deze momenten"}: daar staat ja. Klopt dat? Controleer het en verstuur.`
        : `Ingevuld: bij ${n} van de ${filled} momenten staat iets in je agenda. Controleer het en verstuur.`) +
        (outside ? ` ${outside} ${outside === 1 ? "moment valt" : "momenten vallen"} buiten de periode van je export (${period(covered!, zone)}); die vul je zelf in.` : "")
    );
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setDone(null);
    if (file.size > MAX_BYTES) return setError("Dit bestand is te groot (meer dan 20 MB). Exporteer alleen de komende maanden.");
    setReading(true);
    try {
      const { busyFromIcs, exportRange, readWindow } = await import("./busy");
      const ics = await file.text();
      const [from, to] = readWindow(moments, durationMinutes, zone);
      await apply(busyFromIcs(ics, from, to, zone), exportRange(ics), "Je export");
    } catch {
      setError("Dit bestand kon niet worden gelezen als agenda. Kies een .ics-bestand (iCalendar).");
    }
    setReading(false);
  };

  const readUrl = async () => {
    if (!call || !url.trim()) return;
    setError(null);
    setDone(null);
    setReading(true);
    try {
      const r = (await call("prikker", "calendarFromUrl", token, url.trim(), zone)) as { ok: boolean; error?: string; busy?: Busy[]; covered?: [number, number] | null };
      if (!r.ok) setError(r.error ?? "De agenda kon niet worden opgehaald.");
      else {
        if (remember) window.localStorage.setItem(REMEMBER_KEY, url.trim());
        else window.localStorage.removeItem(REMEMBER_KEY);
        await apply(r.busy ?? [], r.covered ?? null, "Je gepubliceerde agenda");
      }
    } catch {
      setError("De agenda kon niet worden opgehaald. Probeer het nog eens.");
    }
    setReading(false);
  };

  if (!open) {
    return (
      <button type="button" className={secondaryButton} onClick={() => setOpen(true)}>
        {ICON.calendar}
        Vul in vanuit mijn agenda
      </button>
    );
  }
  const tab = (m: Mode, label: string) => (
    <label className={`relative ${m === "url" ? "border-l-[1.5px] border-muted" : ""}`}>
      <input
        type="radio"
        className="peer sr-only"
        name={`${id}-mode`}
        checked={mode === m}
        onChange={() => {
          setMode(m);
          setError(null);
          setDone(null);
        }}
      />
      <span className="flex min-h-11 cursor-pointer items-center px-4 font-semibold peer-checked:bg-accent-strong peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-4 peer-focus-visible:outline-accent">
        {label}
      </span>
    </label>
  );
  return (
    <div className="space-y-3 rounded-md border border-line p-4">
      <p className="flex items-center gap-2 font-semibold">
        {ICON.calendar}
        Vul in vanuit mijn agenda
      </p>
      <div role="radiogroup" aria-label="Hoe lees je je agenda in?" className="inline-flex overflow-hidden rounded-md border-[1.5px] border-muted">
        {tab("file", "Bestand")}
        {tab("url", "Agenda-adres")}
      </div>

      {mode === "file" ? (
        <>
          <p className="text-[.95rem]">
            Kies een export van je agenda (een <b>.ics</b>-bestand). Je browser leest het hier en zet bij elk moment een antwoord klaar. <b>Het bestand wordt niet verstuurd</b>: alleen de antwoorden die jij daarna verstuurt, gaan naar de organisator.
          </p>
          <label htmlFor={`${id}-file`} className="block">
            <span className="sr-only">Agendabestand (.ics)</span>
            <input
              id={`${id}-file`}
              type="file"
              accept=".ics,text/calendar"
              disabled={reading}
              className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-md file:border-2 file:border-muted file:bg-transparent file:px-4 file:font-bold file:text-foreground"
              onChange={(e) => readFile(e.target.files?.[0])}
            />
          </label>
        </>
      ) : (
        <>
          <p className="text-[.95rem]">
            Plak het gepubliceerde adres van je agenda. Onze server haalt het <b>één keer</b> op en geeft alleen terug wanneer je bezet bent rond deze momenten, zonder onderwerpen. <b>Het adres en je agenda worden niet bewaard.</b>
          </p>
          <div className="flex flex-wrap gap-2">
            <label htmlFor={`${id}-url`} className="sr-only">
              Agenda-adres
            </label>
            <input
              id={`${id}-url`}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://… of webcal://…"
              className={`${inputClass} min-w-0 flex-1 font-mono text-sm`}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  readUrl();
                }
              }}
              maxLength={2048}
            />
            <button type="button" className={secondaryButton} disabled={reading || !call || !url.trim()} onClick={readUrl}>
              Ophalen
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Onthoud dit adres op dit apparaat (alleen in deze browser)
          </label>
        </>
      )}

      {reading && <p className="text-sm text-muted">Agenda lezen…</p>}
      <ErrorText error={error} />
      {done && (
        <p className="text-sm font-semibold" role="status">
          {done}
        </p>
      )}

      {mode === "file" ? (
        <details className="text-sm">
          <summary className="cursor-pointer underline">Hoe exporteer ik mijn agenda?</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <b>Outlook (klassiek, Windows):</b> ga naar de agenda, kies <i>Bestand › Agenda opslaan</i> en dan <i>Meer opties</i>. Zet het <i>Datumbereik</i> op <i>Datums opgeven</i> met de momenten erin (standaard is het alleen vandaag) en <i>Details</i> op <i>Alleen beschikbaarheid</i>. In de nieuwe Outlook en Outlook op het web kan exporteren niet: gebruik daar het agenda-adres.
            </li>
            <li>
              <b>Google Agenda:</b> <i>Instellingen › Importeren en exporteren › Exporteren</i>. Je krijgt een zip; pak die uit en kies het .ics-bestand van je agenda.
            </li>
            <li>
              <b>Apple Agenda:</b> selecteer de agenda en kies <i>Archief › Exporteer › Exporteer…</i>.
            </li>
          </ul>
          <p className="mt-2 text-muted">Vrij gemarkeerde en geannuleerde afspraken tellen niet mee; afspraken onder voorbehoud worden &ldquo;misschien&rdquo;.</p>
        </details>
      ) : (
        <details className="text-sm">
          <summary className="cursor-pointer underline">Waar vind ik het adres van mijn agenda?</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <b>Outlook (op het web en de nieuwe Outlook):</b> <i>Instellingen › Agenda › Gedeelde agenda&rsquo;s › Een agenda publiceren</i>. Kies je agenda en <i>Kan zien wanneer ik bezet ben</i>, dan <i>Publiceren</i>, en kopieer de <b>ICS</b>-koppeling. Staat publiceren uit, dan heeft je organisatie dat zo ingesteld; gebruik dan een bestand.
            </li>
            <li>
              <b>Google Agenda:</b> <i>Instellingen</i>, kies je agenda links, dan <i>Agenda integreren › Geheim adres in iCal-indeling</i>.
            </li>
            <li>
              <b>Apple (iCloud):</b> een agenda openbaar delen maakt hem voor iedereen met de link zichtbaar, met onderwerpen. Gebruik liever een bestand.
            </li>
          </ul>
          <p className="mt-2 text-muted">
            Een gepubliceerd adres is geheim: wie het heeft, ziet je agenda zolang het gepubliceerd is. Intrekken kan in dezelfde instellingen. Vrij gemarkeerde en geannuleerde afspraken tellen niet mee; afspraken onder voorbehoud worden &ldquo;misschien&rdquo;.
          </p>
        </details>
      )}
    </div>
  );
}

const dayFmt = (ms: number, zone: string) => new Intl.DateTimeFormat("nl-NL", { timeZone: zone, day: "numeric", month: "short" }).format(new Date(ms));
/** "1 dec t/m 1 dec": the end is exclusive (midnight), so the last day shown is the day before. */
const period = ([s, e]: [number, number], zone: string) => `${dayFmt(s, zone)} t/m ${dayFmt(e - 1, zone)}`;

const hm = (ms: number, zone: string) => new Intl.DateTimeFormat("nl-NL", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(new Date(ms));

/** What the calendar said about one moment, for the participant only (never sent). */
export function CalendarNote({ suggestion, zone }: { suggestion: Suggestion | undefined; zone: string }) {
  if (!suggestion) return null;
  if (suggestion.answer === null) return <span className="block text-xs text-muted">Je agenda: buiten de periode van je export</span>;
  if (suggestion.busy.length === 0) return <span className="block text-xs text-muted">Je agenda: vrij</span>;
  const label = (b: Busy) => `${b.allDay ? "hele dag" : `${hm(b.start, zone)}–${hm(b.end, zone)}`}${b.kind === "tentative" ? " (onder voorbehoud)" : ""}${b.summary ? ` ${b.summary}` : ""}`;
  const shown = suggestion.busy.slice(0, 2).map(label).join("; ");
  const more = suggestion.busy.length > 2 ? ` en nog ${suggestion.busy.length - 2}` : "";
  return (
    <span className="block text-xs">
      Je agenda: {shown}
      {more}
    </span>
  );
}
