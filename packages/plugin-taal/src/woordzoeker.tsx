"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import type { Teksten } from "./i18n";
import { Latijn } from "./latijn";
import { heeftSchrift } from "./schrift";
import { Uitspreken } from "./uitspreken";
import {
  aanwijzend,
  lidwoord,
  zoek,
  type HindiNaamwoord,
  type HindiTreffer,
  type HindiWerkwoord,
  type Naamwoord,
  type PoolseTreffer,
  type PoolsNaamwoord,
  type PoolsWerkwoord,
  type Treffer,
  type LijstBeelden,
  type Werkwoord,
  type Woordenlijst,
} from "./woorden";

type Labels = Teksten["woorden"] & { uitspreken: string };
type Props = {
  lijst: Woordenlijst;
  labels: Labels;
  /** Links to the grammar topics, if the package has them: present tense, articles (Polish: the cases). */
  meer?: { werkwoord?: { href: string; titel: string }; naamwoord?: { href: string; titel: string } };
};

const PERSONEN = ["ik", "jij", "hij / zij", "wij / jullie / zij"];
const OSOBY = ["ja", "ty", "on / ona", "my", "wy", "oni / one"];

/**
 * The picture(s) of a word, if it has any: one, or two for two meanings
 * (bank 🏦 🛋). Decorative for a screen reader: the word is said beside it.
 */
function Beeld({ woord, beelden, klein = false }: { woord: string; beelden?: LijstBeelden; klein?: boolean }) {
  const codes = beelden?.woorden[woord];
  if (!codes) return null;
  const maat = klein ? "h-5 w-5" : "h-16 w-16 sm:h-20 sm:w-20";
  return (
    <span className={`inline-flex shrink-0 ${klein ? "gap-0.5" : "gap-3"}`} aria-hidden>
      {codes.map((code) => (
        // eslint-disable-next-line @next/next/no-img-element -- a small static SVG from public/, no optimisation to gain
        <img key={code} src={`${beelden!.pad}${code}.svg`} alt="" width={klein ? 20 : 80} height={klein ? 20 : 80} loading="lazy" className={maat} />
      ))}
    </span>
  );
}

/** Says `tekst`; shows `toon` if given (the form alone, said with its person: "ik loop"). */
function Zeg({ tekst, toon, taal, label }: { tekst: string; toon?: string; taal: string; label: string }) {
  return (
    <Uitspreken text={tekst} lang={taal} label={label}>
      {toon ?? tekst}
    </Uitspreken>
  );
}

function NaamwoordKaart({ w, taal, labels, beelden }: { w: Naamwoord; taal: string; labels: Labels; beelden?: LijstBeelden }) {
  // Only the usual article: Wiktionary's second gender is often Flemish or old (het school), and would mislead.
  const { hoofd } = lidwoord(w.g);
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-3xl">
          <Zeg tekst={`${hoofd} ${w.w}`} taal={taal} label={labels.uitspreken} />
        </p>
        <Beeld woord={w.w} beelden={beelden} />
      </div>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <dt className="text-muted">{labels.meervoud}</dt>
        <dd lang={taal}>
          {w.mv.length === 0 ? (
            <span className="text-muted">{labels.geenMeervoud}</span>
          ) : (
            w.mv.map((m, i) => (
              <span key={m}>
                {i > 0 && ", "}
                <Zeg tekst={`de ${m}`} taal={taal} label={labels.uitspreken} />
              </span>
            ))
          )}
        </dd>
        {w.vk && (
          <>
            <dt className="text-muted">{labels.verkleinwoord}</dt>
            <dd lang={taal}>
              <Zeg tekst={`het ${w.vk}`} taal={taal} label={labels.uitspreken} />
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}

function WerkwoordKaart({ w, taal, labels, beelden }: { w: Werkwoord; taal: string; labels: Labels; beelden?: LijstBeelden }) {
  const hulp = { hebben: ["heb"], zijn: ["ben"], beide: ["heb", "ben"] }[w.hulp];
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-3xl">
          <Zeg tekst={w.w} taal={taal} label={labels.uitspreken} />
          <span className="ml-3 text-base text-muted">{w.sterk ? labels.onregelmatig : labels.regelmatig}</span>
        </p>
        <Beeld woord={w.w} beelden={beelden} />
      </div>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <section>
          <h3 className="eyebrow mb-2">{labels.tt}</h3>
          <table className="w-full text-left" lang={taal}>
            <tbody>
              {w.tt.map((vorm, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  <td className="py-1 pr-4 text-muted">{PERSONEN[i]}</td>
                  <td className="py-1">
                    <Zeg tekst={`${PERSONEN[i]!.split(" / ")[0]} ${vorm}`} toon={vorm} taal={taal} label={labels.uitspreken} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h3 className="eyebrow mb-2">{labels.vt}</h3>
          <p lang={taal}>
            <Zeg tekst={`ik ${w.vt[0]}`} taal={taal} label={labels.uitspreken} />
            {" · "}
            <Zeg tekst={`wij ${w.vt[1]}`} taal={taal} label={labels.uitspreken} />
          </p>
          <h3 className="eyebrow mt-4 mb-2">{labels.vd}</h3>
          <p lang={taal}>
            {hulp.map((h, i) => (
              <span key={h}>
                {i > 0 && " / "}
                <Zeg tekst={`ik ${h} ${w.vd}`} taal={taal} label={labels.uitspreken} />
              </span>
            ))}
          </p>
          <p className="mt-1 text-sm text-muted">{labels.hulp[w.hulp]}</p>
        </section>
      </div>
    </div>
  );
}

/** What a word means, in English: Wiktionary's gloss, the only translation the list has. */
function Betekenis({ b, label }: { b?: string; label: string }) {
  if (!b) return null;
  return (
    <p className="mt-1 text-muted" lang="en">
      <span className="text-sm">{label}</span> {b}
    </p>
  );
}

/** A Polish noun: "this" for its gender (ten sklep), and the seven cases in both numbers. */
function PoolsNaamwoordKaart({ w, labels, beelden }: { w: PoolsNaamwoord; labels: Labels; beelden?: LijstBeelden }) {
  const p = labels.pools;
  const dit = aanwijzend(w.g);
  const kop = w.ev[0] ?? w.mv[0]!;
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-3xl">
            <Zeg tekst={`${dit} ${kop}`} taal="pl" label={labels.uitspreken} />
            <span className="ml-3 text-base text-muted">{p.geslacht[w.g]}</span>
          </p>
          <Betekenis b={w.b} label={p.betekenis} />
        </div>
        <Beeld woord={w.w} beelden={beelden} />
      </div>
      <table className="mt-4 w-full text-left">
        <thead>
          <tr className="border-b border-line text-sm text-muted">
            <th className="py-1 pr-4 font-normal">{p.naamval}</th>
            {w.ev.length > 0 && <th className="py-1 pr-4 font-normal">{p.enkelvoud}</th>}
            {w.mv.length > 0 && <th className="py-1 font-normal">{p.meervoud}</th>}
          </tr>
        </thead>
        <tbody>
          {p.naamvallen.map((naam, i) => (
            <tr key={naam} className="border-b border-line last:border-0">
              <td className="py-1 pr-4 text-muted">{naam}</td>
              {w.ev.length > 0 && (
                <td className="py-1 pr-4" lang="pl">
                  <Zeg tekst={w.ev[i]!} taal="pl" label={labels.uitspreken} />
                </td>
              )}
              {w.mv.length > 0 && (
                <td className="py-1" lang="pl">
                  <Zeg tekst={w.mv[i]!} taal="pl" label={labels.uitspreken} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A Polish verb: its aspect and its partner, the forms without a helper, and the past for a man and a woman. */
function PoolsWerkwoordKaart({ w, labels, beelden, onZoek }: { w: PoolsWerkwoord; labels: Labels; beelden?: LijstBeelden; onZoek: (woord: string) => void }) {
  const p = labels.pools;
  const sie = w.sie ? " się" : "";
  const zeg = (persoon: string, vorm: string) => <Zeg tekst={`${persoon} ${vorm}${sie}`} toon={`${vorm}${sie}`} taal="pl" label={labels.uitspreken} />;
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-3xl">
            <Zeg tekst={`${w.w}${sie}`} taal="pl" label={labels.uitspreken} />
            <span className="ml-3 text-base text-muted">{p.aspect[w.asp]}</span>
          </p>
          <Betekenis b={w.b} label={p.betekenis} />
        </div>
        <Beeld woord={w.w} beelden={beelden} />
      </div>
      {w.paar.length > 0 && (
        <p className="mt-1 text-muted">
          <span className="text-sm">{p.paar[w.asp]}</span>{" "}
          {w.paar.map((partner, i) => (
            <span key={partner}>
              {i > 0 && ", "}
              <button type="button" lang="pl" onClick={() => onZoek(partner)} className="font-semibold text-accent hover:underline">
                {partner}
              </button>
            </span>
          ))}
        </p>
      )}
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <section>
          {/* Without a helper a perfective verb speaks of the future: zrobię = I will do. */}
          <h3 className="eyebrow mb-2">{w.asp === "dk" ? p.toekomst : p.tt}</h3>
          <table className="w-full text-left" lang="pl">
            <tbody>
              {w.tt.map((vorm, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  <td className="py-1 pr-4 text-muted">{OSOBY[i]}</td>
                  <td className="py-1">{zeg(OSOBY[i]!.split(" / ")[0]!, vorm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h3 className="eyebrow mb-2">{p.vt}</h3>
          <table className="w-full text-left" lang="pl">
            <tbody>
              {(
                [
                  ["ja", w.vt[0], w.vt[1]],
                  ["on / ona", w.vt[2], w.vt[3]],
                  ["oni / one", w.vt[4], w.vt[5]],
                ] as const
              ).map(([wie, man, vrouw]) => {
                const [hij, zij] = wie === "ja" ? ["ja", "ja"] : wie.split(" / ");
                return (
                  <tr key={wie} className="border-b border-line last:border-0">
                    <td className="py-1 pr-4 text-muted">{wie}</td>
                    <td className="py-1">
                      {zeg(hij!, man)} / {zeg(zij!, vrouw)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

/** A Hindi form, said when clicked, with the site's romanisation under it. */
function Hi({ v, label, met }: { v: string; label: string; met?: string }) {
  return (
    <span className="inline-block align-top">
      <Zeg tekst={met ? `${met} ${v}` : v} toon={v} taal="hi" label={label} />
      <Latijn tekst={v} taal="hi" />
    </span>
  );
}

/** A Hindi noun: its gender, and the direct, oblique and vocative forms in both numbers. */
function HindiNaamwoordKaart({ w, labels, beelden }: { w: HindiNaamwoord; labels: Labels; beelden?: LijstBeelden }) {
  const h = labels.hindi;
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-3xl">
            <Zeg tekst={w.w} taal="hi" label={labels.uitspreken} />
            <span className="ml-3 text-base text-muted">{h.geslacht[w.g]}</span>
          </p>
          {w.rom && (
            <p lang="hi-Latn" className="italic text-muted">
              {w.rom}
            </p>
          )}
          <Betekenis b={w.b} label={labels.pools.betekenis} />
        </div>
        <Beeld woord={w.w} beelden={beelden} />
      </div>
      <table className="mt-4 w-full text-left">
        <thead>
          <tr className="border-b border-line text-sm text-muted">
            <th className="py-1 pr-4 font-normal">{h.vorm}</th>
            <th className="py-1 pr-4 font-normal">{h.enkelvoud}</th>
            <th className="py-1 font-normal">{h.meervoud}</th>
          </tr>
        </thead>
        <tbody>
          {h.vormen.map((naam, i) => (
            <tr key={naam} className="border-b border-line last:border-0">
              <td className="py-1 pr-4 text-muted">{naam}</td>
              <td className="py-1 pr-4" lang="hi">
                <Hi v={w.ev[i]!} label={labels.uitspreken} />
              </td>
              <td className="py-1" lang="hi">
                <Hi v={w.mv[i]!} label={labels.uitspreken} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Two columns, a man and a woman: the participles agree with who does it. */
function ManVrouw({ rijen, labels }: { rijen: { wie: string; man: string; vrouw: string; erachter?: string }[]; labels: Labels }) {
  const h = labels.hindi;
  return (
    <table className="w-full text-left" lang="hi">
      <thead>
        <tr className="border-b border-line text-sm text-muted">
          <th className="py-1 pr-4 font-normal" />
          <th className="py-1 pr-4 font-normal">
            {h.man}
          </th>
          <th className="py-1 font-normal">{h.vrouw}</th>
        </tr>
      </thead>
      <tbody>
        {rijen.map((r) => (
          <tr key={r.wie} className="border-b border-line last:border-0">
            <td className="py-1 pr-4 text-muted">{r.wie}</td>
            <td className="py-1 pr-4">
              <Hi v={r.erachter ? `${r.man} ${r.erachter}` : r.man} met={heeftSchrift(r.wie) ? r.wie.split(" / ")[0] : undefined} label={labels.uitspreken} />
            </td>
            <td className="py-1">
              <Hi v={r.erachter ? `${r.vrouw} ${r.erachter}` : r.vrouw} met={heeftSchrift(r.wie) ? r.wie.split(" / ")[0] : undefined} label={labels.uitspreken} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A Hindi verb: usually, going on now, the past, the future and the imperative, for a man and a woman. */
function HindiWerkwoordKaart({ w, labels, beelden }: { w: HindiWerkwoord; labels: Labels; beelden?: LijstBeelden }) {
  const h = labels.hindi;
  // A woman: करती in the plural too when हैं follows (हम करती हैं); करतीं only stands alone.
  const [mEv, mMv, fEv] = w.gewoon;
  const [vmEv, vmMv, vfEv, vfMv] = w.vt;
  const [tkM, tkF] = w.tk;
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-3xl">
            <Zeg tekst={w.w} taal="hi" label={labels.uitspreken} />
          </p>
          {w.rom && (
            <p lang="hi-Latn" className="italic text-muted">
              {w.rom}
            </p>
          )}
          <Betekenis b={w.b} label={labels.pools.betekenis} />
        </div>
        <Beeld woord={w.w} beelden={beelden} />
      </div>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <section>
          <h3 className="eyebrow mb-2">{h.gewoon}</h3>
          <ManVrouw
            labels={labels}
            rijen={[
              { wie: "मैं", man: mEv, vrouw: fEv, erachter: "हूँ" },
              { wie: "तुम", man: mMv, vrouw: fEv, erachter: "हो" },
              { wie: "यह / वह", man: mEv, vrouw: fEv, erachter: "है" },
              { wie: "हम / आप / वे", man: mMv, vrouw: fEv, erachter: "हैं" },
            ]}
          />
        </section>
        <section>
          <h3 className="eyebrow mb-2">{h.bezig}</h3>
          <ManVrouw
            labels={labels}
            rijen={[
              { wie: "मैं", man: `${w.stam} रहा`, vrouw: `${w.stam} रही`, erachter: "हूँ" },
              { wie: "यह / वह", man: `${w.stam} रहा`, vrouw: `${w.stam} रही`, erachter: "है" },
              { wie: "हम / आप / वे", man: `${w.stam} रहे`, vrouw: `${w.stam} रही`, erachter: "हैं" },
            ]}
          />
        </section>
        <section>
          <h3 className="eyebrow mb-2">{h.vt}</h3>
          <ManVrouw
            labels={labels}
            rijen={[
              { wie: h.enkelvoud, man: vmEv, vrouw: vfEv },
              { wie: h.meervoud, man: vmMv, vrouw: vfMv },
            ]}
          />
          <p className="mt-2 text-sm text-muted">{h.ne}</p>
        </section>
        <section>
          <h3 className="eyebrow mb-2">{h.tk}</h3>
          <ManVrouw
            labels={labels}
            rijen={[
              { wie: "मैं", man: tkM[0], vrouw: tkF[0] },
              { wie: "तू / यह / वह", man: tkM[1], vrouw: tkF[1] },
              { wie: "तुम", man: tkM[2], vrouw: tkF[2] },
              { wie: "हम / आप / वे", man: tkM[3], vrouw: tkF[3] },
            ]}
          />
        </section>
        <section>
          <h3 className="eyebrow mb-2">{h.gb}</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt className="text-muted">{h.tegen.tum}</dt>
            <dd lang="hi">
              <Hi v={w.gb[0]} label={labels.uitspreken} />
            </dd>
            <dt className="text-muted">{h.tegen.aap}</dt>
            <dd lang="hi">
              <Hi v={w.gb[1]} label={labels.uitspreken} />
            </dd>
          </dl>
        </section>
      </div>
    </div>
  );
}

/** One line in the suggestions: enough to recognise the word, and often the answer already. */
function regel(t: Treffer): string {
  if (t.soort === "naamwoord") {
    const { hoofd } = lidwoord(t.woord.g);
    return `${hoofd} ${t.woord.w}${t.woord.mv[0] ? ` · de ${t.woord.mv[0]}` : ""}`;
  }
  return `${t.woord.w} · ${t.woord.vt[0]} · ${t.woord.hulp === "zijn" ? "is" : t.woord.hulp === "beide" ? "heeft/is" : "heeft"} ${t.woord.vd}`;
}

function poolseRegel(t: PoolseTreffer): string {
  if (t.soort === "naamwoord") return `${aanwijzend(t.woord.g)} ${t.woord.ev[0] ?? t.woord.mv[0]}${t.woord.b ? ` · ${t.woord.b}` : ""}`;
  return `${t.woord.w}${t.woord.sie ? " się" : ""} · ${t.woord.tt[0]}${t.woord.b ? ` · ${t.woord.b}` : ""}`;
}

function hindiRegel(t: HindiTreffer): string {
  return `${t.woord.w}${t.woord.rom ? ` ${t.woord.rom}` : ""}${t.woord.b ? ` · ${t.woord.b}` : ""}`;
}

/**
 * "Check a word": type a noun or verb of the language taught and see its
 * forms. Dutch: article, plural, the verb's forms. Polish: gender and cases,
 * aspect and forms; Hindi: gender and forms, the tenses, typed in Devanagari
 * or Latin letters. Any form finds its word. The list comes as a prop
 * (prerendered with the page); the searching is done here, in the browser, as
 * you type.
 */
export function Woordzoeker({ lijst, labels, meer }: Props) {
  const [invoer, setInvoer] = useState("");
  const [gekozen, setGekozen] = useState(0);
  const lijstId = useId();
  const taal = lijst.taal;
  const treffers = useMemo(
    () =>
      lijst.taal === "hi"
        ? zoek(lijst, invoer).map((t) => ({ taal: "hi" as const, t, key: `${t.soort}-${t.woord.w}`, regel: hindiRegel(t) }))
        : lijst.taal === "pl"
          ? zoek(lijst, invoer).map((t) => ({ taal: "pl" as const, t, key: `${t.soort}-${t.woord.w}`, regel: poolseRegel(t) }))
          : zoek(lijst, invoer).map((t) => ({ taal: "nl" as const, t, key: `${t.soort}-${t.woord.w}`, regel: regel(t) })),
    [lijst, invoer],
  );
  const kaart = treffers[Math.min(gekozen, treffers.length - 1)];
  const link = kaart && meer?.[kaart.t.soort];
  const zoekWoord = (woord: string) => {
    setInvoer(woord);
    setGekozen(0);
  };

  return (
    <div>
      <label className="block">
        <span className="sr-only">{labels.zoek}</span>
        <input
          type="search"
          value={invoer}
          lang={taal}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={taal === "hi" ? labels.hindi.voorbeeld : taal === "pl" ? labels.pools.voorbeeld : labels.voorbeeld}
          aria-controls={lijstId}
          onChange={(e) => zoekWoord(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setGekozen((g) => Math.min(g + 1, treffers.length - 1));
            if (e.key === "ArrowUp") setGekozen((g) => Math.max(g - 1, 0));
          }}
          className="w-full rounded-md border border-line bg-background px-4 py-3 text-xl focus:border-accent focus:outline-none"
        />
      </label>

      {invoer.trim() && treffers.length === 0 && <p className="mt-4 text-muted">{labels.geen}</p>}

      {treffers.length > 1 && (
        <ul id={lijstId} className="mt-3 flex flex-wrap gap-2" aria-label={labels.suggesties}>
          {treffers.map((x, i) => (
            <li key={x.key}>
              <button
                type="button"
                aria-pressed={i === gekozen}
                onClick={() => setGekozen(i)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${i === gekozen ? "border-accent bg-accent text-background" : "border-line hover:border-accent"}`}
              >
                <Beeld woord={x.t.woord.w} beelden={lijst.beelden} klein />
                {x.regel}
              </button>
            </li>
          ))}
        </ul>
      )}

      {kaart && (
        <section className="mt-6 rounded-md border border-line bg-surface p-5" aria-live="polite">
          <p className="eyebrow mb-2">{kaart.t.soort === "naamwoord" ? labels.naamwoord : labels.werkwoord}</p>
          {kaart.taal === "hi" ? (
            kaart.t.soort === "naamwoord" ? (
              <HindiNaamwoordKaart w={kaart.t.woord} labels={labels} beelden={lijst.beelden} />
            ) : (
              <HindiWerkwoordKaart w={kaart.t.woord} labels={labels} beelden={lijst.beelden} />
            )
          ) : kaart.taal === "pl" ? (
            kaart.t.soort === "naamwoord" ? (
              <PoolsNaamwoordKaart w={kaart.t.woord} labels={labels} beelden={lijst.beelden} />
            ) : (
              <PoolsWerkwoordKaart w={kaart.t.woord} labels={labels} beelden={lijst.beelden} onZoek={zoekWoord} />
            )
          ) : kaart.t.soort === "naamwoord" ? (
            <NaamwoordKaart w={kaart.t.woord} taal={taal} labels={labels} beelden={lijst.beelden} />
          ) : (
            <WerkwoordKaart w={kaart.t.woord} taal={taal} labels={labels} beelden={lijst.beelden} />
          )}
          {link && (
            <p className="mt-4 text-sm">
              <Link href={link.href} className="font-semibold text-accent hover:underline">
                {link.titel} →
              </Link>
            </p>
          )}
        </section>
      )}
    </div>
  );
}
