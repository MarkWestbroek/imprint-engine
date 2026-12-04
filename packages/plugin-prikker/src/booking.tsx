"use client";

import { useCallback, useEffect, useId, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { ActionResult, CreateResult, Visitor } from "./actions";
import type { BookingCreateInput, BookingManageView, BookingPageView } from "./booking-service";
import { check, Step } from "./create-form";
import { bookingCreatePath, bookingManagePath, bookingPath, privacyPath, readHash } from "./href";
import { BOOKING_DAYS } from "./retention";
import { BOOKING_DURATIONS, freeSlots, parseRules } from "./slots";
import { browserZone, formatDateTime, formatMomentLine, zoneLabel } from "./time";
import { CopyLink, ErrorText, Field, ICON, inputClass, Notice, primaryButton, secondaryButton } from "./ui";

/**
 * Appointment pages (plan §8.4, phase 4 step 3): make one, plan an
 * appointment in a free place, manage. Like the poll's islands: the secret
 * is read from the link's `#` in the browser and handed to an action.
 */

const WEEKDAYS: [number, string][] = [[1, "ma"], [2, "di"], [3, "wo"], [4, "do"], [5, "vr"], [6, "za"], [7, "zo"]];
const durationLabel = (d: number) => (d < 60 ? `${d} minuten` : `${String(d / 60).replace(".", ",")} uur`);
const dayKey = (iso: string, zone: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date(iso));
const dayLabel = (iso: string, zone: string) => new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: zone }).format(new Date(iso));
const timeLabel = (iso: string, zone: string) => new Intl.DateTimeFormat("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: zone }).format(new Date(iso));

function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="hidden" aria-hidden="true">
      <label>
        Website <input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

function PageHeader({ page }: { page: Pick<BookingPageView, "title" | "description" | "location" | "ownerName" | "durationMinutes"> }) {
  return (
    <header className="space-y-3">
      <p className="text-sm font-bold uppercase tracking-wide text-muted">Afspraak met {page.ownerName}</p>
      <h1 className="text-3xl font-bold leading-tight tracking-tight">{page.title}</h1>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-muted">
        <li className="flex items-center gap-1.5">
          {ICON.clock}
          {durationLabel(page.durationMinutes)}
        </li>
        {page.location && (
          <li className="flex items-center gap-1.5">
            {ICON.pin}
            {page.location}
          </li>
        )}
      </ul>
      {page.description && <p className="whitespace-pre-line">{page.description}</p>}
    </header>
  );
}

/** The visitor's page: only the free places, pick one, say who you are. */
export function Booking({ call, prefix }: { call?: PluginCall; prefix: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [page, setPage] = useState<BookingPageView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zone, setZone] = useState("UTC");
  const [shownDays, setShownDays] = useState(5);
  const [slot, setSlot] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ startsAt: string; endsAt: string } | null>(null);
  const ids = useId();

  const load = useCallback(
    async (t: string) => {
      if (!call) return;
      const r = (await call("prikker", "bookingView", t)) as ActionResult & { page?: BookingPageView };
      if (!r.ok || !r.page) return setLoadError(r.error ?? "Deze link klopt niet.");
      setPage(r.page);
    },
    [call]
  );

  useEffect(() => {
    setZone(browserZone());
    const { token: t } = readHash(window.location.hash);
    if (!t) return setLoadError("In deze link ontbreekt de code. Gebruik de volledige link die je kreeg.");
    setToken(t);
    load(t).catch(() => setLoadError("De afspraakpagina kon niet worden geladen."));
  }, [load]);

  if (loadError) return <ErrorText error={loadError} />;
  if (!page || !token) return <p className="text-muted">Afspraakpagina laden…</p>;

  if (sent) {
    return (
      <div className="space-y-4" role="status">
        <PageHeader page={page} />
        <div className="space-y-2 rounded-[10px] bg-surface p-6">
          <h2 className="text-xl font-bold">Je verzoek is verstuurd</h2>
          <p>
            <strong>{formatMomentLine({ ...sent, day: null }, zone)}</strong>
          </p>
          <p>
            {page.ownerName} heeft je verzoek als uitnodiging in de mail. De afspraak staat pas als {page.ownerName} hem accepteert; dat bericht komt naar <strong>{email}</strong>.
          </p>
        </div>
      </div>
    );
  }

  const days = new Map<string, string[]>();
  for (const s of page.slots) days.set(dayKey(s, zone), [...(days.get(dayKey(s, zone)) ?? []), s]);
  const dayList = [...days.entries()];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slot) return setError("Kies eerst een moment.");
    if (!name.trim()) return setError("Vul je naam in.");
    if (!email.trim()) return setError("Vul je e-mailadres in; daar komt het antwoord naartoe.");
    if (!call) return;
    setBusy(true);
    setError(null);
    try {
      const r = (await call("prikker", "bookingBook", token, { start: slot, name, email, subject, note }, website)) as ActionResult & { startsAt?: string; endsAt?: string };
      if (r.ok) setSent({ startsAt: r.startsAt ?? slot, endsAt: r.endsAt ?? slot });
      else {
        setError(r.error ?? "Dat lukte niet.");
        setSlot("");
        await load(token).catch(() => undefined);
      }
    } catch {
      setError("Dat lukte niet; probeer het nog eens.");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-9" noValidate>
      <PageHeader page={page} />
      <fieldset className="space-y-5 border-0 p-0">
        <legend className="p-0 text-xl font-bold">Kies een moment</legend>
        {zone !== page.timeZone && <p className="text-sm text-muted">Tijden in jouw tijdzone: {zoneLabel(zone)}.</p>}
        {dayList.length === 0 && <p>Er zijn op dit moment geen vrije plekken. Kijk later nog eens.</p>}
        {dayList.slice(0, shownDays).map(([key, slots]) => (
          <div key={key} role="group" aria-label={dayLabel(slots[0]!, zone)}>
            <h3 className="mb-2 font-bold first-letter:uppercase">{dayLabel(slots[0]!, zone)}</h3>
            <div className="flex flex-wrap gap-2">
              {slots.map((s) => (
                <label
                  key={s}
                  className="relative inline-flex min-h-11 min-w-[4.5rem] cursor-pointer items-center justify-center rounded-md border-2 border-muted px-3 font-semibold tabular-nums hover:border-foreground has-[input:checked]:border-accent-strong has-[input:checked]:bg-accent-strong has-[input:checked]:text-background has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent"
                >
                  <input type="radio" name={`${ids}-slot`} className="sr-only" value={s} checked={slot === s} onChange={() => setSlot(s)} />
                  {timeLabel(s, zone)}
                </label>
              ))}
            </div>
          </div>
        ))}
        {dayList.length > shownDays && (
          <button type="button" className={secondaryButton} onClick={() => setShownDays(shownDays + 5)}>
            Latere dagen tonen
          </button>
        )}
      </fieldset>

      {dayList.length > 0 && (
        <fieldset className="max-w-xl space-y-5 border-0 p-0">
          <legend className="mb-1 p-0 text-xl font-bold">Jouw gegevens</legend>
          {slot && (
            <p role="status">
              Gekozen: <strong>{formatMomentLine({ startsAt: slot, endsAt: new Date(Date.parse(slot) + page.durationMinutes * 60_000).toISOString(), day: null }, zone)}</strong>
            </p>
          )}
          <Field id={`${ids}-name`} label="Je naam" required>
            <input id={`${ids}-name`} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoComplete="name" />
          </Field>
          <Field id={`${ids}-email`} label="Je e-mailadres" required hint={`${page.ownerName} ziet dit adres; het antwoord op je verzoek komt hier naartoe.`}>
            <input id={`${ids}-email`} type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} required autoComplete="email" />
          </Field>
          <Field id={`${ids}-subject`} label="Onderwerp" optional>
            <input id={`${ids}-subject`} className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} />
          </Field>
          <Field id={`${ids}-note`} label="Toelichting" optional>
            <textarea id={`${ids}-note`} className={`${inputClass} min-h-22`} rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          </Field>
          <Honeypot value={website} onChange={setWebsite} />
          <ErrorText error={error} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={`${primaryButton} px-6 py-3.5 text-lg`} disabled={busy}>
              {busy ? "Bezig…" : "Afspraak aanvragen"}
            </button>
            <a href={privacyPath(prefix)} className="text-accent underline">
              Wat gebeurt er met de gegevens?
            </a>
          </div>
          <p className="text-sm text-muted">Je vraagt de afspraak aan; {page.ownerName} accepteert hem in de eigen agenda. Je ziet hier alleen wanneer er plek is, niets uit de agenda zelf.</p>
        </fieldset>
      )}
    </form>
  );
}

/** Making an appointment page: what it is for, the calendar's address, when appointments may fall, who you are. */
export function BookingCreate({ call, prefix }: { call?: PluginCall; prefix: string }) {
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [calendarUrl, setCalendarUrl] = useState("");
  const [duration, setDuration] = useState(30);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [from, setFrom] = useState("09:00");
  const [until, setUntil] = useState("17:00");
  const [buffer, setBuffer] = useState(15);
  const [notice, setNotice] = useState(24);
  const [horizon, setHorizon] = useState(28);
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

  const rules = { durationMinutes: duration, days, from, until, bufferMinutes: buffer, noticeHours: notice, horizonDays: horizon, timeZone: zone };
  const parsed = parseRules(rules);
  /** How many places a week this gives when the calendar is empty: a feel for the settings, not a promise. */
  const perWeek = "rules" in parsed ? freeSlots({ ...parsed.rules, noticeHours: 0, horizonDays: 7 }, [], Date.now()).length : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem =
      title.trim().length < 2
        ? "Geef een titel van minstens twee tekens."
        : !calendarUrl.trim()
          ? "Plak het adres van je agenda."
          : "error" in parsed
            ? parsed.error
            : !name.trim()
              ? "Vul je naam in."
              : !visitor?.verified && !email.trim()
                ? "Vul je e-mailadres in; daar komen de beheerlink en de verzoeken naartoe."
                : null;
    if (problem) return setError(problem);
    if (!call) return;
    setError(null);
    const input: BookingCreateInput = { title, description, location, ownerName: name, ownerEmail: email, calendarUrl, rules };
    setBusy(true);
    try {
      const r = (await call("prikker", "bookingCreate", input, website)) as CreateResult;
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
            We hebben een mail gestuurd naar <strong>{email}</strong> met je beheerlink. Open die om de afspraakpagina te bevestigen; daarna vind je daar de link om te delen.
          </p>
          <p className="text-muted">Geen mail gekregen? Kijk in je map met ongewenste mail. Een onbevestigde afspraakpagina verdwijnt na twee dagen vanzelf.</p>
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
        <h2 className="text-xl font-bold">Je afspraakpagina staat klaar</h2>
        <CopyLink label="Deel deze link" url={origin + bookingPath(prefix, result.publicToken!)} />
        <CopyLink label="Jouw beheerlink — bewaar hem goed, alleen jij hebt hem" url={origin + bookingManagePath(prefix, result.adminToken!)} />
        <p className="text-sm text-muted">{result.mailed ? "Beide links staan ook in je mail." : "Er is geen mail verstuurd; kopieer de links nu."}</p>
      </div>
    );
  }

  const select = `${inputClass} max-w-64`;
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-11" noValidate>
      <Step nr={1} title="Waarvoor">
        <Field id={`${ids}-title`} label="Titel" required hint="Bijvoorbeeld: Kennismaken, Spreekuur, Bellen over je aanvraag.">
          <input id={`${ids}-title`} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required />
        </Field>
        <Field id={`${ids}-desc`} label="Toelichting" optional hint="Gewone tekst; staat boven de vrije plekken.">
          <textarea id={`${ids}-desc`} className={`${inputClass} min-h-22`} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
        </Field>
        <Field id={`${ids}-loc`} label="Plaats" optional hint="Adres, 'online' of 'ik bel je'. Komt in de uitnodiging.">
          <input id={`${ids}-loc`} className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} />
        </Field>
      </Step>

      <Step nr={2} title="Je agenda">
        <Field id={`${ids}-cal`} label="Adres van je agenda" required hint="Begint met https:// of webcal://. Alleen wanneer je bezet bent is genoeg; onderwerpen lezen we niet.">
          <input id={`${ids}-cal`} type="url" inputMode="url" className={`${inputClass} font-mono text-sm`} value={calendarUrl} onChange={(e) => setCalendarUrl(e.target.value)} maxLength={2000} required autoComplete="off" spellCheck={false} />
        </Field>
        <details className="rounded-md bg-surface px-4 py-3">
          <summary className="cursor-pointer font-semibold">Waar vind ik dat adres?</summary>
          <div className="mt-3 space-y-3 text-[.95rem]">
            <p>
              <b>Outlook</b> (op het web): Instellingen › Agenda › Gedeelde agenda&apos;s › <i>Een agenda publiceren</i>. Kies je agenda en <i>Kan zien wanneer ik bezet ben</i>, klik op Publiceren en kopieer de <b>ICS</b>-koppeling.
            </p>
            <p>
              <b>Google Agenda</b>: Instellingen › je agenda › <i>Agenda integreren</i> › <i>Geheim adres in iCal-indeling</i>. Let op: daar staan je onderwerpen in. Wij lezen alleen de tijden, maar houd het adres voor jezelf.
            </p>
            <p>Wie het adres heeft, kan je agenda lezen. Wij bewaren het versleuteld en tonen het aan niemand, ook niet aan jou op de beheerpagina.</p>
          </div>
        </details>
      </Step>

      <Step nr={3} title="Wanneer">
        <Field id={`${ids}-dur`} label="Duur van een afspraak">
          <select id={`${ids}-dur`} className={select} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {BOOKING_DURATIONS.map((d) => (
              <option key={d} value={d}>
                {durationLabel(d)}
              </option>
            ))}
          </select>
        </Field>
        <fieldset className="border-0 p-0">
          <legend className="mb-1.5 p-0 font-bold">Op deze dagen</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {WEEKDAYS.map(([d, label]) => (
              <label key={d} className={check}>
                <input type="checkbox" checked={days.includes(d)} onChange={(e) => setDays(e.target.checked ? [...days, d] : days.filter((x) => x !== d))} /> {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-5">
          <Field id={`${ids}-from`} label="Vanaf">
            <input id={`${ids}-from`} type="time" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field id={`${ids}-until`} label="Tot">
            <input id={`${ids}-until`} type="time" className={inputClass} value={until} onChange={(e) => setUntil(e.target.value)} />
          </Field>
        </div>
        <p className="text-sm text-muted">Tijden in jouw tijdzone: {zoneLabel(zone)}.</p>
        <Field id={`${ids}-buf`} label="Ruimte voor en na een afspraak" hint="Zo plant niemand iets strak tegen een andere afspraak aan.">
          <select id={`${ids}-buf`} className={select} value={buffer} onChange={(e) => setBuffer(Number(e.target.value))}>
            {[0, 5, 10, 15, 30, 60].map((b) => (
              <option key={b} value={b}>
                {b === 0 ? "geen" : durationLabel(b)}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${ids}-notice`} label="Niet eerder dan" hint="Hoe lang van tevoren iemand moet aanvragen.">
          <select id={`${ids}-notice`} className={select} value={notice} onChange={(e) => setNotice(Number(e.target.value))}>
            {[
              [2, "over 2 uur"],
              [4, "over 4 uur"],
              [24, "over een dag"],
              [48, "over twee dagen"],
              [72, "over drie dagen"],
              [168, "over een week"],
            ].map(([h, label]) => (
              <option key={h} value={h}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${ids}-hor`} label="Niet later dan">
          <select id={`${ids}-hor`} className={select} value={horizon} onChange={(e) => setHorizon(Number(e.target.value))}>
            {[
              [14, "over twee weken"],
              [28, "over vier weken"],
              [42, "over zes weken"],
              [60, "over 60 dagen"],
            ].map(([d, label]) => (
              <option key={d} value={d}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <p className="rounded-md bg-surface px-3 py-2.5 text-sm" role="status">
          {"error" in parsed ? parsed.error : `Bij een lege agenda zijn dit ${perWeek} plekken per week. Wat in je agenda bezet is, valt af.`}
        </p>
      </Step>

      <Step nr={4} title="Jij">
        <Field id={`${ids}-name`} label="Je naam" required hint="Bezoekers zien met wie ze een afspraak maken.">
          <input id={`${ids}-name`} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoComplete="name" />
        </Field>
        {visitor?.verified ? (
          <p className="text-muted">De beheerlink en de afspraakverzoeken gaan naar je accountadres {visitor.email}.</p>
        ) : (
          <Field id={`${ids}-email`} label="Je e-mailadres" required hint="Hier komen de beheerlink en de afspraakverzoeken naartoe. Gebruik het adres van de agenda waarin je ze wilt accepteren. Bezoekers zien het niet.">
            <input id={`${ids}-email`} type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} required autoComplete="email" />
          </Field>
        )}
        <Honeypot value={website} onChange={setWebsite} />
      </Step>

      <div className="space-y-4">
        <ErrorText error={error} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={`${primaryButton} px-6 py-3.5 text-lg`} disabled={busy}>
            {busy ? "Agenda controleren…" : "Afspraakpagina maken"}
          </button>
          <a href={privacyPath(prefix)} className="text-accent underline">
            Wat gebeurt er met de gegevens?
          </a>
        </div>
        <p className="text-sm text-muted">De pagina blijft {BOOKING_DAYS} dagen staan; op de beheerpagina verleng je hem.</p>
      </div>
    </form>
  );
}

/** The owner's page: the link to share, the requests that hold a place, extend, remove. */
export function BookingManage({ call, prefix }: { call?: PluginCall; prefix: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [page, setPage] = useState<BookingManageView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [zone, setZone] = useState("UTC");
  const [justConfirmed, setJustConfirmed] = useState(false);

  const load = useCallback(
    async (t: string) => {
      if (!call) return;
      const r = (await call("prikker", "bookingManage", t)) as ActionResult & { page?: BookingManageView };
      if (!r.ok || !r.page) return setLoadError(r.error ?? "Deze beheerlink klopt niet.");
      if (r.page.confirmedNow) setJustConfirmed(true);
      setPage(r.page);
    },
    [call]
  );

  useEffect(() => {
    setZone(browserZone());
    const { token: t } = readHash(window.location.hash);
    if (!t) return setLoadError("In deze link ontbreekt de code. Gebruik de volledige beheerlink uit je mail.");
    setToken(t);
    load(t).catch(() => setLoadError("De afspraakpagina kon niet worden geladen."));
  }, [load]);

  const act = async (action: string, ...args: unknown[]) => {
    if (!call || !token) return;
    setBusy(true);
    setError(null);
    try {
      const r = (await call("prikker", action, token, ...args)) as ActionResult;
      if (!r.ok) setError(r.error ?? "Dat lukte niet.");
      else if (action === "bookingRemove") setRemoved(true);
      else await load(token);
    } catch {
      setError("Dat lukte niet; probeer het nog eens.");
    }
    setBusy(false);
  };

  if (removed) {
    return (
      <div className="space-y-3" role="status">
        <p className="text-lg font-semibold">De afspraakpagina is verwijderd, met alle verzoeken.</p>
        <a href={bookingCreatePath(prefix)} className="text-accent underline">
          Een nieuwe afspraakpagina maken
        </a>
      </div>
    );
  }
  if (loadError) return <ErrorText error={loadError} />;
  if (!page || !token) return <p className="text-muted">Afspraakpagina laden…</p>;

  const r = page.rules;
  const dayNames = WEEKDAYS.filter(([d]) => r.days.includes(d)).map(([, l]) => l).join(", ");
  return (
    <div className="space-y-8">
      {justConfirmed && (
        <p className="rounded-md border-2 border-accent p-3 font-semibold" role="status">
          Je afspraakpagina is bevestigd. Deel nu de link hieronder.
        </p>
      )}
      <PageHeader page={page} />
      <Notice icon={ICON.lock}>
        Dit is je <b>beheerpagina</b>. Bewaar de link uit je mail; wie hem heeft, kan de afspraakpagina beheren.
      </Notice>
      <CopyLink label="Link om te delen" url={window.location.origin + bookingPath(prefix, page.publicToken)} />
      {page.calendarError ? (
        <ErrorText error={`${page.calendarError} Zolang dat zo is, kan niemand een afspraak aanvragen. Maak een nieuwe afspraakpagina als het adres veranderd is.`} />
      ) : (
        <Notice icon={ICON.calendar}>
          Je agenda is gelezen: er {page.freeCount === 1 ? "is nu 1 vrije plek" : `zijn nu ${page.freeCount} vrije plekken`}. Een gepubliceerde agenda loopt soms uren achter; daarom houden we aangevraagde plekken zelf vast.
        </Notice>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Verzoeken</h2>
        {page.requests.length === 0 ? (
          <p className="text-muted">Er staan geen verzoeken open.</p>
        ) : (
          <ul className="space-y-3">
            {page.requests.map((q) => (
              <li key={q.id} className="grid items-center gap-x-4 gap-y-2 rounded-md border border-line bg-background p-4 sm:grid-cols-[1fr_auto]">
                <span>
                  <span className="font-bold">{formatMomentLine({ startsAt: q.startsAt, endsAt: q.endsAt, day: null }, zone)}</span>
                  <span className="block">
                    {q.name} · <a className="text-accent underline" href={`mailto:${q.email}`}>{q.email}</a>
                  </span>
                  {q.subject && <span className="block text-muted">{q.subject}</span>}
                </span>
                <button type="button" className={secondaryButton} disabled={busy} onClick={() => window.confirm("Deze plek weer vrijgeven? De aanvrager krijgt hier geen bericht van.") && act("bookingRelease", q.id)}>
                  Plek vrijgeven<span className="sr-only">: {q.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted">
          Elk verzoek kwam als uitnodiging naar {page.ownerEmail}. Accepteer of weiger het daar; weiger je, geef de plek dan hier weer vrij. Een verzoek verdwijnt een dag na de afspraak.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Instellingen</h2>
        <p>
          {durationLabel(r.durationMinutes)} · {dayNames} · {r.from}–{r.until} ({zoneLabel(r.timeZone)})
          <br />
          {r.bufferMinutes ? `${r.bufferMinutes} minuten ruimte rond een afspraak` : "geen ruimte rond een afspraak"} · minstens {r.noticeHours} uur vooraf · hooguit {r.horizonDays} dagen vooruit
        </p>
        <p className="text-sm text-muted">Iets anders instellen? Maak een nieuwe afspraakpagina en verwijder deze.</p>
      </section>

      <section className="space-y-3 border-t border-line pt-6">
        <h2 className="text-xl font-semibold">Beheer</h2>
        <ErrorText error={error} />
        <div className="flex flex-wrap gap-3">
          <button type="button" className={secondaryButton} disabled={busy} onClick={() => act("bookingExtend")}>
            {BOOKING_DAYS} dagen verlengen
          </button>
          <button type="button" className={secondaryButton} disabled={busy} onClick={() => window.confirm("De afspraakpagina en alle verzoeken nu definitief verwijderen?") && act("bookingRemove")}>
            Definitief verwijderen
          </button>
        </div>
        <p className="text-sm text-muted">Wordt vanzelf verwijderd op {formatDateTime(page.deleteAfter, zone)}.</p>
      </section>
    </div>
  );
}
