import Link from "next/link";
import type { ReactNode } from "react";
import { laadCatalogus, laadUpl, opTitel, uplStatus, vanProduct, zoekUpl, type CatalogusProduct, type Grondslag, type UplProduct } from "./diensten-bronnen";
import { BeslistabelView, fromBron, type Beslistabel } from "./beslistabel";
import {
  alleWeergaven,
  beschrijvingVan,
  elementenInDiagram,
  herkomstPerRegel,
  huidigeVerbanden,
  leesConfigFromEnv,
  regelsTekst,
  studioLink,
  StudioLezer,
  verbandProfielen,
  verschilGroepen,
  verschilNaam,
  vindElement,
  VoorstelFout,
  type Herkomst,
  type Profielen,
  type VerschilRegel,
  type Views,
} from "./voorstel";

/**
 * The two pages of the dienstenmodule (Fundament docs/ai-modelvoorstel-uit-pdc.md): choose a
 * PDC-item, and look at a modelvoorstel. For a functional inrichter who does not know Omnium:
 * plain words, what a source does not say is said, nothing is guessed. Read-only.
 */

const A = ({ href, children, extern }: { href: string; children: ReactNode; extern?: boolean }) =>
  extern ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent underline-offset-2 hover:underline">
      {children}
    </a>
  ) : (
    <Link href={href} className="text-accent underline-offset-2 hover:underline">
      {children}
    </Link>
  );

function Blok({ titel, children, uitleg }: { titel: string; children: ReactNode; uitleg?: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{titel}</h2>
      {uitleg ? <p className="mt-1 text-xs text-muted">{uitleg}</p> : null}
      <div className="mt-3 space-y-3 text-sm">{children}</div>
    </section>
  );
}

function Melding({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm">{children}</p>;
}

const zoekHref = (basis: string, p: Record<string, string | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${basis}?${s}` : basis;
};

// ── Page 1: a PDC-item ─────────────────────────────────────────────────────────────────────

export type PdcKiezenProps = {
  /** This page's own address, e.g. "/diensten". */
  basis: string;
  /** Where "look at a modelvoorstel" lives, e.g. "/diensten/voorstel". */
  voorstelHref?: string;
  zoek?: string;
  /** "0" shows all products, else only what a gemeente offers. */
  alleLagen?: boolean;
  /** The chosen product's UPL URI. */
  upl?: string;
  gemeente?: string;
};

const BRON: Record<Grondslag["bron"], string> = {
  wetten: "wetten.overheid.nl",
  eu: "EU-recht (EUR-Lex)",
  bekendmakingen: "officielebekendmakingen.nl",
  anders: "andere bron",
  geen: "",
};

function GrondslagRegel({ g }: { g: Grondslag }) {
  return (
    <li className="border-b border-line/60 pb-3 last:border-0 last:pb-0">
      <div className="font-medium">{g.label || "(zonder omschrijving)"}</div>
      <dl className="mt-1 grid grid-cols-[9rem_1fr] gap-x-3 gap-y-0.5 text-xs">
        <dt className="text-muted">Link</dt>
        <dd>{g.url ? <A href={g.url} extern>{BRON[g.bron]}</A> : <span className="text-muted">De UPL geeft geen link.</span>}</dd>
        {g.bwb ? (
          <>
            <dt className="text-muted">BWB-nummer</dt>
            <dd>{g.bwb}</dd>
          </>
        ) : null}
        {g.artikel ? (
          <>
            <dt className="text-muted">Artikel</dt>
            <dd>{g.artikel}</dd>
          </>
        ) : null}
        <dt className="text-muted">Begrip (IRI)</dt>
        <dd className="break-all">{g.iri ?? <span className="text-muted">—</span>}</dd>
      </dl>
    </li>
  );
}

function ProductKaart({ p }: { p: UplProduct }) {
  const kenmerk = (label: string, waarden: string[]) =>
    waarden.length ? (
      <>
        <dt className="text-muted">{label}</dt>
        <dd>{waarden.join(", ").toLowerCase()}</dd>
      </>
    ) : null;
  return (
    <Blok titel="Gekozen product of dienst">
      <div>
        <div className="text-lg font-semibold">{p.naam}</div>
        <div className="break-all text-xs text-muted">{p.uri}</div>
      </div>
      <dl className="grid grid-cols-[9rem_1fr] gap-x-3 gap-y-0.5 text-sm">
        {kenmerk("Aangeboden door", p.lagen)}
        {kenmerk("Voor", p.doelgroepen)}
        {kenmerk("Soort", p.soorten)}
        {p.dienstenwet ? (
          <>
            <dt className="text-muted">Dienstenwet</dt>
            <dd>valt eronder</dd>
          </>
        ) : null}
        {p.sdg.length ? (
          <>
            <dt className="text-muted">SDG</dt>
            <dd>{p.sdg.join(", ")}</dd>
          </>
        ) : null}
      </dl>
    </Blok>
  );
}

function Grondslagen({ p }: { p: UplProduct }) {
  return (
    <Blok
      titel="Grondslag volgens de UPL"
      uitleg="Wat de landelijke productenlijst als grondslag noemt. Dat is niet altijd alle wetgeving: uitwerkingen in een regeling of verordening ontbreken vaak. Alle grondslagen staan hier in de volgorde van de lijst, met en zonder link. BWB-nummer en artikel staan er alleen als de link ze noemt."
    >
      {p.grondslagen.length ? (
        <ul className="space-y-3">
          {p.grondslagen.map((g, n) => (
            <GrondslagRegel key={n} g={g} />
          ))}
        </ul>
      ) : (
        <p className="text-muted">De UPL noemt voor dit product geen grondslag.</p>
      )}
    </Blok>
  );
}

function CatalogusRegel({ c, status }: { c: CatalogusProduct; status: ReturnType<typeof uplStatus> }) {
  const koppeling =
    status === "verouderd" ? `UPL-naam "${c.upl?.naam}" staat niet meer in de UPL (verouderd)` : status === "geen" ? "geen UPL-koppeling; gevonden op de titel" : undefined;
  return (
    <li className="border-b border-line/60 pb-3 last:border-0 last:pb-0">
      <div className="font-medium">{c.url ? <A href={c.url} extern>{c.titel}</A> : c.titel}</div>
      {c.samenvatting ? <p className="mt-0.5 text-sm">{c.samenvatting}</p> : null}
      <p className="mt-1 text-xs text-muted">
        {[
          c.gemeente,
          c.doelgroepen.length ? `voor ${c.doelgroepen.join(", ")}` : undefined,
          c.onlineAanvragen === "ja" ? "online aan te vragen" : c.onlineAanvragen === "nee" ? "niet online aan te vragen" : undefined,
          c.gewijzigd ? `bijgewerkt ${c.gewijzigd}` : undefined,
          koppeling,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </li>
  );
}

async function GemeenteDeel({ p, gemeente, bekend }: { p: UplProduct; gemeente: string; bekend: ReadonlySet<string> }) {
  let producten: CatalogusProduct[];
  try {
    producten = await laadCatalogus(gemeente);
  } catch (e) {
    return (
      <Blok titel={`Beschrijving van ${gemeente}`}>
        <p className="text-muted">De Samenwerkende Catalogi zijn nu niet bereikbaar ({e instanceof Error ? e.message : "onbekende fout"}).</p>
      </Blok>
    );
  }
  if (!producten.length) {
    return (
      <Blok titel={`Beschrijving van ${gemeente}`}>
        <p className="text-muted">De Samenwerkende Catalogi kennen geen producten van een organisatie met de naam &ldquo;{gemeente}&rdquo;. Controleer de spelling (bijvoorbeeld &ldquo;Utrecht&rdquo;, &ldquo;Den Helder&rdquo;).</p>
      </Blok>
    );
  }
  const precies = vanProduct(producten, p.uri);
  // An outdated UPL name that starts with this product's name (parkeervergunning_bewoners for parkeervergunning).
  const stam = p.naam.toLowerCase();
  const verouderd = producten.filter((c) => uplStatus(c, bekend) === "verouderd" && c.upl!.naam.toLowerCase().startsWith(stam));
  const zonder = opTitel(producten, p.naam);
  return (
    <Blok
      titel={`Beschrijving van ${producten[0]?.gemeente ?? gemeente}`}
      uitleg="Uit de Samenwerkende Catalogi: wat de gemeente zelf over dit product publiceert. Een gemeentebeschrijving noemt geen wet; de grondslag komt uit de UPL hierboven."
    >
      {precies.length ? (
        <ul className="space-y-3">
          {precies.map((c, n) => (
            <CatalogusRegel key={n} c={c} status="actueel" />
          ))}
        </ul>
      ) : (
        <p className="text-muted">
          Geen beschrijving van deze gemeente verwijst naar dit UPL-product ({producten.length} producten bekeken, waarvan {producten.filter((c) => c.upl).length} met een UPL-koppeling).
        </p>
      )}
      {verouderd.length ? (
        <>
          <p className="text-xs text-muted">Met een verouderde UPL-naam die erop lijkt:</p>
          <ul className="space-y-3">
            {verouderd.map((c, n) => (
              <CatalogusRegel key={n} c={c} status="verouderd" />
            ))}
          </ul>
        </>
      ) : null}
      {zonder.length ? (
        <>
          <p className="text-xs text-muted">Zonder UPL-koppeling, met &ldquo;{p.naam}&rdquo; in de titel:</p>
          <ul className="space-y-3">
            {zonder.map((c, n) => (
              <CatalogusRegel key={n} c={c} status="geen" />
            ))}
          </ul>
        </>
      ) : null}
    </Blok>
  );
}

export async function PdcKiezen({ basis, voorstelHref, zoek, alleLagen, upl, gemeente }: PdcKiezenProps) {
  let producten: UplProduct[];
  try {
    producten = await laadUpl();
  } catch (e) {
    return <Melding>De landelijke productenlijst (UPL) is nu niet te laden: {e instanceof Error ? e.message : "onbekende fout"}.</Melding>;
  }
  const term = (zoek ?? "").trim();
  const gekozen = upl ? producten.find((p) => p.uri === upl) : undefined;
  const treffers = term ? zoekUpl(producten, term, { gemeentelijk: !alleLagen, max: 50 }) : [];
  const lagen = alleLagen ? "0" : undefined;
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1>Product of dienst kiezen</h1>
        <p className="max-w-prose text-sm text-muted">
          Kies het product of de dienst waarvoor een e-dienst ingericht moet worden. De keuze komt uit de landelijke lijst van productnamen (UPL); daar staat ook de
          wettelijke grondslag bij. Vul eventueel een gemeente in om haar eigen beschrijving te zien.
        </p>
        <p className="max-w-prose text-xs text-muted">
          Bronnen op deze pagina: de <A href="https://standaarden.overheid.nl/upl" extern>Uniforme Productnamenlijst</A> en de{" "}
          <A href="https://www.overheid.nl/" extern>Samenwerkende Catalogi</A> van overheid.nl, niet het Omnium-register. Ze worden een dag bewaard.
        </p>
      </header>

      <form method="get" action={basis} className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
        <label className="flex min-w-64 flex-1 flex-col gap-1">
          <span className="text-xs text-muted">Zoek in de UPL</span>
          <input name="zoek" defaultValue={term} placeholder="bijvoorbeeld parkeervergunning" className="rounded-md border border-line bg-background px-3 py-2" />
        </label>
        <label className="flex items-center gap-2 pb-2">
          <input type="checkbox" name="lagen" value="0" defaultChecked={alleLagen} />
          <span>ook producten die geen gemeente aanbiedt</span>
        </label>
        {upl ? <input type="hidden" name="upl" value={upl} /> : null}
        {gemeente ? <input type="hidden" name="gemeente" value={gemeente} /> : null}
        <button className="rounded-md bg-accent px-4 py-2 font-medium text-white">Zoeken</button>
      </form>

      {term ? (
        <Blok titel={`Gevonden: ${treffers.length === 50 ? "de eerste 50" : treffers.length}`}>
          {treffers.length ? (
            <ul className="columns-1 gap-6 sm:columns-2">
              {treffers.map((p) => (
                <li key={p.uri} className="break-inside-avoid py-0.5">
                  <A href={zoekHref(basis, { zoek: term, lagen, upl: p.uri, gemeente })}>{p.naam}</A>
                  {p.uri === upl ? <span className="ml-2 text-xs text-muted">(gekozen)</span> : null}
                  <span className="ml-2 text-xs text-muted">{p.grondslagen.length ? `${p.grondslagen.length} grondslag${p.grondslagen.length > 1 ? "en" : ""}` : "geen grondslag"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Niets gevonden{alleLagen ? "" : " bij de gemeentelijke producten"}. Probeer een ander woord{alleLagen ? "" : " of zoek ook in de andere producten"}.</p>
          )}
        </Blok>
      ) : null}

      {upl && !gekozen ? <Melding>Het gekozen product staat niet (meer) in de UPL: {upl}</Melding> : null}

      {gekozen ? (
        <>
          <ProductKaart p={gekozen} />
          <Grondslagen p={gekozen} />
          <form method="get" action={basis} className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
            <input type="hidden" name="upl" value={gekozen.uri} />
            {term ? <input type="hidden" name="zoek" value={term} /> : null}
            {lagen ? <input type="hidden" name="lagen" value={lagen} /> : null}
            <label className="flex min-w-64 flex-1 flex-col gap-1">
              <span className="text-xs text-muted">Gemeente (optioneel)</span>
              <input name="gemeente" defaultValue={gemeente ?? ""} placeholder="bijvoorbeeld Utrecht" className="rounded-md border border-line bg-background px-3 py-2" />
            </label>
            <button className="rounded-md border border-line px-4 py-2 font-medium">Beschrijving tonen</button>
          </form>
          {gemeente?.trim() ? <GemeenteDeel p={gekozen} gemeente={gemeente.trim()} bekend={new Set(producten.map((x) => x.uri))} /> : null}
          <p className="text-sm text-muted">
            Een modelvoorstel laten maken voor dit product komt in een volgende stap.
            {voorstelHref ? (
              <>
                {" "}
                Een bestaand voorstel bekijk je bij <A href={voorstelHref}>Voorstel bekijken</A>.
              </>
            ) : null}
          </p>
        </>
      ) : null}
    </div>
  );
}

// ── Page 2: a modelvoorstel ─────────────────────────────────────────────────────────────────

export type VoorstelProps = {
  /** This page's own address, e.g. "/diensten/voorstel". */
  basis: string;
  /** The site route that serves one diagram as an image: (project, profiel, diagram) → href. */
  diagramHref: (project: string, profiel: string, diagram: string) => string;
  project?: string;
  diagram?: string;
  /** For tests: the reader instead of the one from the environment. */
  lezer?: StudioLezer | null;
};

const STATUS: Record<string, string> = { nieuw: "nieuw", gewijzigd: "gewijzigd", weg: "verwijderd", conflict: "conflict", main: "alleen in het hoofdproject gewijzigd" };

function Verschillen({ titel, uitleg, regels, project, modellen }: { titel: string; uitleg: string; regels: VerschilRegel[]; project: string; modellen: Profielen }) {
  if (!regels.length) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">
        {titel} <span className="font-normal text-muted">({regels.length})</span>
      </h3>
      <p className="text-xs text-muted">{uitleg}</p>
      <table className="w-full table-fixed text-left text-sm">
        <colgroup>
          <col className="w-44" />
          <col />
          <col className="w-56" />
          <col className="w-56" />
        </colgroup>
        <thead className="text-xs text-muted">
          <tr>
            <th className="py-1 pr-3 font-normal">Wat</th>
            <th className="py-1 pr-3 font-normal">Naam</th>
            <th className="py-1 pr-3 font-normal">Soort</th>
            <th className="py-1 font-normal">Wat is gewijzigd</th>
          </tr>
        </thead>
        <tbody>
          {regels.map((r) => (
            <tr key={r.sleutel} className="border-t border-line/60 align-top">
              <td className="py-1.5 pr-3">{STATUS[r.status] ?? r.status}</td>
              <td className="py-1.5 pr-3">
                {r.soort === "kruisverband" ? (
                  verschilNaam(r, modellen)
                ) : (
                  <A href={studioLink({ project, element: r.id })} extern>
                    {verschilNaam(r, modellen)}
                  </A>
                )}
                {(() => {
                  const b = beschrijvingVan(vindElement(modellen, r.profielId, r.id));
                  return b ? <p className="mt-0.5 text-xs text-muted whitespace-pre-line">{b}</p> : null;
                })()}
              </td>
              <td className="py-1.5 pr-3 text-muted">{[r.soort, r.type].filter(Boolean).join(" · ")}</td>
              <td className="py-1.5 text-muted">{[r.velden?.join(", "), regelsTekst(r.regels)].filter(Boolean).join("; ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Where one rule comes from: each linked element (a law article links to its text), or that there is none. */
function HerkomstCel({ herkomst }: { herkomst?: Herkomst[] }) {
  if (!herkomst?.length) return <span className="text-muted italic">geen verwijzing</span>;
  return (
    <ul className="space-y-1">
      {herkomst.map((h) => (
        <li key={`${h.profielId}:${h.elementId}`}>
          {h.url ? <A href={h.url} extern>{h.naam}</A> : h.naam}
          {h.soort !== "komt voort uit" ? <span className="text-xs text-muted"> ({h.soort})</span> : null}
        </li>
      ))}
    </ul>
  );
}

/** Kruisverbanden on rules that are no longer in the table: worth a line, they point at nothing now. */
function losseVerwijzingen(t: Beslistabel, perRegel: Map<string, Herkomst[]> | undefined): string | undefined {
  if (!perRegel) return undefined;
  const ids = new Set(t.rules.map((r) => r.id).filter(Boolean));
  const los = [...perRegel.entries()].filter(([id]) => !ids.has(id));
  if (!los.length) return undefined;
  const n = los.reduce((s, [, h]) => s + h.length, 0);
  return `${n} verwijzing${n > 1 ? "en" : ""} hoort bij een regel die niet meer in de tabel staat: ${[...new Set(los.flatMap(([, h]) => h.map((x) => x.naam)))].join(", ")}.`;
}

function KiesProject({ basis, project }: { basis: string; project?: string }) {
  return (
    <form method="get" action={basis} className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
      <label className="flex min-w-80 flex-1 flex-col gap-1">
        <span className="text-xs text-muted">Branch (project-id uit de Studio)</span>
        <input name="project" defaultValue={project ?? ""} className="rounded-md border border-line bg-background px-3 py-2 font-mono text-xs" />
      </label>
      <button className="rounded-md bg-accent px-4 py-2 font-medium text-white">Tonen</button>
    </form>
  );
}

export async function Voorstel({ basis, diagramHref, project, diagram, lezer }: VoorstelProps) {
  const kop = (
    <header className="space-y-2">
      <h1>Voorstel bekijken</h1>
      <p className="max-w-prose text-sm text-muted">
        Een modelvoorstel staat in een branch: een kopie van het model waarin het voorstel is uitgewerkt. Hier zie je de diagrammen en wat er anders is dan in het
        hoofdproject. Je kunt hier niets wijzigen; samenvoegen met het hoofdproject doet de modelleur in de Studio.
      </p>
    </header>
  );
  const l = lezer === undefined ? (() => {
    const cfg = leesConfigFromEnv();
    return cfg ? new StudioLezer(cfg) : null;
  })() : lezer;
  if (!project) {
    return (
      <div className="space-y-6">
        {kop}
        <KiesProject basis={basis} />
      </div>
    );
  }
  if (!l) {
    return (
      <div className="space-y-6">
        {kop}
        <Melding>Geen toegang: deze site heeft geen leesaccount voor de Studio (OMNIUM_REGISTER_URL met OMNIUM_STUDIO_TOKEN of OMNIUM_REGISTER_TOKEN).</Melding>
      </div>
    );
  }
  const [views, vergelijking, opgeslagen] = await Promise.allSettled([l.views(project), l.vergelijk(project), l.kruisverbanden(project)]);
  const fout = (r: PromiseSettledResult<unknown>) => (r.status === "rejected" ? (r.reason instanceof VoorstelFout || r.reason instanceof Error ? r.reason.message : "onbekende fout") : undefined);
  if (views.status === "rejected") {
    return (
      <div className="space-y-6">
        {kop}
        <KiesProject basis={basis} project={project} />
        <Melding>Dit voorstel is niet te lezen: {fout(views)}</Melding>
      </div>
    );
  }
  const v: Views = views.value;
  // Kruisverbanden (where a rule comes from): the snapshot's, with the branch's own changes on top.
  const verbanden = huidigeVerbanden(opgeslagen.status === "fulfilled" ? opgeslagen.value : [], vergelijking.status === "fulfilled" ? vergelijking.value : undefined);
  // The profiles of the diagrams, the differences and the kruisverbanden, replayed on the server: names, arrows, descriptions, decision tables, links.
  const profielIds = [
    ...new Set(
      [...v.weergaven.map((w) => w.profiel), ...(vergelijking.status === "fulfilled" ? (vergelijking.value.verschillen ?? []).map((x) => x.profielId) : []), ...verbandProfielen(verbanden)].filter(
        (x): x is string => Boolean(x)
      )
    ),
  ];
  const gelezen = await Promise.allSettled(profielIds.map((p) => l.model(project, p)));
  const modellen: Profielen = {};
  gelezen.forEach((r, i) => {
    if (r.status === "fulfilled") modellen[profielIds[i]!] = r.value;
  });
  const modelFout = gelezen.find((r) => r.status === "rejected");
  // The diagrams: the snapshot's and the replayed profiles' (a diagram made since is only in the latter).
  const weergaven = alleWeergaven(v.weergaven, modellen);
  const kort = (id: string) => (id.includes("::") ? id.slice(id.lastIndexOf("::") + 2) : id);
  const gekozen = (diagram ? weergaven.find((w) => w.id === diagram || kort(w.id) === kort(diagram)) : undefined) ?? weergaven[0];
  // Drawn from the replayed model; from the snapshot only when that profile could not be replayed.
  const uitSnapshot = gekozen ? !modellen[gekozen.profiel] : false;
  const inDiagram = gekozen ? elementenInDiagram(modellen[gekozen.profiel], gekozen.id) : [];
  // Decision tables: those drawn in this diagram, and those the proposal adds or changes.
  const tabellen = fromBron({ profielen: modellen });
  const getoond = new Set(inDiagram.map((e) => e.id));
  if (vergelijking.status === "fulfilled") for (const x of vergelijking.value.verschillen ?? []) if (x.status !== "weg" && x.status !== "main") getoond.add(x.id);
  const relevant = tabellen.filter((t) => t.id && getoond.has(t.id));
  const herkomst = herkomstPerRegel(verbanden, modellen);
  const regelTelling = new Map((vergelijking.status === "fulfilled" ? vergelijking.value.verschillen ?? [] : []).filter((x) => x.regels).map((x) => [x.id, x.regels] as const));
  const achter = Math.max(0, (v.laatste_volgnummer ?? 0) - (v.tot_volgnummer ?? 0));
  return (
    <div className="space-y-6">
      {kop}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
        <div>
          <div className="text-lg font-semibold">{v.naam}</div>
          <div className="font-mono text-xs text-muted">{project}</div>
        </div>
        <a href={studioLink({ project })} target="_blank" rel="noopener noreferrer" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white">
          Open in de Studio
        </a>
      </div>
      {uitSnapshot ? (
        <Melding>
          Dit plaatje komt uit de laatst opgeslagen stand, omdat het actuele model niet te lezen was{achter ? `; die stand loopt ${achter} wijziging${achter > 1 ? "en" : ""} achter` : ""}. Bijwerken: open de
          branch in de Studio en deel daar een diagram als plaatje; de Studio slaat dan eerst de stand op.
        </Melding>
      ) : null}

      <Blok titel="Diagrammen">
        {weergaven.length ? (
          <>
            <nav className="flex flex-wrap gap-2 text-sm" aria-label="Diagrammen">
              {weergaven.map((w) => (
                <Link
                  key={`${w.profiel}:${w.id}`}
                  href={zoekHref(basis, { project, diagram: w.id })}
                  title={w.profiel}
                  aria-current={w === gekozen ? "page" : undefined}
                  className={`rounded-md border px-3 py-1 ${w === gekozen ? "border-accent font-medium" : "border-line"}`}
                >
                  {w.naam}
                </Link>
              ))}
            </nav>
            {gekozen ? (
              <figure className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- an SVG from the Studio, through the site's own route */}
                <img src={diagramHref(project, gekozen.profiel, gekozen.id)} alt={`Diagram ${gekozen.naam}`} className="max-w-full rounded-lg border border-line bg-white" />
                <figcaption className="text-xs text-muted">
                  {gekozen.naam} · <A href={studioLink({ project, diagram: gekozen.id })} extern>dit diagram in de Studio</A>
                  {!uitSnapshot && inDiagram.some((e) => e.elementType === "decision" && e.id && herkomst.get(e.id)?.size) ? (
                    <span className="block">
                      Rechts staan de verwijzingen van de regels als kennisbronnen, met een stippellijn naar hun beslissing; tussen haakjes de regels die ernaar verwijzen.
                      Ze zijn alleen hier getekend: in de Studio staan ze niet als element in dit diagram.
                    </span>
                  ) : null}
                </figcaption>
              </figure>
            ) : null}
            {inDiagram.some((e) => beschrijvingVan(e)) ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Beschrijvingen in dit diagram</h3>
                <dl className="space-y-2 text-sm">
                  {inDiagram
                    .filter((e) => beschrijvingVan(e))
                    .map((e) => (
                      <div key={e.id}>
                        <dt className="font-medium">
                          {e.naam || e.id} <span className="font-normal text-muted">{e.elementType || e.type}</span>
                        </dt>
                        <dd className="whitespace-pre-line text-muted">{beschrijvingVan(e)}</dd>
                      </div>
                    ))}
                </dl>
              </div>
            ) : null}
            {modelFout ? <p className="text-xs text-muted">Niet alle onderdelen van het model zijn te lezen: {fout(modelFout)}</p> : null}
          </>
        ) : (
          <p className="text-muted">Deze branch heeft (nog) geen diagrammen.</p>
        )}
      </Blok>

      {relevant.length ? (
        <Blok
          titel="Beslistabellen"
          uitleg="De regels van de beslissingen in dit diagram en van de beslissingen die het voorstel toevoegt of wijzigt, zoals ze nu in de branch staan. Per regel staat waar hij vandaan komt, bijvoorbeeld een wetsartikel. Het verschil met het hoofdproject telt hoeveel regels nieuw, gewijzigd of weg zijn, maar zegt niet welke."
        >
          {relevant.map((t) => {
            const b = beschrijvingVan(vindElement(modellen, null, t.id!));
            const telling = regelsTekst(regelTelling.get(t.id!));
            const perRegel = herkomst.get(t.id!);
            const los = losseVerwijzingen(t, perRegel);
            return (
              <div key={t.id} className="space-y-2 border-b border-line/60 pb-4 last:border-0 last:pb-0">
                <BeslistabelView tabel={t} href={studioLink({ project, element: t.id })} extra={{ kop: "Komt voort uit", cel: (r) => <HerkomstCel herkomst={r.id ? perRegel?.get(r.id) : undefined} /> }} />
                {telling ? <p className="text-xs text-muted">Ten opzichte van het hoofdproject: {telling}.</p> : null}
                {los ? <p className="text-xs text-muted">{los}</p> : null}
                {b ? <p className="whitespace-pre-line text-xs text-muted">{b}</p> : null}
              </div>
            );
          })}
          {opgeslagen.status === "rejected" ? <p className="text-xs text-muted">Verwijzingen die de branch van het hoofdproject meekreeg, zijn niet te lezen: {fout(opgeslagen)} Alleen die van het voorstel zelf staan erbij.</p> : null}
        </Blok>
      ) : null}

      <Blok titel="Verschillen met het hoofdproject">
        {vergelijking.status === "rejected" ? (
          <p className="text-muted">De verschillen zijn niet op te halen: {fout(vergelijking)}</p>
        ) : (
          (() => {
            const g = verschilGroepen(vergelijking.value);
            const t = g.telling;
            const leeg = !g.inMap.length && !g.buitenMap.length && !g.opMain.length;
            return (
              <>
                <p className="text-sm">
                  {["nieuw", "gewijzigd", "weg", "conflict"]
                    .map((k) => `${t[k] ?? 0} ${STATUS[k]}`)
                    .join(" · ")}
                </p>
                {leeg ? <p className="text-muted">Geen verschillen met het hoofdproject.</p> : null}
                <Verschillen titel="In het voorstel" uitleg="Wat het voorstel toevoegt, wijzigt of weghaalt in zijn eigen deel van het model." regels={g.inMap} project={project} modellen={modellen} />
                <Verschillen
                  titel="Buiten het eigen deel"
                  uitleg="Wijzigingen buiten het deel van het model waarvoor de branch is gemaakt. Bij samenvoegen vraagt de Studio daar een aparte keuze voor."
                  regels={g.buitenMap}
                  project={project} modellen={modellen}
                />
                <Verschillen
                  titel="Alleen in het hoofdproject gewijzigd"
                  uitleg="Het hoofdproject is sinds het afsplitsen veranderd; dat komt mee als de branch wordt bijgewerkt."
                  regels={g.opMain}
                  project={project} modellen={modellen}
                />
              </>
            );
          })()
        )}
      </Blok>
    </div>
  );
}
