"use client";

import { useCallback, useEffect, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { ActionResult } from "./actions";
import { EditPoll } from "./edit-poll";
import { createPath, participatePath, readHash } from "./href";
import { AnswersTable, PollHeader } from "./participate";
import { compareTally } from "./rank";
import type { ManageView } from "./service";
import { browserZone, formatDateTime, formatMoment } from "./time";
import { BestLabel, CopyLink, ErrorText, ICON, Notice, primaryButton, secondaryButton, SPOT_BG } from "./ui";
import { W } from "./words";

/** The organiser's page (plan §4.1, steps 4–6): the link to share, the overview with the best moments first, pick, close, remove. */
export function Manage({ call, prefix }: { call?: PluginCall; prefix: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [poll, setPoll] = useState<ManageView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [zone, setZone] = useState("UTC");
  const [justConfirmed, setJustConfirmed] = useState(false);
  const [inviteNote, setInviteNote] = useState<string | null>(null);

  const load = useCallback(
    async (t: string) => {
      if (!call) return;
      const r = (await call("prikker", "manage", t)) as ActionResult & { poll?: ManageView };
      if (!r.ok || !r.poll) return setLoadError(r.error ?? "Deze beheerlink klopt niet.");
      if (r.poll.confirmedNow) setJustConfirmed(true);
      setPoll(r.poll);
    },
    [call]
  );

  useEffect(() => {
    setZone(browserZone());
    const { token: t } = readHash(window.location.hash);
    if (!t) return setLoadError("In deze link ontbreekt de code. Gebruik de volledige beheerlink uit je mail.");
    setToken(t);
    load(t).catch(() => setLoadError(`${W.The} kon niet worden geladen.`));
  }, [load]);

  const act = async (action: string, ...args: unknown[]) => {
    if (!call || !token) return;
    setBusy(true);
    setError(null);
    try {
      const r = (await call("prikker", action, token, ...args)) as ActionResult;
      if (!r.ok) setError(r.error ?? "Dat lukte niet.");
      else if (action === "remove") setRemoved(true);
      else await load(token);
    } catch {
      setError("Dat lukte niet; probeer het nog eens.");
    }
    setBusy(false);
  };

  const sendInvite = async (cancel: boolean) => {
    if (!call || !token) return;
    setBusy(true);
    setError(null);
    setInviteNote(null);
    try {
      const r = (await call("prikker", "sendInvite", token, cancel)) as ActionResult & { sent?: number; failed?: number };
      if (!r.ok) setInviteNote(r.error ?? "Dat lukte niet.");
      else {
        const people = r.sent === 1 ? "1 deelnemer" : `${r.sent} deelnemers`;
        setInviteNote(`${cancel ? "Afzegging" : "Uitnodiging"} verstuurd naar ${people}${r.failed ? `; bij ${r.failed} lukte het niet` : ""}.`);
        await load(token);
      }
    } catch {
      setInviteNote("Dat lukte niet; probeer het nog eens.");
    }
    setBusy(false);
  };

  if (removed) {
    return (
      <div className="space-y-3" role="status">
        <p className="text-lg font-semibold">{W.The} is verwijderd, met alle antwoorden.</p>
        <a href={createPath(prefix)} className="text-accent underline">
          {W.newOne}
        </a>
      </div>
    );
  }
  if (loadError) return <ErrorText error={loadError} />;
  if (!poll || !token) return <p className="text-muted">{W.loading}</p>;

  const byId = new Map(poll.options.map((o) => [o.id, o]));
  const best = poll.ranking.map((id) => byId.get(id)!);
  // Equal moments share a place (1, 1, 3): the number never suggests a winner that isn't one.
  const place = (i: number) => best.findIndex((o) => compareTally(o.counts!, best[i]!.counts!) === 0) + 1;
  const origin = window.location.origin;

  return (
    <div className="space-y-8">
      {justConfirmed && (
        <p className="rounded-md border-2 border-accent p-3 font-semibold" role="status">
          {W.Your} is bevestigd. Stuur nu de link hieronder rond.
        </p>
      )}
      <PollHeader poll={poll} zone={zone} />
      <Notice icon={ICON.lock}>
        Dit is je <b>beheerpagina</b>. Bewaar de link uit je mail; wie hem heeft, kan {W.the} beheren.
      </Notice>
      <CopyLink label="Link voor de deelnemers" url={origin + participatePath(prefix, poll.publicToken)} />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Beste momenten</h2>
        {poll.participantCount === 0 ? (
          <p className="text-muted">Nog niemand heeft geantwoord.</p>
        ) : (
          <ol className="space-y-3">
            {best.map((o, i) => {
              const { date, time } = formatMoment(o, zone);
              const chosen = poll.chosenOptionId === o.id;
              const top = poll.best.includes(o.id);
              const c = o.counts!;
              const open = poll.participantCount - c.yes - c.maybe - c.no;
              const parts = [`${c.yes} ja`, c.maybe ? `${c.maybe} misschien` : "", `${c.no} nee`, open > 0 ? `${open} open` : ""].filter(Boolean).join(" · ");
              return (
                <li
                  key={o.id}
                  className={`grid grid-cols-[2.25rem_1fr] items-center gap-x-4 gap-y-2 rounded-md bg-background p-4 sm:grid-cols-[2.25rem_1fr_auto] ${chosen || top ? "border-2 border-accent-strong" : "border border-line"}`}
                >
                  <span className={`grid size-8 place-items-center rounded-full font-extrabold ${top ? `${SPOT_BG} text-[var(--color-on-spot,var(--color-foreground))]` : "bg-surface"}`} aria-hidden="true">
                    {place(i)}
                  </span>
                  <span>
                    <span className="font-bold">{date}</span> <span className="text-muted">{time}</span> {top && <BestLabel />}
                    <span className="mt-1.5 flex items-center gap-[3px]" aria-hidden="true">
                      {Array.from({ length: c.yes }, (_, k) => <i key={`y${k}`} className="block h-2 w-[1.1rem] rounded-sm bg-accent-strong" />)}
                      {Array.from({ length: c.maybe }, (_, k) => <i key={`m${k}`} className="block h-2 w-[1.1rem] rounded-sm border-[1.5px] border-dashed border-accent" />)}
                      {Array.from({ length: c.no }, (_, k) => <i key={`n${k}`} className="block h-2 w-[1.1rem] rounded-sm bg-line" />)}
                      <span className="ml-2 text-sm text-muted">{parts}</span>
                    </span>
                    <span className="sr-only">{parts}</span>
                  </span>
                  {chosen ? (
                    <button type="button" className={`${secondaryButton} col-span-2 min-h-11 sm:col-span-1`} disabled={busy} onClick={() => act("choose", null)}>
                      Keuze ongedaan maken
                    </button>
                  ) : (
                    <button type="button" className={`${top ? primaryButton : secondaryButton} col-span-2 min-h-11 font-bold sm:col-span-1`} disabled={busy} onClick={() => act("choose", o.id)}>
                      Dit moment kiezen<span className="sr-only">: {date}, {time}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {poll.best.length > 1 && !poll.chosenOptionId && (
          <p className="text-sm">
            {poll.best.length} momenten scoren even goed; de keuze is aan jou.
          </p>
        )}
        <p className="text-sm text-muted">
          {poll.participantCount} {poll.participantCount === 1 ? "deelnemer" : "deelnemers"}, van wie {poll.withEmail} met e-mailadres. Kiezen sluit {W.the} voor nieuwe antwoorden.
        </p>
      </section>

      <InviteBox poll={poll} zone={zone} busy={busy} onSend={(cancel) => sendInvite(cancel)} note={inviteNote} />

      <AnswersTable poll={poll} zone={zone} bestIds={poll.best} />

      <section className="space-y-3 border-t border-line pt-6">
        <h2 className="text-xl font-semibold">Beheer</h2>
        <EditPoll call={call} token={token} poll={poll} zone={zone} onSaved={() => load(token)} />
        <ErrorText error={error} />
        <div className="flex flex-wrap gap-3">
          {poll.open ? (
            <button type="button" className={secondaryButton} disabled={busy} onClick={() => act("setOpen", false)}>
              Antwoorden stoppen
            </button>
          ) : (
            <button type="button" className={secondaryButton} disabled={busy} onClick={() => act("setOpen", true)}>
              Weer openzetten
            </button>
          )}
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={() => window.confirm(`${W.The} en alle antwoorden nu definitief verwijderen?`) && act("remove")}
          >
            Definitief verwijderen
          </button>
        </div>
        <p className="text-sm text-muted">Wordt vanzelf verwijderd op {formatDateTime(poll.deleteAfter, zone)}.</p>
      </section>
    </div>
  );
}

/**
 * After picking a moment (phase 2): send it as a calendar invitation to
 * everyone who left an address; after another pick, send the change; after
 * undoing the pick, take the invitation back. Never by itself: mailing
 * everyone is the organiser's decision.
 */
function InviteBox({ poll, zone, busy, onSend, note }: { poll: ManageView; zone: string; busy: boolean; onSend: (cancel: boolean) => void; note: string | null }) {
  const chosen = poll.options.find((o) => o.id === poll.chosenOptionId);
  const out = poll.invited;
  if (!chosen && !out) return null;
  const line = (id: number) => {
    const o = poll.options.find((x) => x.id === id);
    if (!o) return "";
    const { date, time } = formatMoment(o, zone);
    return `${date}, ${time}`;
  };
  const people = poll.withEmail === 1 ? "1 deelnemer" : `${poll.withEmail} deelnemers`;
  const without = poll.participantCount - poll.withEmail;
  return (
    <section className="space-y-3 rounded-md border-2 border-accent-strong p-4" aria-labelledby="uitnodiging">
      <h2 id="uitnodiging" className="text-xl font-semibold">
        Uitnodiging
      </h2>
      {chosen ? (
        <>
          <p>
            Gekozen: <strong>{line(chosen.id)}</strong>.{" "}
            {out
              ? out.optionId === chosen.id
                ? `De uitnodiging is verstuurd op ${formatDateTime(out.at, zone)}.`
                : `De uitnodiging die verstuurd is, gaat nog over ${line(out.optionId)}.`
              : "Er is nog geen uitnodiging verstuurd."}
          </p>
          {poll.withEmail === 0 ? (
            <p className="text-muted">Geen deelnemer heeft een e-mailadres opgegeven; stuur ze zelf een bericht.</p>
          ) : (
            <button type="button" className={primaryButton} disabled={busy} onClick={() => window.confirm(`De uitnodiging nu mailen naar ${people}?`) && onSend(false)}>
              {out ? (out.optionId === chosen.id ? "Uitnodiging opnieuw versturen" : "Wijziging versturen") : `Uitnodiging versturen naar ${people}`}
            </button>
          )}
          {poll.withEmail > 0 && without > 0 && (
            <p className="text-sm text-muted">
              {without === 1 ? "1 deelnemer gaf" : `${without} deelnemers gaven`} geen adres op en krijgt niets.
            </p>
          )}
        </>
      ) : (
        <>
          <p>
            Je hebt de keuze ongedaan gemaakt, maar de uitnodiging voor <strong>{line(out!.optionId)}</strong> staat nog bij de deelnemers in de agenda.
          </p>
          <button type="button" className={secondaryButton} disabled={busy} onClick={() => window.confirm(`De afspraak afzeggen bij ${people}?`) && onSend(true)}>
            Afzegging versturen
          </button>
        </>
      )}
      {note && (
        <p role="status" className="font-semibold">
          {note}
        </p>
      )}
      <p className="text-sm text-muted">Iedereen krijgt een eigen mail met de afspraak voor de agenda; niemand ziet het adres van een ander. Jij krijgt een kopie.</p>
    </section>
  );
}
