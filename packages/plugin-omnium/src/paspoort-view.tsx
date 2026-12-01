import Link from "next/link";
import type { ReactNode } from "react";
import type { Paspoort } from "./dienst-overzicht";

/**
 * The inrichtingspaspoort (inrichtingsatlas §9): one e-dienst on one
 * omgeving. Four states stay apart (gewenst, uitgerold, waargenomen,
 * beschikbaar); what the register does not hold is said, not guessed.
 * Status is always text.
 */

const dag = (iso: string | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("-") : undefined);
const tijd = (iso: string | undefined) => (iso ? `${dag(iso)} ${iso.slice(11, 16)}` : "tijdstip onbekend");
const A = ({ href, children }: { href?: string; children: ReactNode }) =>
  href ? <Link href={href} className="text-accent underline-offset-2 hover:underline">{children}</Link> : <>{children}</>;

/**
 * The melding of a result: the plugin strings its steps together with "; ".
 * One step stays a line, a few become a list, many fold behind their count.
 */
function Melding({ tekst }: { tekst: string }) {
  const stappen = tekst.split(/;\s+/).map((t) => t.trim()).filter(Boolean);
  if (stappen.length < 2) return <span className="block text-xs text-muted">{tekst}</span>;
  const lijst = (
    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-muted">
      {stappen.map((t, n) => <li key={n}>{t}</li>)}
    </ul>
  );
  if (stappen.length <= 3) return lijst;
  return (
    <details className="mt-1 text-xs">
      <summary className="cursor-pointer text-muted">{`${stappen.length} stappen`}</summary>
      {lijst}
    </details>
  );
}

function Blok({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{titel}</h2>
      <div className="mt-3 space-y-3 text-sm">{children}</div>
    </section>
  );
}

function Toestand({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-line/60 pb-3 last:border-0 last:pb-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

export function PaspoortView({ p }: { p: Paspoort }) {
  const u = p.uitgerold;
  const nieuwste = p.beschikbaar[0];
  const nieuwer = u && nieuwste && !nieuwste.hier ? nieuwste : undefined;
  return (
    <div className="space-y-6">
      <p role="note" className="rounded-xl border border-line bg-surface p-3 text-sm text-muted">
        Dit paspoort toont wat het register vastlegde. Een geslaagde uitrol is niet hetzelfde als een controle dat de dienst nu werkt.
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Blok titel={`Toestand op ${p.omgeving.naam}`}>
          <dl className="space-y-3">
            <Toestand label="Gewenst">
              <span className="text-muted">Niet vastgelegd. Het register kent nog geen gekozen versie per omgeving.</span>
            </Toestand>
            <Toestand label="Laatst uitgerold">
              {u ? (
                <>
                  <span className="font-medium"><A href={u.versieHref}>{u.versienummer ?? "versie onbekend"}</A></span>
                  {" · "}
                  <A href={u.href}>{u.status ?? "status onbekend"}</A>
                  {" · "}
                  {tijd(u.gestartOp)}
                  {u.door && <span className="block text-xs text-muted">door {u.door}</span>}
                </>
              ) : (
                <span className="text-muted">Niet uitgerold. Het register kent geen uitrol van deze e-dienst naar deze omgeving.</span>
              )}
            </Toestand>
            <Toestand label="Werkelijk waargenomen">
              <span className="text-muted">Niet onafhankelijk gecontroleerd. Niets leest terug wat er in de componenten staat.</span>
            </Toestand>
            <Toestand label="Beschikbaar">
              {p.beschikbaar.length ? (
                <ul className="space-y-1">
                  {p.beschikbaar.map((v) => (
                    <li key={v.versienummer}>
                      <A href={v.href}>{v.versienummer}</A>
                      {v.status && <span className="text-muted"> · {v.status}</span>}
                      {v.hier && <span className="text-muted"> · hier uitgerold</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-muted">Het register kent geen versie van deze e-dienst.</span>
              )}
              {nieuwer && <p className="mt-1 text-xs text-muted">Versie {nieuwer.versienummer} is nieuwer dan wat hier is uitgerold. Beschikbaar betekent niet gekozen.</p>}
            </Toestand>
          </dl>
        </Blok>

        <Blok titel="Componenten">
          {p.componenten.length ? (
            <>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-line text-left text-muted">
                    <th scope="col" className="py-1.5 pr-4 font-medium">Component</th>
                    <th scope="col" className="py-1.5 pr-4 font-medium">Vereist</th>
                    <th scope="col" className="py-1.5 font-medium">Draait volgens het register</th>
                  </tr>
                </thead>
                <tbody>
                  {p.componenten.map((c) => (
                    <tr key={c.naam} className="border-b border-line/60">
                      <th scope="row" className="py-1.5 pr-4 text-left font-normal"><A href={c.href}>{c.naam}</A></th>
                      <td className="py-1.5 pr-4">{c.vereist ?? "—"}</td>
                      <td className="py-1.5">{c.draait ?? <span className="text-muted">onbekend</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-muted">
                Wat versie {p.referentie} vraagt, tegenover de componentversies die het register bij deze omgeving heeft. Onbekend betekent dat het register er geen heeft, niet dat de component ontbreekt.
              </p>
            </>
          ) : (
            <p className="text-muted">{p.referentie ? `Versie ${p.referentie} noemt geen vereiste componenten.` : "Geen versie om componenten bij te tonen."}</p>
          )}
          {p.omgeving.basisUrl && <p className="text-xs text-muted">Basisadres van de omgeving: {p.omgeving.basisUrl}</p>}
        </Blok>
      </div>

      {u && (
        <Blok titel={`Wat de laatste uitrol deed (${tijd(u.gestartOp)})`}>
          {u.resultaten.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-line text-left text-muted">
                    <th scope="col" className="py-1.5 pr-4 font-medium">Artefact</th>
                    <th scope="col" className="py-1.5 pr-4 font-medium">Soort</th>
                    <th scope="col" className="py-1.5 pr-4 font-medium">Component</th>
                    <th scope="col" className="py-1.5 pr-4 font-medium">Actie</th>
                    <th scope="col" className="py-1.5 font-medium">Waar</th>
                  </tr>
                </thead>
                <tbody>
                  {u.resultaten.map((r, n) => (
                    <tr key={n} className="border-b border-line/60 align-top">
                      <th scope="row" className="py-1.5 pr-4 text-left font-normal">
                        <A href={r.href}>{r.naam}</A>
                        {r.generatie && <span className="block text-xs text-muted">{`generatie ${r.generatie}`}</span>}
                      </th>
                      <td className="py-1.5 pr-4">{r.soort ?? "—"}</td>
                      <td className="py-1.5 pr-4">{r.component ?? "—"}</td>
                      <td className="py-1.5 pr-4">
                        {r.actie ?? "—"}
                        {r.melding && <Melding tekst={r.melding} />}
                      </td>
                      <td className="break-all py-1.5 text-xs">{r.doelUrl ? <a href={r.doelUrl} className="text-accent underline-offset-2 hover:underline">{r.doelUrl}</a> : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {u.resultaten.some((r) => r.generatie) && (
                <p className="mt-3 text-xs text-muted">
                  De generatie is het label dat het artefact nu in het register draagt. Is het artefact na deze uitrol opnieuw gemaakt, dan staat hier de nieuwe.
                </p>
              )}
            </div>
          ) : (
            <p className="text-muted">Deze uitrol heeft geen resultaten per artefact vastgelegd.</p>
          )}
        </Blok>
      )}

      <Blok titel={`Uitrollen naar ${p.omgeving.naam}`}>
        {p.historie.length ? (
          <ul className="space-y-1">
            {p.historie.map((h, n) => (
              <li key={n}>
                <A href={h.href}>{tijd(h.gestartOp)}</A> · versie {h.versienummer ?? "onbekend"} · {h.status ?? "status onbekend"}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Nog geen.</p>
        )}
      </Blok>
    </div>
  );
}
