"use client";

import { useCallback, useEffect, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { ActionResult } from "./actions";
import { createPath, participatePath, readHash } from "./href";
import { AnswersTable, PollHeader } from "./participate";
import type { ManageView } from "./service";
import { browserZone, formatDateTime, formatMoment } from "./time";
import { CopyLink, ErrorText, primaryButton, secondaryButton } from "./ui";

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
    load(t).catch(() => setLoadError("De prikking kon niet worden geladen."));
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

  if (removed) {
    return (
      <div className="space-y-3" role="status">
        <p className="text-lg font-semibold">De prikking is verwijderd, met alle antwoorden.</p>
        <a href={createPath(prefix)} className="text-accent underline">
          Een nieuwe prikking maken
        </a>
      </div>
    );
  }
  if (loadError) return <ErrorText error={loadError} />;
  if (!poll || !token) return <p className="text-muted">Prikking laden…</p>;

  const byId = new Map(poll.options.map((o) => [o.id, o]));
  const best = poll.ranking.slice(0, 5).map((id) => byId.get(id)!);
  const origin = window.location.origin;

  return (
    <div className="space-y-8">
      {justConfirmed && (
        <p className="rounded-md border-2 border-accent p-3 font-semibold" role="status">
          Je prikking is bevestigd. Stuur nu de link hieronder rond.
        </p>
      )}
      <PollHeader poll={poll} zone={zone} />
      <CopyLink label="Link voor de deelnemers" url={origin + participatePath(prefix, poll.publicToken)} />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Beste momenten</h2>
        {poll.participantCount === 0 ? (
          <p className="text-muted">Nog niemand heeft geantwoord.</p>
        ) : (
          <ol className="space-y-2">
            {best.map((o) => {
              const { date, time } = formatMoment(o, zone);
              const chosen = poll.chosenOptionId === o.id;
              return (
                <li key={o.id} className={`flex flex-wrap items-center gap-3 rounded-md border p-3 ${chosen ? "border-2 border-accent" : "border-line"}`}>
                  <span className="min-w-48">
                    <span className="font-semibold">{date}</span> <span className="text-muted">{time}</span>
                  </span>
                  <span className="text-sm">
                    {o.counts!.yes} ja{o.counts!.maybe ? ` · ${o.counts!.maybe} misschien` : ""} · {o.counts!.no} nee
                  </span>
                  {chosen ? (
                    <button type="button" className={`${secondaryButton} ml-auto`} disabled={busy} onClick={() => act("choose", null)}>
                      Keuze ongedaan maken
                    </button>
                  ) : (
                    <button type="button" className={`${primaryButton} ml-auto`} disabled={busy} onClick={() => act("choose", o.id)}>
                      Dit moment kiezen
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        <p className="text-sm text-muted">
          {poll.participantCount} {poll.participantCount === 1 ? "deelnemer" : "deelnemers"}, van wie {poll.withEmail} met e-mailadres. Kiezen sluit de prikking voor nieuwe antwoorden.
        </p>
      </section>

      <AnswersTable poll={poll} zone={zone} />

      <section className="space-y-3 border-t border-line pt-6">
        <h2 className="text-xl font-semibold">Beheer</h2>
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
            onClick={() => window.confirm("De prikking en alle antwoorden nu definitief verwijderen?") && act("remove")}
          >
            Definitief verwijderen
          </button>
        </div>
        <p className="text-sm text-muted">Wordt vanzelf verwijderd op {formatDateTime(poll.deleteAfter, zone)}.</p>
      </section>
    </div>
  );
}
