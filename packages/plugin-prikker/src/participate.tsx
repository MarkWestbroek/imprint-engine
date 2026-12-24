"use client";

import { useCallback, useEffect, useId, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { ActionResult } from "./actions";
import { participatePath, privacyPath, readHash } from "./href";
import type { Suggestion } from "./busy";
import { CalendarNote, FromCalendar } from "./from-calendar";
import { bestIds } from "./rank";
import type { PollView } from "./service";
import type { Answer } from "./store";
import { browserZone, formatDateTime, formatMoment, spansYears, zoneLabel } from "./time";
import { ANSWER_LABEL, AnswerMark, BestLabel, CopyLink, ErrorText, Field, ICON, inputClass, Notice, primaryButton, secondaryButton, SPOT_BAND } from "./ui";
import { RESULT_RETENTION_TEXT } from "./texts";
import { W } from "./words";

const remembered = (token: string) => (typeof localStorage === "undefined" ? null : localStorage.getItem(`prikker:${token}`));
const remember = (token: string, edit: string | null) => {
  if (typeof localStorage === "undefined") return;
  if (edit) localStorage.setItem(`prikker:${token}`, edit);
  else localStorage.removeItem(`prikker:${token}`);
};

/** One answer as a segment of a button group: the word always visible; chosen = filled green (ja), dashed (misschien) or filled red (nee; `--color-no`, the site's foreground where a site has none). */
const SEGMENT_BASE =
  "flex min-h-11 cursor-pointer items-center justify-center gap-1.5 px-2 font-semibold sm:px-4 peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-4 peer-focus-visible:outline-accent peer-disabled:cursor-not-allowed peer-disabled:opacity-40";
const SEGMENT: Record<Answer, string> = {
  yes: `${SEGMENT_BASE} peer-checked:bg-accent-strong peer-checked:text-background`,
  maybe: `${SEGMENT_BASE} peer-checked:bg-surface peer-checked:outline-2 peer-checked:outline-dashed peer-checked:-outline-offset-4 peer-checked:outline-accent`,
  no: `${SEGMENT_BASE} peer-checked:bg-[var(--color-no,var(--color-foreground))] peer-checked:text-[var(--color-on-no,var(--color-background))]`,
};
const SEGMENT_SIGN: Record<Answer, string> = { yes: "✓", maybe: "?", no: "×" };

/** The best options (all that are equally good, `rank.ts`), when the counts are visible. */
export function bestOf(poll: Pick<PollView, "options">): number[] {
  if (poll.options.some((o) => !o.counts)) return [];
  return bestIds(poll.options, (o) => o.counts!);
}

/** The overview of everyone's answers: a real table, moments as columns, people as rows. */
export function AnswersTable({ poll, zone, highlight, bestIds = [] }: { poll: Pick<PollView, "options" | "participants" | "chosenOptionId">; zone: string; highlight?: string; bestIds?: number[] }) {
  if (poll.participants.length === 0) return null;
  // Once chosen, only that moment is marked; before, every equally good one.
  const marked = poll.chosenOptionId !== null ? [poll.chosenOptionId] : bestIds;
  const isMarked = (id: number) => marked.includes(id);
  const band = (id: number) => (isMarked(id) ? SPOT_BAND : "");
  // The year only when the moments span years; the page head already dates them.
  const withYear = spansYears(poll.options, zone);
  return (
    // `relative`: the screen-reader texts in the cells are absolutely placed; without a positioned
    // ancestor they hang off the page itself and make it scroll sideways on a phone.
    <div className="relative overflow-x-auto rounded-md border border-line" role="region" aria-label="Alle antwoorden" tabIndex={0}>
      <table className="w-full border-collapse whitespace-nowrap text-sm">
        <caption className="p-3 text-left text-base font-bold">Alle antwoorden</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 bg-surface p-2 text-left align-bottom font-normal">
              Naam
            </th>
            {poll.options.map((o) => {
              const { date, time } = formatMoment(o, zone, withYear);
              return (
                <th key={o.id} scope="col" className={`bg-surface p-2 text-center align-bottom font-normal ${isMarked(o.id) ? "border-t-4 border-[var(--color-accent-2,var(--color-accent))]" : ""}`}>
                  {isMarked(o.id) && <span className="mb-1 block">{poll.chosenOptionId === o.id ? <span className="text-xs font-bold">Gekozen</span> : <BestLabel />}</span>}
                  <span className="block font-semibold">{date}</span>
                  <span className="block text-muted">{time}</span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {poll.participants.map((p, i) => (
            <tr key={i} className="border-t border-line">
              <th scope="row" className={`sticky left-0 max-w-40 whitespace-normal break-words bg-background p-2 text-left font-normal sm:max-w-64 ${highlight === p.name ? "font-semibold" : ""}`}>
                {p.name}
                {p.note && <span className="block text-xs text-muted">{p.note}</span>}
              </th>
              {poll.options.map((o) => (
                <td key={o.id} className={`p-2 text-center ${band(o.id)}`}>
                  <AnswerMark answer={p.answers[String(o.id)]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-foreground">
            <th scope="row" className="sticky left-0 bg-background p-2 text-left">
              Kan (ja)
            </th>
            {poll.options.map((o) => (
              <td key={o.id} className={`p-2 text-center font-semibold ${band(o.id)}`}>
                {o.counts?.yes ?? ""}
                {o.counts && o.counts.maybe > 0 && <span className="block text-xs font-normal text-muted">+{o.counts.maybe} misschien</span>}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function PollHeader({ poll, zone }: { poll: PollView | Omit<PollView, "mine">; zone: string }) {
  const chosen = poll.options.find((o) => o.id === poll.chosenOptionId);
  return (
    <header className="space-y-3">
      <p className="text-sm text-muted">
        {W.by} {poll.organizerName}
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">{poll.title}</h1>
      {poll.description && <p className="whitespace-pre-line">{poll.description}</p>}
      <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1.5 p-0 text-muted">
        {(poll.location || poll.online) && (
          <li className="inline-flex items-center gap-1.5">
            {ICON.pin}
            <span>
              <span className="sr-only">Waar: </span>
              {poll.location && <b className="font-semibold text-foreground">{poll.location}</b>}
              {poll.location && poll.online ? " en online" : poll.online ? <b className="font-semibold text-foreground">Online</b> : ""}
            </span>
          </li>
        )}
        {poll.durationMinutes && (
          <li className="inline-flex items-center gap-1.5">
            {ICON.clock}
            <span>
              <span className="sr-only">Duur: </span>
              <b className="font-semibold text-foreground">
                {poll.durationMinutes < 60 ? `${poll.durationMinutes} minuten` : `${(poll.durationMinutes / 60).toString().replace(".", ",")} uur`}
              </b>
            </span>
          </li>
        )}
        <li className="inline-flex items-center gap-1.5">
          {ICON.person}
          <span>
            <b className="font-semibold text-foreground">{poll.participantCount}</b> {poll.participantCount === 1 ? "deelnemer" : "deelnemers"}
          </span>
        </li>
        {poll.closesAt && (
          <li className="inline-flex items-center gap-1.5">
            <span>
              Antwoorden tot <b className="font-semibold text-foreground">{formatDateTime(poll.closesAt, zone)}</b>
            </span>
          </li>
        )}
      </ul>
      {poll.options.some((o) => !o.day) && zone !== poll.timeZone && (
        <p className="text-sm text-muted">
          Tijden staan in jouw tijdzone, {zoneLabel(zone)}. De organisator zit in {zoneLabel(poll.timeZone)}.
        </p>
      )}
      {chosen && (
        <p className="rounded-md border-2 border-accent p-3 font-semibold" role="status">
          Gekozen: {formatMoment(chosen, zone).date}, {formatMoment(chosen, zone).time}
        </p>
      )}
    </header>
  );
}

/** A participant's page (plan §4.1): the link's token from the `#`, the own edit token from the link or this browser. */
export function Participate({ call, prefix }: { call?: PluginCall; prefix: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [poll, setPoll] = useState<PollView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zone, setZone] = useState("UTC");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // What the participant's own calendar said per moment: shown only here, never sent.
  const [fromCalendar, setFromCalendar] = useState<Record<string, Suggestion> | null>(null);
  const ids = useId();

  const load = useCallback(
    async (t: string, e: string | null) => {
      if (!call) return;
      const r = (await call("prikker", "view", t, e ?? undefined)) as ActionResult & { poll?: PollView };
      if (!r.ok || !r.poll) {
        setLoadError(r.error ?? `${W.This} is niet gevonden.`);
        return;
      }
      setPoll(r.poll);
      if (r.poll.mine) {
        setName(r.poll.mine.name);
        setEmail(r.poll.mine.email ?? "");
        setNote(r.poll.mine.note);
        setAnswers(r.poll.mine.answers);
      } else if (e) {
        // The edit token belongs to nobody (any more): forget it.
        remember(t, null);
        setEdit(null);
      }
    },
    [call]
  );

  useEffect(() => {
    setZone(browserZone());
    const { token: t, edit: fromLink } = readHash(window.location.hash);
    if (!t) {
      setLoadError("In deze link ontbreekt de code. Gebruik de volledige link die je kreeg.");
      return;
    }
    const e = fromLink ?? remembered(t);
    if (fromLink) remember(t, fromLink);
    setToken(t);
    setEdit(e);
    load(t, e).catch(() => setLoadError(`${W.The} kon niet worden geladen.`));
  }, [load]);

  if (loadError) return <ErrorText error={loadError} />;
  if (!poll || !token) return <p className="text-muted">{W.loading}</p>;

  const choices: Answer[] = poll.answerKind === "yes-no" ? ["yes", "no"] : ["yes", "maybe", "no"];

  const applyCalendar = (s: Record<string, Suggestion>) => {
    const next = { ...answers };
    for (const o of poll.options) {
      const k = String(o.id);
      const a = s[k]?.answer;
      if (!a) continue; // outside the export's period: the participant answers this one
      // A full moment can't take a new yes; leave that one to the participant.
      if (a === "yes" && o.full && poll.mine?.answers[k] !== "yes") continue;
      next[k] = a;
    }
    setAnswers(next);
    setFromCalendar(s);
    setSaved(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!call) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const r = (await call("prikker", "respond", token, { name, email, note, answers }, edit ?? undefined)) as ActionResult & { editToken?: string };
      if (!r.ok) setError(r.error ?? "Dat lukte niet.");
      else {
        setEdit(r.editToken!);
        remember(token, r.editToken!);
        setSaved(true);
        await load(token, r.editToken!);
      }
    } catch {
      setError("Dat lukte niet; probeer het nog eens.");
    }
    setBusy(false);
  };

  const withdraw = async () => {
    if (!call || !edit || !window.confirm(`Je antwoorden, naam en adres bij ${W.this} verwijderen?`)) return;
    const r = (await call("prikker", "withdraw", token, edit)) as ActionResult;
    if (!r.ok) return setError(r.error ?? "Dat lukte niet.");
    remember(token, null);
    setEdit(null);
    setSaved(false);
    setName("");
    setEmail("");
    setNote("");
    setAnswers({});
    await load(token, null);
  };

  const origin = window.location.origin;
  const others = poll.showAnswers ? "de organisator en de andere deelnemers" : "alleen de organisator";

  return (
    <div className="space-y-8">
      <PollHeader poll={poll} zone={zone} />

      {poll.open ? (
        <form onSubmit={submit} className="space-y-6" noValidate>
          <h2 className="text-xl font-semibold">{poll.mine ? "Je antwoord aanpassen" : "Wanneer kun jij?"}</h2>
          <FromCalendar moments={poll.options} durationMinutes={poll.durationMinutes} zone={zone} maybe={choices.includes("maybe")} onSuggest={applyCalendar} call={call} token={token} />
          <div className="space-y-3">
            {poll.options.map((o) => {
              const { date, time } = formatMoment(o, zone);
              const current = answers[String(o.id)];
              const fullForMe = o.full && current !== "yes" && poll.mine?.answers[String(o.id)] !== "yes";
              return (
                <fieldset key={o.id} className="grid items-center gap-x-6 gap-y-2 rounded-md border border-line p-3 sm:grid-cols-[1fr_auto]">
                  <legend className="sr-only">
                    {date}, {time}
                  </legend>
                  <span aria-hidden="true">
                    <span className="font-semibold">{date}</span> <span className="text-muted">{time}</span>
                    {o.counts && <span className="block text-xs text-muted">{o.counts.yes} ja{o.counts.maybe ? ` · ${o.counts.maybe} misschien` : ""}</span>}
                    {fullForMe && <span className="block text-xs font-semibold">vol</span>}
                    {fromCalendar && <CalendarNote suggestion={fromCalendar[String(o.id)]} zone={zone} />}
                  </span>
                  <span className={`grid overflow-hidden rounded-md border border-muted sm:inline-flex ${choices.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
                    {choices.map((c, i) => (
                      <label key={c} className={`relative ${i > 0 ? "border-l border-muted" : ""}`}>
                        <input
                          type="radio"
                          className="peer sr-only"
                          name={`${ids}-${o.id}`}
                          checked={current === c}
                          disabled={c === "yes" && fullForMe}
                          onChange={() => setAnswers({ ...answers, [String(o.id)]: c })}
                        />
                        <span className={SEGMENT[c]}>
                          <span aria-hidden="true">{SEGMENT_SIGN[c]}</span>
                          {ANSWER_LABEL[c]}
                        </span>
                      </label>
                    ))}
                  </span>
                </fieldset>
              );
            })}
          </div>
          <Field id={`${ids}-name`} label="Je naam" required>
            <input id={`${ids}-name`} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoComplete="name" />
          </Field>
          <Field
            id={`${ids}-email`}
            label="Je e-mailadres"
            required={poll.requireEmail}
            hint={poll.requireEmail ? "De organisator vraagt erom, voor de uitnodiging." : "Optioneel: voor de uitnodiging en een link om je antwoord later aan te passen."}
          >
            <input id={`${ids}-email`} type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} autoComplete="email" />
          </Field>
          <Field id={`${ids}-note`} label="Opmerking" hint="Optioneel.">
            <input id={`${ids}-note`} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
          </Field>
          <Notice icon={ICON.info}>
            Je naam, opmerking en antwoorden ziet {others}. Je e-mailadres ziet niemand; het dient alleen voor de uitnodiging. {RESULT_RETENTION_TEXT}{" "}
            <a href={privacyPath(prefix)} className="underline">
              Meer over privacy
            </a>
          </Notice>
          <ErrorText error={error} />
          <div className="flex flex-wrap gap-3">
            <button type="submit" className={primaryButton} disabled={busy || !call}>
              {busy ? "Bezig…" : poll.mine ? "Wijziging opslaan" : "Versturen"}
            </button>
            {poll.mine && (
              <button type="button" className={secondaryButton} onClick={withdraw}>
                Antwoord intrekken
              </button>
            )}
          </div>
        </form>
      ) : (
        <p className="rounded-md border border-line bg-surface p-4">{W.This} is gesloten; antwoorden kan niet meer.</p>
      )}

      <AnswersTable poll={poll} zone={zone} highlight={poll.mine?.name} bestIds={bestOf(poll)} />
      {!poll.showAnswers && (
        <p className="text-sm text-muted">
          {poll.participantCount} {poll.participantCount === 1 ? "persoon heeft" : "mensen hebben"} geantwoord. De organisator houdt de antwoorden voor zich.
        </p>
      )}

      {saved && edit && (
        <div className="space-y-2 rounded-md border border-line bg-surface p-4" role="status">
          <p className="font-semibold">Je antwoord is opgeslagen.</p>
          <p className="text-sm">Deze browser onthoudt het. Op een ander apparaat aanpassen? Bewaar dan je eigen link{email ? " (die staat ook in je mail)" : ""}:</p>
          <CopyLink label="Jouw wijziglink" url={origin + participatePath(prefix, token, edit)} />
        </div>
      )}
    </div>
  );
}
