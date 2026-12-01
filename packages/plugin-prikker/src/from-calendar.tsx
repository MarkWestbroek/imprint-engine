"use client";

import { useId, useState } from "react";
import type { Busy, Moment, Suggestion } from "./busy";
import { ErrorText, ICON, secondaryButton } from "./ui";

/** Largest file read: a calendar export of years stays well below this. */
const MAX_BYTES = 20 * 1024 * 1024;

/**
 * "Vul in vanuit mijn agenda" (level A, a file): the participant picks an
 * exported calendar; the browser reads it (busy.ts, loaded only now) and
 * proposes an answer per moment. The file is not uploaded: nothing of it
 * leaves this page, only the answers the participant checks and sends.
 */
export function FromCalendar({
  moments,
  durationMinutes,
  zone,
  maybe,
  onSuggest,
}: {
  moments: Moment[];
  durationMinutes: number | null;
  zone: string;
  maybe: boolean;
  onSuggest: (s: Record<string, Suggestion>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const id = useId();

  const read = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setDone(null);
    if (file.size > MAX_BYTES) return setError("Dit bestand is te groot (meer dan 20 MB). Exporteer alleen de komende maanden.");
    setReading(true);
    try {
      const { busyFromIcs, exportRange, readWindow, suggest } = await import("./busy");
      const ics = await file.text();
      const [from, to] = readWindow(moments, durationMinutes, zone);
      const busy = busyFromIcs(ics, from, to, zone);
      const covered = exportRange(ics);
      const s = suggest(moments, busy, { durationMinutes, zone, maybe, covered });
      const outside = Object.values(s).filter((x) => x.answer === null).length;
      if (outside === moments.length) {
        // Nothing to fill in: say why instead of a page full of "yes".
        setError(`Je export loopt van ${period(covered!, zone)}; de momenten vallen daarbuiten. Exporteer opnieuw en kies een periode met de momenten erin (zie hieronder).`);
        setReading(false);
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
    } catch {
      setError("Dit bestand kon niet worden gelezen als agenda. Kies een .ics-bestand (iCalendar).");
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
  return (
    <div className="space-y-3 rounded-md border border-line p-4">
      <p className="flex items-center gap-2 font-semibold">
        {ICON.calendar}
        Vul in vanuit mijn agenda
      </p>
      <p className="text-[.95rem]">
        Kies een export van je agenda (een <b>.ics</b>-bestand). Je browser leest het hier en zet bij elk moment een antwoord klaar. <b>Het bestand wordt niet verstuurd</b>: alleen de antwoorden die jij daarna verstuurt, gaan naar de organisator.
      </p>
      <label htmlFor={id} className="block">
        <span className="sr-only">Agendabestand (.ics)</span>
        <input
          id={id}
          type="file"
          accept=".ics,text/calendar"
          disabled={reading}
          className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-md file:border-2 file:border-muted file:bg-transparent file:px-4 file:font-bold file:text-foreground"
          onChange={(e) => read(e.target.files?.[0])}
        />
      </label>
      {reading && <p className="text-sm text-muted">Agenda lezen…</p>}
      <ErrorText error={error} />
      {done && (
        <p className="text-sm font-semibold" role="status">
          {done}
        </p>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer underline">Hoe exporteer ik mijn agenda?</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <b>Outlook (klassiek, Windows):</b> ga naar de agenda, kies <i>Bestand › Agenda opslaan</i> en dan <i>Meer opties</i>. Zet het <i>Datumbereik</i> op <i>Datums opgeven</i> met de momenten erin (standaard is het alleen vandaag) en <i>Details</i> op <i>Alleen beschikbaarheid</i>. In de nieuwe Outlook en Outlook op het web kan exporteren (nog) niet.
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
