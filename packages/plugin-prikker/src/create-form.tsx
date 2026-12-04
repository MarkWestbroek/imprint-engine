"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { CreateResult, Visitor } from "./actions";
import { managePath, participatePath, privacyPath } from "./href";
import { RETENTION_DAYS } from "./retention";
import type { CreateInput, OptionInput } from "./service";
import type { AnswerKind } from "./store";
import { browserZone, formatDay, formatMomentLine, localToIso, zoneLabel } from "./time";
import { CopyLink, ErrorText, Field, inputClass, primaryButton, secondaryButton } from "./ui";
import { W } from "./words";

type DateRow = { date: string; times: string[] };

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240];
const today = () => new Date().toLocaleDateString("en-CA");
const durationLabel = (d: number) => (d < 60 ? `${d} minuten` : `${String(d / 60).replace(".", ",")} uur`);

/** A numbered step of the form: a fieldset whose legend carries the number in a ring (design AGENDAAS-DESIGN). */
export function Step({ nr, title, children }: { nr: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-0 p-0">
      <legend className="mb-5 flex items-center gap-3 p-0 text-[1.35rem] font-bold">
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full border-2 border-accent text-base font-extrabold text-accent">
          {nr}
        </span>
        {title}
      </legend>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}

export const check = "flex items-center gap-2.5 [&>input]:size-5 [&>input]:accent-[var(--color-accent-strong)]";
const segment =
  "relative cursor-pointer px-4 py-2.5 font-semibold has-[input:checked]:bg-accent-strong has-[input:checked]:text-background has-[input:focus-visible]:outline-3 has-[input:focus-visible]:-outline-offset-3 has-[input:focus-visible]:outline-accent";

/**
 * Making a poll (plan §4.1, organiser): what, the moments (whole days, or
 * days with times — a new day takes over the times of the previous one),
 * the settings, and who you are; beside it a preview that follows the form.
 * Without a verified account the management link goes out by mail and the
 * poll waits for it to be opened. The submit button is never disabled (NL
 * Design System): what is missing is said after submitting.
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
  const dateInput = useRef<HTMLInputElement>(null);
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
    if (!newDate) return dateInput.current?.focus();
    if (rows.some((r) => r.date === newDate)) return setNewDate("");
    const previous = rows.at(-1)?.times ?? ["10:00"];
    setRows([...rows, { date: newDate, times: [...previous] }].sort((a, b) => a.date.localeCompare(b.date)));
    setNewDate("");
  };
  const setTime = (date: string, i: number, value: string) => setRows(rows.map((r) => (r.date === date ? { ...r, times: r.times.map((t, j) => (j === i ? value : t)) } : r)));
  const addTime = (date: string) => setRows(rows.map((r) => (r.date === date ? { ...r, times: [...r.times, r.times.at(-1) ?? "10:00"] } : r)));
  const dropTime = (date: string, i: number) => setRows(rows.map((r) => (r.date === date ? { ...r, times: r.times.filter((_, j) => j !== i) } : r)));
  const dropDate = (date: string) => setRows(rows.filter((r) => r.date !== date));

  const options: OptionInput[] = mode === "days" ? rows.map((r) => ({ day: r.date })) : rows.flatMap((r) => r.times.filter(Boolean).map((t) => ({ start: localToIso(r.date, t) })));
  const optionCount = options.length;

  /** The moments as the preview shows them, in the organiser's own zone. */
  const preview = options.map((o) =>
    "day" in o
      ? formatDay(o.day)
      : formatMomentLine({ startsAt: o.start, endsAt: new Date(new Date(o.start).getTime() + duration * 60_000).toISOString(), day: null }, zone)
  );
  const lastEnd = Math.max(
    0,
    ...options.map((o) => ("day" in o ? new Date(`${o.day}T23:59:00`).getTime() : new Date(o.start).getTime() + duration * 60_000)),
    closesOn ? new Date(`${closesOn}T23:59:00`).getTime() : 0
  );
  const wipedOn = lastEnd ? new Date(lastEnd + RETENTION_DAYS * 86_400_000).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" }) : null;

  const missing = (): string | null => {
    if (title.trim().length < 2) return "Geef een titel van minstens twee tekens.";
    if (optionCount === 0) return "Voeg minstens één moment toe: kies een dag en klik op Toevoegen.";
    if (!name.trim()) return "Vul je naam in.";
    if (!visitor?.verified && !email.trim()) return "Vul je e-mailadres in; daar komt de beheerlink naartoe.";
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = missing();
    if (problem) return setError(problem);
    if (!call) return;
    setError(null);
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
        <div className="max-w-2xl space-y-3 rounded-[10px] bg-surface p-6" role="status">
          <h2 className="text-xl font-bold">Kijk in je mail</h2>
          <p>
            We hebben een mail gestuurd naar <strong>{email}</strong> met je beheerlink. Open die om {W.the} te bevestigen; daarna vind je daar de link om rond te sturen.
          </p>
          <p className="text-muted">Geen mail gekregen? Kijk in je map met ongewenste mail. {W.unconfirmed} verdwijnt na twee dagen vanzelf.</p>
          {result.devManageUrl && (
            <p className="text-sm">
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
      <div className="max-w-2xl space-y-4 rounded-[10px] bg-surface p-6" role="status">
        <h2 className="text-xl font-bold">{W.Your} staat klaar</h2>
        <CopyLink label="Stuur deze link rond" url={origin + participatePath(prefix, result.publicToken!)} />
        <CopyLink label="Jouw beheerlink — bewaar hem goed, alleen jij hebt hem" url={origin + managePath(prefix, result.adminToken!)} />
        <p className="text-sm text-muted">{result.mailed ? "Beide links staan ook in je mail." : "Er is geen mail verstuurd; kopieer de links nu."}</p>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <form onSubmit={submit} className="min-w-0 space-y-11" noValidate>
        <Step nr={1} title="Waarover">
          <Field id={`${ids}-title`} label="Titel" required>
            <input id={`${ids}-title`} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required />
          </Field>
          <Field id={`${ids}-desc`} label="Toelichting" optional hint="Gewone tekst.">
            <textarea id={`${ids}-desc`} className={`${inputClass} min-h-22`} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} />
          </Field>
          <Field id={`${ids}-loc`} label="Plaats" optional hint="Adres, zaal of 'online'.">
            <input id={`${ids}-loc`} className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} />
          </Field>
          <label className={check}>
            <input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)} /> Ook online bij te wonen
          </label>
        </Step>

        <Step nr={2} title="Momenten">
          <div role="radiogroup" aria-label="Soort momenten" className="inline-flex overflow-hidden rounded-md border-[1.5px] border-muted">
            <label className={segment}>
              <input className="sr-only" type="radio" name={`${ids}-mode`} checked={mode === "times"} onChange={() => setMode("times")} /> Dagen met tijden
            </label>
            <label className={`${segment} border-l-[1.5px] border-muted`}>
              <input className="sr-only" type="radio" name={`${ids}-mode`} checked={mode === "days"} onChange={() => setMode("days")} /> Hele dagen
            </label>
          </div>
          {mode === "times" && (
            <div className="max-w-56">
              <Field id={`${ids}-dur`} label="Duur">
                <select id={`${ids}-dur`} className={inputClass} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>
                      {durationLabel(d)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-56">
              <Field id={`${ids}-date`} label="Dag toevoegen">
                <input
                  ref={dateInput}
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
            </div>
            <button type="button" className={secondaryButton} onClick={addDate}>
              <span aria-hidden="true">+</span> Toevoegen
            </button>
          </div>
          {rows.length > 0 && (
            <ul aria-label="Voorgestelde dagen" className="divide-y divide-line rounded-[10px] border border-line bg-background">
              {rows.map((r) => (
                <li key={r.date} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:grid-cols-[9.5rem_1fr_auto]">
                  <span className="font-bold">{formatDay(r.date)}</span>
                  <span className="col-span-2 row-start-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:row-start-auto">
                    {mode === "times" ? (
                      <>
                        {r.times.map((t, i) => (
                          <span key={i} className="inline-flex items-center rounded-full border-[1.5px] border-muted bg-background py-0.5 pr-1 pl-3 font-semibold tabular-nums">
                            <input
                              type="time"
                              aria-label={`Tijd ${i + 1} op ${formatDay(r.date)}`}
                              className="w-[5.6rem] border-0 bg-transparent p-0 font-semibold text-foreground"
                              value={t}
                              onChange={(e) => setTime(r.date, i, e.target.value)}
                            />
                            <button
                              type="button"
                              className="grid size-[1.9rem] place-items-center rounded-full text-muted hover:bg-surface hover:text-foreground"
                              aria-label={`${t} weghalen op ${formatDay(r.date)}`}
                              onClick={() => dropTime(r.date, i)}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                        <button type="button" className="rounded-full border-[1.5px] border-dashed border-accent px-3 py-1 font-semibold text-accent" onClick={() => addTime(r.date)}>
                          + tijd
                        </button>
                      </>
                    ) : (
                      <span className="text-muted">hele dag</span>
                    )}
                  </span>
                  <button type="button" className="col-start-2 row-start-1 px-2 font-bold text-accent underline sm:col-start-auto sm:row-start-auto" onClick={() => dropDate(r.date)}>
                    Dag weghalen<span className="sr-only">: {formatDay(r.date)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[.92rem] text-muted">
            {mode === "times" ? <>Een nieuwe dag neemt de tijden van de vorige over. Tijden in {zoneLabel(zone)}; deelnemers zien ze in hun eigen tijdzone.</> : <>Hele dagen zijn overal dezelfde datum.</>}
          </p>
          <details className="rounded-[10px] border border-line px-4 py-3.5">
            <summary className="cursor-pointer font-bold">Instellingen</summary>
            <div className="mt-4 space-y-4">
              <label className={check}>
                <input type="checkbox" checked={answerKind === "yes-maybe-no"} onChange={(e) => setAnswerKind(e.target.checked ? "yes-maybe-no" : "yes-no")} /> Deelnemers mogen &quot;misschien&quot; kiezen
              </label>
              <label className={check}>
                <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} /> Deelnemers zien elkaars naam en antwoorden
              </label>
              <label className={check}>
                <input type="checkbox" checked={requireEmail} onChange={(e) => setRequireEmail(e.target.checked)} /> Deelnemers moeten een e-mailadres opgeven
              </label>
              <div className="max-w-56">
                <Field id={`${ids}-closes`} label="Antwoorden kan tot en met" optional>
                  <input id={`${ids}-closes`} type="date" className={inputClass} min={today()} value={closesOn} onChange={(e) => setClosesOn(e.target.value)} />
                </Field>
              </div>
              <div className="max-w-56">
                <Field id={`${ids}-max`} label="Maximaal aantal 'ja' per moment" optional hint="Voor inschrijven op een tijdslot.">
                  <input id={`${ids}-max`} type="number" min={1} className={inputClass} value={max} onChange={(e) => setMax(e.target.value)} />
                </Field>
              </div>
            </div>
          </details>
        </Step>

        <Step nr={3} title="Jij">
          <Field id={`${ids}-name`} label="Je naam" required>
            <input id={`${ids}-name`} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoComplete="name" />
          </Field>
          {visitor?.verified ? (
            <p className="text-muted">De beheerlink gaat naar je accountadres {visitor.email}.</p>
          ) : (
            <Field id={`${ids}-email`} label="Je e-mailadres" required hint={`Hier komt je beheerlink naartoe. Je bevestigt ${W.the} door die te openen.`}>
              <input id={`${ids}-email`} type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} required autoComplete="email" />
            </Field>
          )}
          <div className="hidden" aria-hidden="true">
            <label>
              Website <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>
        </Step>

        <div className="space-y-4">
          <ErrorText error={error} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={`${primaryButton} px-6 py-3.5 text-lg`} disabled={busy}>
              {busy ? "Bezig…" : W.makeButton}
            </button>
            <a href={privacyPath(prefix)} className="text-accent underline">
              Wat gebeurt er met de gegevens?
            </a>
          </div>
        </div>
      </form>

      <aside aria-labelledby={`${ids}-pv`} className="rounded-[10px] bg-surface p-5 lg:sticky lg:top-6">
        <h2 id={`${ids}-pv`} className="text-[1.05rem] font-bold">
          Voorbeeld
        </h2>
        <p className="mt-3 font-bold">{title.trim() || <span className="font-normal text-muted">Nog zonder titel</span>}</p>
        <p className="text-sm text-muted">{[mode === "times" ? durationLabel(duration) : "hele dagen", [location.trim(), online ? "online" : ""].filter(Boolean).join(" en ")].filter(Boolean).join(" · ")}</p>
        {preview.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-sm tabular-nums">
            {preview.map((p, i) => (
              <li key={i} className="flex items-center gap-2 before:size-2 before:flex-none before:rounded-full before:bg-accent before:content-['']">
                {p}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3.5 text-sm font-bold">
          {optionCount} {optionCount === 1 ? "moment" : "momenten"}
        </p>
        {wipedOn && <p className="mt-4 rounded-md bg-background px-3 py-2.5 text-sm">Wordt vanzelf gewist op {wipedOn}.</p>}
      </aside>
    </div>
  );
}
