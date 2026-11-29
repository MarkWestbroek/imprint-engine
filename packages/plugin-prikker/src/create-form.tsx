"use client";

import { useEffect, useId, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { CreateResult, Visitor } from "./actions";
import { managePath, participatePath, privacyPath } from "./href";
import type { CreateInput, OptionInput } from "./service";
import type { AnswerKind } from "./store";
import { browserZone, formatDay, localToIso, zoneLabel } from "./time";
import { CopyLink, ErrorText, Field, inputClass, primaryButton, secondaryButton } from "./ui";

type DateRow = { date: string; times: string[] };

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240];
const today = () => new Date().toLocaleDateString("en-CA");

/**
 * Making a poll (plan §4.1, organiser): what, the moments (whole days, or
 * days with times — a new day takes over the times of the previous one),
 * the settings, and who you are. Without a verified account the management
 * link goes out by mail and the poll waits for it to be opened.
 */
export function CreateForm({ call, prefix }: { call?: PluginCall; prefix: string }) {
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [online, setOnline] = useState(false);
  const [mode, setMode] = useState<"times" | "days">("times");
  const [duration, setDuration] = useState(60);
  const [rows, setRows] = useState<DateRow[]>([]);
  const [newDate, setNewDate] = useState("");
  const [answerKind, setAnswerKind] = useState<AnswerKind>("yes-maybe-no");
  const [showAnswers, setShowAnswers] = useState(true);
  const [requireEmail, setRequireEmail] = useState(false);
  const [closesOn, setClosesOn] = useState("");
  const [max, setMax] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateResult | null>(null);
  const [zone, setZone] = useState("UTC");
  const ids = useId();

  useEffect(() => {
    setZone(browserZone());
    if (!call) return;
    call("prikker", "visitor")
      .then((v) => {
        const who = v as Visitor;
        setVisitor(who);
        if (who.name) setName((n) => n || who.name!);
        if (who.email) setEmail((e) => e || who.email!);
      })
      .catch(() => setVisitor(null));
  }, [call]);

  const addDate = () => {
    if (!newDate || rows.some((r) => r.date === newDate)) return;
    const previous = rows.at(-1)?.times ?? ["10:00"];
    setRows([...rows, { date: newDate, times: [...previous] }].sort((a, b) => a.date.localeCompare(b.date)));
    setNewDate("");
  };
  const setTime = (date: string, i: number, value: string) => setRows(rows.map((r) => (r.date === date ? { ...r, times: r.times.map((t, j) => (j === i ? value : t)) } : r)));
  const addTime = (date: string) => setRows(rows.map((r) => (r.date === date ? { ...r, times: [...r.times, r.times.at(-1) ?? "10:00"] } : r)));
  const dropTime = (date: string, i: number) => setRows(rows.map((r) => (r.date === date ? { ...r, times: r.times.filter((_, j) => j !== i) } : r)));
  const dropDate = (date: string) => setRows(rows.filter((r) => r.date !== date));

  const optionCount = mode === "days" ? rows.length : rows.reduce((n, r) => n + r.times.filter(Boolean).length, 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!call) return;
    setError(null);
    const options: OptionInput[] = mode === "days" ? rows.map((r) => ({ day: r.date })) : rows.flatMap((r) => r.times.filter(Boolean).map((t) => ({ start: localToIso(r.date, t) })));
    const input: CreateInput = {
      title,
      description,
      location,
      online,
      durationMinutes: mode === "days" ? null : duration,
      timeZone: zone,
      answerKind,
      showAnswers,
      requireEmail,
      closesAt: closesOn ? localToIso(closesOn, "23:59") : null,
      maxParticipants: max ? Number(max) : null,
      organizerName: name,
      organizerEmail: email,
      options,
    };
    setBusy(true);
    try {
      const r = (await call("prikker", "create", input, website)) as CreateResult;
      if (!r.ok) setError(r.error ?? "Dat lukte niet.");
      else setResult(r);
    } catch {
      setError("Dat lukte niet; probeer het nog eens.");
    }
    setBusy(false);
  };

  if (result?.ok) {
    if (result.pending) {
      return (
        <div className="rounded-md border border-line bg-surface p-5" role="status">
          <h2 className="text-xl font-semibold">Kijk in je mail</h2>
          <p className="mt-2">
            We hebben een mail gestuurd naar <strong>{email}</strong> met je beheerlink. Open die om de prikking te bevestigen; daarna vind je daar de link om rond te sturen.
          </p>
          <p className="mt-2 text-sm text-muted">Geen mail gekregen? Kijk in je map met ongewenste mail. Een onbevestigde prikking verdwijnt na twee dagen vanzelf.</p>
          {result.devManageUrl && (
            <p className="mt-4 text-sm">
              Ontwikkelmodus, geen mail ingesteld:{" "}
              <a className="text-accent underline" href={result.devManageUrl}>
                beheerlink
              </a>
            </p>
          )}
        </div>
      );
    }
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    return (
      <div className="space-y-4 rounded-md border border-line bg-surface p-5" role="status">
        <h2 className="text-xl font-semibold">Je prikking staat klaar</h2>
        <CopyLink label="Stuur deze link rond" url={origin + participatePath(prefix, result.publicToken!)} />
        <CopyLink label="Jouw beheerlink — bewaar hem goed, alleen jij hebt hem" url={origin + managePath(prefix, result.adminToken!)} />
        <p className="text-sm text-muted">{result.mailed ? "Beide links staan ook in je mail." : "Er is geen mail verstuurd; kopieer de links nu."}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold">Waarover</legend>
        <Field id={`${ids}-title`} label="Titel" required>
          <input id={`${ids}-title`} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required />
        </Field>
        <Field id={`${ids}-desc`} label="Toelichting" hint="Optioneel. Gewone tekst.">
          <textarea id={`${ids}-desc`} className={inputClass} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} />
        </Field>
        <Field id={`${ids}-loc`} label="Plaats" hint="Optioneel: adres, zaal of 'online'.">
          <input id={`${ids}-loc`} className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} />
        </Field>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)} /> Ook online bij te wonen
        </label>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold">Momenten</legend>
        <div role="radiogroup" aria-label="Soort momenten" className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            <input type="radio" name={`${ids}-mode`} checked={mode === "times"} onChange={() => setMode("times")} /> Dagen met tijden
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name={`${ids}-mode`} checked={mode === "days"} onChange={() => setMode("days")} /> Hele dagen
          </label>
        </div>
        {mode === "times" && (
          <Field id={`${ids}-dur`} label="Duur">
            <select id={`${ids}-dur`} className={inputClass} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              {DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d < 60 ? `${d} minuten` : `${d / 60} uur`.replace(".5", ",5")}
                </option>
              ))}
            </select>
          </Field>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <Field id={`${ids}-date`} label="Dag toevoegen" hint={mode === "times" ? "Een nieuwe dag neemt de tijden van de vorige over." : undefined}>
            <input
              id={`${ids}-date`}
              type="date"
              className={inputClass}
              min={today()}
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addDate();
                }
              }}
            />
          </Field>
          <button type="button" className={secondaryButton} onClick={addDate} disabled={!newDate}>
            Toevoegen
          </button>
        </div>
        {rows.length > 0 && (
          <ul className="divide-y divide-line rounded-md border border-line">
            {rows.map((r) => (
              <li key={r.date} className="flex flex-wrap items-center gap-3 p-3">
                <span className="min-w-36 font-semibold">{formatDay(r.date)}</span>
                {mode === "times" &&
                  r.times.map((t, i) => (
                    <span key={i} className="flex items-center gap-1">
                      <input type="time" aria-label={`Tijd ${i + 1} op ${formatDay(r.date)}`} className={`${inputClass} w-28`} value={t} onChange={(e) => setTime(r.date, i, e.target.value)} />
                      <button type="button" className="px-1 text-muted hover:text-foreground" aria-label={`Tijd ${t} weghalen`} onClick={() => dropTime(r.date, i)}>
                        ×
                      </button>
                    </span>
                  ))}
                {mode === "times" && (
                  <button type="button" className="text-sm text-accent underline" onClick={() => addTime(r.date)}>
                    + tijd
                  </button>
                )}
                <button type="button" className="ml-auto text-sm text-muted underline" onClick={() => dropDate(r.date)}>
                  Dag weghalen
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted">
          {optionCount} {optionCount === 1 ? "moment" : "momenten"}
          {mode === "times" && <> · tijden in {zoneLabel(zone)}; deelnemers zien ze in hun eigen tijdzone</>}
        </p>
      </fieldset>

      <details className="rounded-md border border-line p-4">
        <summary className="cursor-pointer font-semibold">Instellingen</summary>
        <div className="mt-4 space-y-4">
          <div role="radiogroup" aria-label="Antwoorden" className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              <input type="radio" name={`${ids}-kind`} checked={answerKind === "yes-maybe-no"} onChange={() => setAnswerKind("yes-maybe-no")} /> Ja / misschien / nee
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name={`${ids}-kind`} checked={answerKind === "yes-no"} onChange={() => setAnswerKind("yes-no")} /> Alleen ja / nee
            </label>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} /> Deelnemers zien elkaars naam en antwoorden
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={requireEmail} onChange={(e) => setRequireEmail(e.target.checked)} /> Deelnemers moeten een e-mailadres opgeven
          </label>
          <Field id={`${ids}-closes`} label="Antwoorden kan tot en met" hint="Optioneel.">
            <input id={`${ids}-closes`} type="date" className={inputClass} min={today()} value={closesOn} onChange={(e) => setClosesOn(e.target.value)} />
          </Field>
          <Field id={`${ids}-max`} label="Maximaal aantal 'ja' per moment" hint="Optioneel, voor inschrijven op een tijdslot.">
            <input id={`${ids}-max`} type="number" min={1} className={`${inputClass} w-28`} value={max} onChange={(e) => setMax(e.target.value)} />
          </Field>
        </div>
      </details>

      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold">Jij</legend>
        <Field id={`${ids}-name`} label="Je naam" required>
          <input id={`${ids}-name`} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoComplete="name" />
        </Field>
        {visitor?.verified ? (
          <p className="text-sm text-muted">De beheerlink gaat naar je accountadres {visitor.email}.</p>
        ) : (
          <Field id={`${ids}-email`} label="Je e-mailadres" required hint="Hier komt de beheerlink naartoe; je bevestigt de prikking door hem te openen.">
            <input id={`${ids}-email`} type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} required autoComplete="email" />
          </Field>
        )}
        <div className="hidden" aria-hidden="true">
          <label>
            Website <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>
      </fieldset>

      <ErrorText error={error} />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={primaryButton} disabled={busy || !call || optionCount === 0}>
          {busy ? "Bezig…" : "Prikking maken"}
        </button>
        <a href={privacyPath(prefix)} className="text-sm text-muted underline">
          Wat gebeurt er met de gegevens?
        </a>
      </div>
    </form>
  );
}
