"use client";

import { useId, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { ActionResult } from "./actions";
import type { EditInput, ManageView, OptionInput } from "./service";
import { formatDay, formatMomentLine, localToIso } from "./time";
import { ErrorText, Field, inputClass, primaryButton, secondaryButton } from "./ui";
import { W } from "./words";

const today = () => new Date().toLocaleDateString("en-CA");
const localDate = (iso: string) => new Date(iso).toLocaleDateString("en-CA");

/**
 * The organiser changes a poll afterwards (plan §4.1, phase 1 rest): the
 * text, the place, the closing date, and more moments. Moments that are there
 * stay: people answered them.
 */
export function EditPoll({ call, token, poll, zone, onSaved }: { call?: PluginCall; token: string; poll: ManageView; zone: string; onSaved: () => Promise<void> }) {
  const isDays = poll.options[0]?.day != null;
  const [title, setTitle] = useState(poll.title);
  const [description, setDescription] = useState(poll.description);
  const [location, setLocation] = useState(poll.location);
  const [online, setOnline] = useState(poll.online);
  const [closesOn, setClosesOn] = useState(poll.closesAt ? localDate(poll.closesAt) : "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [added, setAdded] = useState<OptionInput[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const ids = useId();

  const label = (o: OptionInput) =>
    "day" in o ? formatDay(o.day) : formatMomentLine({ startsAt: o.start, endsAt: poll.durationMinutes ? new Date(Date.parse(o.start) + poll.durationMinutes * 60_000).toISOString() : null, day: null }, zone);
  const keyOf = (o: OptionInput) => ("day" in o ? o.day : o.start);

  const add = () => {
    if (!date) return setError("Kies eerst een dag.");
    const option: OptionInput = isDays ? { day: date } : { start: localToIso(date, time || "10:00") };
    setError(null);
    if (!added.some((o) => keyOf(o) === keyOf(option))) setAdded([...added, option].sort((a, b) => keyOf(a).localeCompare(keyOf(b))));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!call) return;
    setBusy(true);
    setError(null);
    setSaved(null);
    const closedOn = poll.closesAt ? localDate(poll.closesAt) : "";
    const input: EditInput = { title, description, location, online, addOptions: added };
    // Only when the organiser touched it: an unchanged date in the past must not block saving the rest.
    if (closesOn !== closedOn) input.closesAt = closesOn ? localToIso(closesOn, "23:59") : null;
    try {
      const r = (await call("prikker", "edit", token, input)) as ActionResult & { added?: number };
      if (!r.ok) setError(r.error ?? "Dat lukte niet.");
      else {
        setAdded([]);
        setSaved(r.added ? `Opgeslagen, met ${r.added} ${r.added === 1 ? "nieuw moment" : "nieuwe momenten"}. Wie al antwoordde, heeft daar nog geen antwoord op.` : "Opgeslagen.");
        await onSaved();
      }
    } catch {
      setError("Dat lukte niet; probeer het nog eens.");
    }
    setBusy(false);
  };

  return (
    <details className="rounded-md border border-line bg-background">
      <summary className="cursor-pointer px-4 py-3 font-bold">{W.The} bewerken</summary>
      <form onSubmit={save} className="space-y-5 border-t border-line p-4" noValidate>
        <Field id={`${ids}-title`} label="Titel" required>
          <input id={`${ids}-title`} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required />
        </Field>
        <Field id={`${ids}-desc`} label="Toelichting" optional>
          <textarea id={`${ids}-desc`} className={`${inputClass} min-h-22`} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} />
        </Field>
        <Field id={`${ids}-loc`} label="Plaats" optional>
          <input id={`${ids}-loc`} className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} />
        </Field>
        <label className="flex items-center gap-2.5 [&>input]:size-5 [&>input]:accent-[var(--color-accent-strong)]">
          <input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)} /> Ook online bij te wonen
        </label>
        <div className="max-w-56">
          <Field id={`${ids}-closes`} label="Antwoorden kan tot en met" optional hint="Leeg = geen sluitdatum.">
            <input id={`${ids}-closes`} type="date" className={inputClass} min={today()} value={closesOn} onChange={(e) => setClosesOn(e.target.value)} />
          </Field>
        </div>

        <fieldset className="space-y-3 border-0 p-0">
          <legend className="p-0 font-bold">Momenten toevoegen</legend>
          {poll.chosenOptionId !== null ? (
            <p className="text-sm text-muted">Er is al een moment gekozen. Maak die keuze eerst ongedaan om momenten toe te voegen.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-end gap-3">
                <Field id={`${ids}-date`} label="Dag">
                  <input id={`${ids}-date`} type="date" className={inputClass} min={today()} value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
                {!isDays && (
                  <Field id={`${ids}-time`} label="Begintijd">
                    <input id={`${ids}-time`} type="time" className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} />
                  </Field>
                )}
                <button type="button" className={secondaryButton} onClick={add}>
                  Toevoegen
                </button>
              </div>
              {added.length > 0 && (
                <ul className="space-y-1.5">
                  {added.map((o) => (
                    <li key={keyOf(o)} className="flex items-center gap-3">
                      <span className="tabular-nums">{label(o)}</span>
                      <button type="button" className="text-accent underline" onClick={() => setAdded(added.filter((x) => x !== o))}>
                        weghalen<span className="sr-only">: {label(o)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-sm text-muted">Bestaande momenten blijven staan: daar is al op geantwoord. Stuur de deelnemers zelf een bericht als er momenten bij komen.</p>
            </>
          )}
        </fieldset>

        <ErrorText error={error} />
        {saved && (
          <p role="status" className="font-semibold">
            {saved}
          </p>
        )}
        <button type="submit" className={primaryButton} disabled={busy}>
          {busy ? "Bezig…" : "Wijzigingen opslaan"}
        </button>
      </form>
    </details>
  );
}
