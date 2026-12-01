import Link from "next/link";
import type { ReactNode } from "react";
import { WidgetFrame, type WidgetContext, type WidgetViewers } from "@imprint/runtime-admin";
import { registerProblem } from "./client";
import { inrichtingOf, isOmniumSubject } from "./context";
import { own, REF_FIELDS, RELATION_TARGET, type Inrichting, type Pad } from "./inrichting";
import { currentHubs, currentVersion, display, ge, geRows, humanize, refId, relation, TECHNICAL, type FullRecord, type Version } from "./register";
import { sanitizeSvg } from "@imprint/widgets-standard/svg-sanitize";
import { JsonTree, parseJsonish } from "./json-tree";
import { ResizableTable } from "./resizable-table";
import { OpenFormulier, type Trace } from "./formulier";
import { OmniumBeslistabelConfig, OmniumDetailConfig, OmniumDienstoverzichtConfig, OmniumFormulierConfig, OmniumLijstConfig, OmniumTekeningConfig } from "./schemas";
import { dienstOverzicht } from "./dienst-overzicht";
import { BeslistabelView, fromBron, fromXml } from "./beslistabel";

/**
 * The viewers of omnium-lijst and omnium-detail (server components). They read
 * the register through the request's `Inrichting` (context.ts), never the
 * site's ContentStore: the register is the source, Imprint only shows it.
 * Without lijst-/weergavedefinities in the register (none yet, 5-11-2026)
 * they fall back to an automatic view: per type a few key columns, and in
 * the detail every gegevenselement and relation as the record holds it.
 */

type Cell = ReactNode;
type Column = { label: string; cell: (r: FullRecord, i: Inrichting) => Cell | Promise<Cell> };

const text = (v: unknown) => display(v) || "—";
const titleLink = (pad: Pad): Column => ({
  label: "Naam",
  cell: async (r, i) => {
    const [href, title] = await Promise.all([i.href(pad, r), i.title(pad, r)]);
    return href ? <Link href={href} className="font-medium underline-offset-2 hover:underline">{title}</Link> : title;
  },
});

/** The automatic columns per type. */
const COLUMNS: Record<Pad, Column[]> = {
  componenten: [
    titleLink("componenten"),
    { label: "Technische naam", cell: (r) => <code>{text(ge(r, "component_namen")?.naam)}</code> },
    { label: "Leverancier", cell: (r) => text(ge(r, "component_namen")?.leverancier) },
    { label: "Laag", cell: (r) => text(ge(r, "component_lagen")?.laag) },
    { label: "Draait", cell: async (r, i) => text(draait(await i.draaitVan(r))) },
  ],
  ediensten: [
    titleLink("ediensten"),
    { label: "Eigenaar", cell: (r) => text(ge(r, "edienst_namen")?.eigenaar) },
    { label: "Omschrijving", cell: (r) => text(ge(r, "edienst_namen")?.omschrijving) },
  ],
  edienstversies: [
    { ...titleLink("edienstversies"), label: "Versie" },
    { label: "Status", cell: (r) => text(ge(r, "edienstversie_statussen")?.status) },
    { label: "Bronmodel", cell: (r) => text(ge(r, "edienstversie_nummers")?.bronmodelVersie) },
  ],
  artefacten: [
    titleLink("artefacten"),
    { label: "Soort", cell: async (r, i) => text(await i.soortcode(r)) },
    { label: "Component", cell: async (r, i) => text(i.componentNaam(await i.componentOfArtefact(r))) },
    { label: "Versie", cell: (r) => text(ge(r, "artefact_identificaties")?.versienummer) },
    {
      label: "Live",
      cell: async (r, i) => {
        const live = await i.liveUrl(r).catch(() => undefined);
        return live ? <a href={live} className="underline-offset-2 hover:underline" rel="noopener noreferrer" target="_blank">openen</a> : "";
      },
    },
  ],
  uitrollen: [
    { ...titleLink("uitrollen"), label: "Gestart" },
    { label: "Status", cell: (r) => text(ge(r, "uitrol_verlopen")?.status) },
    { label: "Door", cell: (r) => text(ge(r, "uitrol_verlopen")?.uitgevoerdDoor) },
  ],
  component_versies: [
    { label: "Versie", cell: (r, i) => text(i.versienummerVan(r)) },
    { label: "Image", cell: (r) => text(ge(r, "componentversie_nummers")?.imageReferentie) },
    { label: "Uitgebracht", cell: (r) => text(ge(r, "componentversie_nummers")?.uitgebrachtOp) },
    {
      label: "Draait op",
      cell: async (r, i) =>
        (await i.omgevingenVan(r)).length ? (
          <ul>
            {await Promise.all(
              (await i.omgevingenVan(r)).map(async (o, n) => (
                <li key={n}>
                  {await i.title("omgevingen", o.omgeving)}
                  {o.apiRoot && (
                    <>
                      {" "}
                      <a href={o.apiRoot} className="text-muted underline-offset-2 hover:underline" rel="noopener noreferrer" target="_blank">
                        {o.apiRoot}
                      </a>
                    </>
                  )}
                </li>
              ))
            )}
          </ul>
        ) : (
          ""
        ),
    },
  ],
  omgevingen: [
    titleLink("omgevingen"),
    { label: "Soort", cell: (r) => text(ge(r, "omgeving_namen")?.soort) },
    { label: "Basis-URL", cell: (r) => text(ge(r, "omgeving_namen")?.basisUrl) },
  ],
  artefactsoorten: [
    titleLink("artefactsoorten"),
    { label: "Omschrijving", cell: (r) => text(ge(r, "artefactsoort_gegevens")?.omschrijving) },
  ],
  artefactformaten: [
    titleLink("artefactformaten"),
    { label: "Mediatype", cell: (r) => text(ge(r, "artefactformaat_gegevens")?.mediatype) },
  ],
  koppelingen: [
    titleLink("koppelingen"),
    { label: "Status", cell: (r) => text(ge(r, "koppeling_verlopen")?.status) },
    { label: "Doel-API", cell: (r) => text(geRows(r, "koppeling_doelcomponenten")[0]?.apiPad) },
  ],
  transformaties: [
    titleLink("transformaties"),
    { label: "Identifier", cell: (r) => <code>{text(ge(r, "transformatie_namen")?.identifier)}</code> },
    { label: "Bronsoort", cell: (r) => text(geRows(r, "transformatie_bronnen").map((b) => b.bronSoort).join(", ")) },
  ],
  transformatieversies: [
    { label: "Versie", cell: (r) => text(ge(r, "transformatieversie_nummers")?.versienummer) },
    { label: "Code", cell: (r) => text(ge(r, "transformatieversie_codes")?.vorm) },
    { label: "Status", cell: (r) => text(ge(r, "transformatieversie_verlopen")?.status) },
  ],
};

/** A source: name, kind, and links to its drawings. */
const BRON_COLUMNS: Column[] = [
  titleLink("artefacten"),
  { label: "Soort", cell: async (r, i) => text(await i.soortcode(r)) },
  {
    label: "Tekeningen",
    cell: async (r, i) => {
      const tekeningen = await i.weergavenVan(r);
      if (!tekeningen.length) return <span className="text-muted">—</span>;
      const links = await Promise.all(
        tekeningen.map(async (t) => ({ href: await i.href("artefacten", t), title: await i.title("artefacten", t) }))
      );
      return (
        <ul className="space-y-0.5">
          {links.map((l, n) => (
            <li key={n}>{l.href ? <Link href={l.href} className="underline-offset-2 hover:underline">{l.title}</Link> : l.title}</li>
          ))}
        </ul>
      );
    },
  },
];

/** "1.31.0 (cg-test)", per omgeving. */
const draait = (d: { omgeving: string; versie?: string }[]) => d.map((x) => `${x.versie ?? "?"} (${x.omgeving})`).join(", ");

/** A row of cells, or a heading row that opens a group (`{ group }`). */
type Row = Cell[] | { group: ReactNode };

/** The chain from form to case handling: the order of the component blocks. */
const COMPONENT_ORDER = ["openforms", "openformulieren", "openobject", "openzaak", "gzac"];
/** Within a block: what a reader looks for first. */
const SOORT_ORDER = ["formulier", "objecttype", "zaaktype", "bpmn", "dmn"];
const rank = (list: string[], v: string | undefined) => {
  const n = v ? list.indexOf(v) : -1;
  return n < 0 ? list.length : n;
};

function Table({ head, rows }: { head: string[]; rows: Row[] }) {
  return (
    <div className="overflow-x-auto">
      <ResizableTable className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left text-muted">
            {head.map((h) => (
              <th key={h} className="py-2 pr-4 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, n) =>
            Array.isArray(row) ? (
              <tr key={n} className="border-b border-line/60 align-top">
                {row.map((cell, m) => (
                  <td key={m} className="py-2 pr-4">
                    {cell}
                  </td>
                ))}
              </tr>
            ) : (
              <tr key={n} className="border-b border-line">
                <th colSpan={head.length} scope="colgroup" className="bg-surface px-2 pb-1 pt-4 text-left font-semibold">
                  {row.group}
                </th>
              </tr>
            )
          )}
        </tbody>
      </ResizableTable>
    </div>
  );
}

const Note = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted">{children}</p>;

/** Rows of field values (a meervoudig GE, or a relation's own fields), the field names as head. */
function fieldTable(rows: Version[], lead?: { label: string; cells: Cell[] }) {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r).filter((k) => !TECHNICAL.has(k) && !k.endsWith("_id"))))];
  return (
    <Table
      head={[...(lead ? [lead.label] : []), ...keys.map(humanize)]}
      rows={rows.map((r, n) => [...(lead ? [lead.cells[n]] : []), ...keys.map((k) => <Value key={k} name={k} value={r[k]} />)])}
    />
  );
}

/** One value; URLs as links, long text (a payload) folded. */
function Value({ name, value }: { name: string; value: unknown }) {
  const s = display(value);
  if (!s) return <span className="text-muted">—</span>;
  if (/^https?:\/\/\S+$/.test(s)) {
    return (
      <a href={s} className="break-all underline-offset-2 hover:underline" rel="noopener noreferrer">
        {s}
      </a>
    );
  }
  // JSON (a payload, a nested value): as a tree, folded.
  const json = value && typeof value === "object" ? value : s.length > 160 ? parseJsonish(s) : undefined;
  if (json) {
    return (
      <details>
        <summary className="cursor-pointer text-muted">
          {humanize(name)} (JSON, {s.length} tekens)
        </summary>
        <div className="mt-2">
          <JsonTree value={json} />
        </div>
      </details>
    );
  }
  if (s.length > 160) {
    return (
      <details>
        <summary className="cursor-pointer text-muted">{humanize(name)} ({s.length} tekens)</summary>
        <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs">{s}</pre>
      </details>
    );
  }
  return <span className="break-words">{s}</span>;
}

/** A row with its `$ref` fields (soort, formaat) shown as the code of the item they point to. */
async function withRefs(i: Inrichting, row: Version): Promise<Version> {
  const out: Version = { ...row };
  for (const [field, pad] of Object.entries(REF_FIELDS)) {
    const id = refId(row[field]);
    if (id === undefined) continue;
    const item = await i.byId(pad, id).catch(() => undefined);
    if (item) out[field] = await i.title(pad, item);
  }
  return out;
}

async function relationLinks(i: Inrichting, owner: Pad, record: FullRecord, key: string) {
  const target = RELATION_TARGET[key];
  const links = relation(record, key, own(owner));
  return Promise.all(
    links.map(async (l) => {
      const r = target ? await i.byId(target, l.id) : undefined;
      const label = r && target ? await i.title(target, r) : (l.weergavenaam ?? `#${l.id}`);
      const href = r && target ? await i.href(target, r) : undefined;
      return { link: l, cell: href ? <Link href={href} className="underline-offset-2 hover:underline">{label}</Link> : label };
    })
  );
}

export async function OmniumLijst({ config: raw, subject, ctx: _ctx }: { config: unknown; subject?: unknown; ctx: WidgetContext }) {
  const config = OmniumLijstConfig.parse(raw ?? {});
  const i = inrichtingOf(subject);
  if (!i) return <WidgetFrame title={config.title}><Note>Deze site heeft geen register (OMNIUM_REGISTER_URL).</Note></WidgetFrame>;
  const on = isOmniumSubject(subject) ? subject : undefined;
  try {
    let body: ReactNode;
    if (config.pad) {
      let records = await i.list(config.pad);
      if (config.koppeling) {
        if (!on) return <WidgetFrame title={config.title}><Note>De koppeling “{config.koppeling}” werkt alleen op een inrichtingspagina.</Note></WidgetFrame>;
        records = records.filter((r) => relation(r, config.koppeling, own(config.pad!)).some((l) => l.id === on.record.id));
      }
      if (config.richting && config.pad === "artefacten") {
        const keep = await Promise.all(records.map(async (r) => (await i.richting(r)) === config.richting));
        records = records.filter((_, n) => keep[n]);
      }
      const titled = await Promise.all(records.map(async (r) => ({ r, t: await i.title(config.pad!, r) })));
      titled.sort((a, b) => a.t.localeCompare(b.t, "nl"));
      // Uitrollen: newest first (Mark 10-11-2026), by start time.
      if (config.pad === "uitrollen") titled.sort((a, b) => (i.gestartOp(b.r) ?? "").localeCompare(i.gestartOp(a.r) ?? ""));
      const cols = config.pad === "artefacten" && config.richting === "bron" ? BRON_COLUMNS : COLUMNS[config.pad];
      if (config.pad === "artefacten" && config.groepeer === "component" && titled.length) {
        const keyed = await Promise.all(
          titled.map(async ({ r, t }) => {
            const comp = await i.componentOfArtefact(r);
            return { r, t, code: i.componentNaam(comp), comp, soort: await i.soortcode(r) };
          })
        );
        keyed.sort(
          (a, b) =>
            rank(COMPONENT_ORDER, a.code) - rank(COMPONENT_ORDER, b.code) ||
            (a.code ?? "~").localeCompare(b.code ?? "~") ||
            rank(SOORT_ORDER, a.soort) - rank(SOORT_ORDER, b.soort) ||
            (a.soort ?? "").localeCompare(b.soort ?? "") ||
            a.t.localeCompare(b.t, "nl")
        );
        const rows: Row[] = [];
        let last: string | undefined | null = null;
        for (const k of keyed) {
          if (k.code !== last) {
            last = k.code;
            const href = k.comp && (await i.href("componenten", k.comp));
            const label = k.comp ? await i.title("componenten", k.comp) : "Zonder component";
            const runs = k.comp ? draait(await i.draaitVan(k.comp)) : "";
            rows.push({
              group: (
                <>
                  {href ? <Link href={href} className="underline-offset-2 hover:underline">{label}</Link> : label}
                  {runs && <span className="ml-2 font-normal text-muted">{runs}</span>}
                </>
              ),
            });
          }
          rows.push(await Promise.all(cols.map((c) => c.cell(k.r, i))));
        }
        body = <Table head={cols.map((c) => c.label)} rows={rows} />;
        return config.title ? <WidgetFrame title={config.title}>{body}</WidgetFrame> : <section>{body}</section>;
      }
      const rows = await Promise.all(titled.map(({ r }) => Promise.all(cols.map((c) => c.cell(r, i)))));
      body = rows.length ? <Table head={cols.map((c) => c.label)} rows={rows} /> : <Note>{config.leeg}</Note>;
    } else if (config.veld) {
      if (!on) return <WidgetFrame title={config.title}><Note>“{config.veld}” is een lijst binnen een record: zet de widget op een inrichtingstemplate.</Note></WidgetFrame>;
      const links = RELATION_TARGET[config.veld] ? await relationLinks(i, on.pad, on.record, config.veld) : [];
      if (links.length) {
        body = links.length
          ? fieldTable(links.map((l) => l.link.velden), { label: "Naar", cells: links.map((l) => l.cell) })
          : <Note>{config.leeg}</Note>;
      } else {
        const rows = geRows(on.record, config.veld);
        if (rows.length && config.veld === "artefact_traceregels" && on.pad === "artefacten") {
          const link = await i.elementLink(on.record);
          const cells = rows.map((r) => {
            const href = link(r);
            return href ? <Link href={href} className="underline-offset-2 hover:underline">bekijk</Link> : "";
          });
          body = cells.some(Boolean) ? fieldTable(rows, { label: "In de tekening", cells }) : fieldTable(rows);
        } else {
          body = rows.length ? fieldTable(rows) : <Note>{config.leeg}</Note>;
        }
      }
    } else {
      body = <Note>Kies een type (pad) of een lijst binnen het record (veld).</Note>;
    }
    return config.title ? <WidgetFrame title={config.title}>{body}</WidgetFrame> : <section>{body}</section>;
  } catch (err) {
    return <WidgetFrame title={config.title}><Note>{registerProblem(err)}</Note></WidgetFrame>;
  }
}

export async function OmniumDetail({ config: raw, subject }: { config: unknown; subject?: unknown; ctx: WidgetContext }) {
  const config = OmniumDetailConfig.parse(raw ?? {});
  if (!isOmniumSubject(subject)) {
    return <WidgetFrame title={config.title}><Note>Deze widget toont het record van een inrichtingspagina; zet hem op een template (_view/omnium-…).</Note></WidgetFrame>;
  }
  const i = inrichtingOf(subject)!;
  const hidden = new Set(config.verberg.split(",").map((s) => s.trim()).filter(Boolean));
  const keys = Object.keys(subject.record).filter((k) => !hidden.has(k) && Array.isArray(subject.record[k]) && !TECHNICAL.has(k));
  try {
    const sections = await Promise.all(
      keys.map(async (key) => {
        let body: ReactNode;
        // A known relation shows as links; when it has none (or is still a GE in an older schema), as data.
        const links = RELATION_TARGET[key] ? await relationLinks(i, subject.pad, subject.record, key) : [];
        if (links.length) {
          const withFields = links.some((l) => Object.keys(l.link.velden).length > 0);
          body = withFields ? (
            fieldTable(links.map((l) => l.link.velden), { label: "Naar", cells: links.map((l) => l.cell) })
          ) : (
            <ul className="flex flex-wrap gap-x-4 gap-y-1">{links.map((l, n) => <li key={n}>{l.cell}</li>)}</ul>
          );
        } else {
          const hubs = currentHubs(subject.record, key);
          const rows = await Promise.all(hubs.map(currentVersion).filter((v): v is Version => v !== undefined).map((v) => withRefs(i, v)));
          if (!rows.length) return null;
          body =
            rows.length > 1 ? (
              fieldTable(rows)
            ) : (
              <dl className="grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-6 gap-y-1 text-sm">
                {Object.entries(rows[0]!)
                  .filter(([k]) => !TECHNICAL.has(k) && !k.endsWith("_id"))
                  .map(([k, v]) => [
                    <dt key={`${k}-t`} className="text-muted">{humanize(k)}</dt>,
                    <dd key={`${k}-d`}><Value name={k} value={v} /></dd>,
                  ])}
              </dl>
            );
        }
        return (
          <section key={key}>
            <h3 className="mb-2 text-sm font-semibold">{humanize(key)}</h3>
            {body}
          </section>
        );
      })
    );
    return (
      <WidgetFrame title={config.title}>
        <div className="space-y-6">{sections}</div>
      </WidgetFrame>
    );
  } catch (err) {
    return <WidgetFrame title={config.title}><Note>{registerProblem(err)}</Note></WidgetFrame>;
  }
}

/** An element id as the render service writes it; anything else is never put in a style rule. */
const ELEMENT_ID = /^[\w:.-]{1,200}$/;

/**
 * Zoom in on one element: the render service places every element as
 * `<g transform="translate(x y)" data-element-id="…">` at the top level, with
 * its box as the first `<rect>`. The viewBox becomes that box with room around
 * it, so the element is readable even in a drawing ten thousand units wide.
 */
function zoomTo(svg: string, id: string): string {
  const tag = new RegExp(`<g\\b[^>]*data-element-id="${id.replace(/[.]/g, "\\.")}"[^>]*>`).exec(svg);
  const at = tag && /translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)\s*\)/.exec(tag[0]);
  if (!tag || !at) return svg;
  const after = svg.slice(tag.index + tag[0].length, tag.index + tag[0].length + 400);
  const box = /^<rect\b[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/.exec(after);
  const [x, y] = [Number(at[1]), Number(at[2])];
  const [w, h] = box ? [Number(box[1]), Number(box[2])] : [60, 60];
  const pad = Math.max(w, h, 200) * 1.5;
  const view = `${x - pad} ${y - pad * 0.6} ${w + 2 * pad} ${h + 1.2 * pad}`;
  return svg.replace(/(<svg\b[^>]*?\bviewBox=")[^"]*(")/, `$1${view}$2`);
}

/**
 * A yellow bar behind one field of the lit element: the `<text data-dc-veld>`
 * whose text is `veld`, inside that element's group. The bar is a `<rect>` we
 * write ourselves (numbers from the drawing), put just before the text.
 */
export function markField(svg: string, id: string, veld: string): string {
  const start = svg.indexOf(`data-element-id="${id}"`);
  if (start < 0) return svg;
  const box = /<rect\b[^>]*\swidth="([\d.]+)"/.exec(svg.slice(start, start + 400));
  const re = /<text\b([^>]*\bdata-dc-veld="[^"]*"[^>]*)>([^<]*)<\/text>/g;
  // Only within this element: up to the next drawn element.
  const next = svg.indexOf("data-element-id=", start + 20);
  const end = next < 0 ? svg.length : next;
  re.lastIndex = start;
  for (let m = re.exec(svg); m && m.index < end; m = re.exec(svg)) {
    if (m[2]!.trim() !== veld) continue;
    const y = Number(/\by="(-?[\d.]+)"/.exec(m[1]!)?.[1]);
    const size = Number(/\bfont-size="([\d.]+)"/.exec(m[1]!)?.[1] ?? 11);
    if (!Number.isFinite(y)) return svg;
    const width = box ? Number(box[1]) - 4 : 200;
    const bar = `<rect class="omnium-veld" x="3" y="${y - size - 1}" width="${width}" height="${size + 6}" rx="3" fill="#fde047"/>`;
    return svg.slice(0, m.index) + bar + svg.slice(m.index);
  }
  return svg;
}

/** One drawing from the register, sanitised (allow-list) before it goes inline; `element` is lit up and zoomed to, the rest dimmed. */
function Svg({ payload, element, veld }: { payload: unknown; element?: string; veld?: string }) {
  const clean = typeof payload === "string" ? sanitizeSvg(payload) : null;
  if (!clean) return <Note>Deze tekening is geen SVG die veilig getoond kan worden.</Note>;
  const lit = element && ELEMENT_ID.test(element) && clean.includes(`data-element-id="${element}"`) ? element : undefined;
  let svg = lit ? zoomTo(clean, lit) : clean;
  if (lit && veld && ELEMENT_ID.test(veld)) svg = markField(svg, lit, veld);
  const on = `[data-element-id="${lit}"]`;
  const shapes = ["rect", "circle", "ellipse", "polygon", "path"].map((s) => `.omnium-svg ${on} ${s}:not(.omnium-veld)`).join(", ");
  return (
    <>
      {lit && (
        <style>{`${shapes} { stroke: #e11d48 !important; stroke-width: 4px !important; }
.omnium-svg ${on} > rect:first-of-type { fill: #fff1c2 !important; }
.omnium-svg [data-element-id]:not(${on}):not(:has(${on})) { opacity: .3; }
.omnium-svg ${on} [data-element-id] { opacity: 1; }`}</style>
      )}
      <div
        className="omnium-svg overflow-auto rounded-lg border border-line bg-white p-2 [&_svg]:h-auto [&_svg]:max-w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </>
  );
}

export async function OmniumTekening({ config: raw, subject }: { config: unknown; subject?: unknown; ctx: WidgetContext }) {
  const config = OmniumTekeningConfig.parse(raw ?? {});
  if (!isOmniumSubject(subject) || subject.pad !== "artefacten") {
    return <WidgetFrame title={config.title}><Note>Deze widget toont de tekeningen van een artefact; zet hem op de template _view/omnium-artefacten.</Note></WidgetFrame>;
  }
  const i = inrichtingOf(subject)!;
  try {
    const richting = await i.richting(subject.record);
    const tekeningen = richting === "weergave" ? [subject.record] : await i.weergavenVan(subject.record);
    if (!tekeningen.length) return null;
    const items = await Promise.all(
      tekeningen.map(async (t) => ({
        title: await i.title("artefacten", t),
        href: t === subject.record ? undefined : await i.href("artefacten", t),
        payload: ge(t, "artefact_inhouden")?.payload,
        versie: ge(t, "artefact_herkomsten")?.regelsetVersie,
      }))
    );
    return (
      <WidgetFrame title={config.title}>
        <div className="space-y-6">
          {items.map((t, n) => (
            <figure key={n} className="space-y-2">
              {t.href ? (
                <figcaption className="text-sm font-semibold">
                  <Link href={t.href} className="underline-offset-2 hover:underline">{t.title}</Link>
                </figcaption>
              ) : null}
              <Svg payload={t.payload} element={subject.element} veld={subject.veld} />
              {subject.element && t.payload && !String(t.payload).includes(`data-element-id="${subject.element}"`) ? (
                <p className="text-xs text-muted">“{subject.element}” staat niet in deze tekening.</p>
              ) : subject.element ? (
                <p className="text-xs text-muted">
                  Uitgelicht en ingezoomd: {subject.element}
                  {subject.veld ? `, veld ${subject.veld}` : ""} ·{" "}
                  <Link href={subject.href} className="underline-offset-2 hover:underline">
                    hele tekening
                  </Link>
                </p>
              ) : null}
              {t.versie ? <p className="text-xs text-muted">Getekend door render {display(t.versie)}</p> : null}
            </figure>
          ))}
        </div>
      </WidgetFrame>
    );
  } catch (err) {
    return <WidgetFrame title={config.title}><Note>{registerProblem(err)}</Note></WidgetFrame>;
  }
}

/** The decision tables of a DMN artefact: from the source (dmn-bron, JSON) or the result (dmn, XML). */
export async function OmniumBeslistabel({ config: raw, subject }: { config: unknown; subject?: unknown; ctx: WidgetContext }) {
  const config = OmniumBeslistabelConfig.parse(raw ?? {});
  if (!isOmniumSubject(subject) || subject.pad !== "artefacten") {
    return <WidgetFrame title={config.title}><Note>Deze widget toont een DMN-artefact; zet hem op de template _view/omnium-artefacten.</Note></WidgetFrame>;
  }
  const i = inrichtingOf(subject)!;
  try {
    const soort = await i.soortcode(subject.record);
    if (soort !== "dmn" && soort !== "dmn-bron") return null;
    const payload = ge(subject.record, "artefact_inhouden")?.payload;
    const text = typeof payload === "string" ? payload : payload === undefined ? "" : JSON.stringify(payload);
    const tabellen = text.trimStart().startsWith("<") ? fromXml(text) : fromBron(parseJsonish(text));
    if (!tabellen.length) return null;
    return (
      <WidgetFrame title={config.title}>
        <div className="space-y-8">
          {tabellen.map((t, n) => (
            <BeslistabelView key={n} tabel={t} />
          ))}
        </div>
      </WidgetFrame>
    );
  } catch (err) {
    return <WidgetFrame title={config.title}><Note>{registerProblem(err)}</Note></WidgetFrame>;
  }
}

export async function OmniumFormulier({ config: raw, subject }: { config: unknown; subject?: unknown; ctx: WidgetContext }) {
  const config = OmniumFormulierConfig.parse(raw ?? {});
  if (!isOmniumSubject(subject) || subject.pad !== "artefacten") {
    return <WidgetFrame title={config.title}><Note>Deze widget toont een formulier-artefact; zet hem op de template _view/omnium-artefacten.</Note></WidgetFrame>;
  }
  const i = inrichtingOf(subject)!;
  try {
    if ((await i.soortcode(subject.record)) !== "formulier") return null;
    const raw = ge(subject.record, "artefact_inhouden")?.payload;
    const payload = typeof raw === "string" ? parseJsonish(raw) : raw;
    const finder = await i.elementFinder(subject.record);
    const used = new Map<number, number>(); // drawing index in the finder → index in the window
    const traces = new Map<string, Trace>(
      geRows(subject.record, "artefact_traceregels").map((t) => {
        const at = finder.find(t);
        if (at && !used.has(at.d)) used.set(at.d, used.size);
        return [
          String(t.doelPad ?? ""),
          {
            bronGE: t.bronGE as string | undefined,
            regel: t.regel as string | undefined,
            href: at?.href,
            at: at && { d: used.get(at.d)!, id: at.id, veld: at.veld },
          },
        ];
      })
    );
    // Only the drawings a field points into go in the page, sanitised like everywhere else.
    const drawings = await Promise.all(
      [...used.keys()].map(async (d) => ({
        title: await i.title("artefacten", finder.drawings[d]!.record),
        href: finder.drawings[d]!.href,
        svg: sanitizeSvg(finder.drawings[d]!.svg) ?? "",
      }))
    );
    return (
      <WidgetFrame title={config.title}>
        <OpenFormulier payload={payload} traces={traces} drawings={drawings} />
      </WidgetFrame>
    );
  } catch (err) {
    return <WidgetFrame title={config.title}><Note>{registerProblem(err)}</Note></WidgetFrame>;
  }
}

const dag = (iso: string | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("-") : undefined);

/**
 * E-diensten × omgevingen (inrichtingsatlas, fase 1): per cell the latest
 * uitrol in the register. Status is always text; an empty cell says "niet
 * uitgerold", which is not an error.
 */
export async function OmniumDienstoverzicht({ config: raw, subject }: { config: unknown; subject?: unknown; ctx: WidgetContext }) {
  const config = OmniumDienstoverzichtConfig.parse(raw ?? {});
  const i = inrichtingOf(subject);
  if (!i) return <WidgetFrame title={config.title}><Note>Deze site heeft geen register (OMNIUM_REGISTER_URL).</Note></WidgetFrame>;
  try {
    const o = await dienstOverzicht(i);
    if (!o.rijen.length) return <WidgetFrame title={config.title}><Note>Het register kent nog geen e-diensten.</Note></WidgetFrame>;
    if (!o.omgevingen.length) return <WidgetFrame title={config.title}><Note>Het register kent nog geen omgevingen.</Note></WidgetFrame>;
    return (
      <WidgetFrame title={config.title}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th scope="col" className="py-2 pr-4 font-medium">E-dienst</th>
                {o.omgevingen.map((om) => (
                  <th key={om.id} scope="col" className="py-2 pr-4 font-medium">
                    {om.href ? <Link href={om.href} className="underline-offset-2 hover:underline">{om.naam}</Link> : om.naam}
                    {om.soort && <span className="ml-1 font-normal">· {om.soort}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {o.rijen.map((r) => (
                <tr key={r.id} className="border-b border-line/60 align-top">
                  <th scope="row" className="py-2 pr-4 text-left font-medium">
                    {r.href ? <Link href={r.href} className="underline-offset-2 hover:underline">{r.naam}</Link> : r.naam}
                  </th>
                  {o.omgevingen.map((om) => {
                    const c = r.cellen[om.id];
                    // The cell opens the paspoort of this e-dienst on this omgeving, also where nothing was rolled out.
                    const pas = r.paspoorten[om.id];
                    const naar = `Paspoort van ${r.naam} op ${om.naam}`;
                    if (!c) return <td key={om.id} className="py-2 pr-4 text-muted">{pas ? <Link href={pas} aria-label={`Niet uitgerold. ${naar}`} className="underline-offset-2 hover:underline">Niet uitgerold</Link> : "Niet uitgerold"}</td>;
                    const versie = c.versienummer ?? "versie onbekend";
                    const uitslag = `${c.status ?? "status onbekend"}${dag(c.gestartOp) ? ` · ${dag(c.gestartOp)}` : ""}`;
                    return (
                      <td key={om.id} className="py-2 pr-4">
                        <div className="font-medium">{pas ? <Link href={pas} aria-label={`${versie}. ${naar}`} className="underline-offset-2 hover:underline">{versie}</Link> : versie}</div>
                        <div className="text-xs text-muted">
                          Laatste uitrol: {c.uitrolHref ? <Link href={c.uitrolHref} className="underline-offset-2 hover:underline">{uitslag}</Link> : uitslag}
                          {c.aantal > 1 && ` · ${c.aantal} uitrollen`}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">
          Per omgeving de versie die er het laatst is uitgerold, volgens het register. Dat is geen controle of de dienst er nu werkt.
          {o.zonderOmgeving > 0 && ` ${o.zonderOmgeving} ${o.zonderOmgeving === 1 ? "uitrol heeft" : "uitrollen hebben"} geen omgeving en ${o.zonderOmgeving === 1 ? "staat" : "staan"} hier niet in.`}
        </p>
      </WidgetFrame>
    );
  } catch (err) {
    return <WidgetFrame title={config.title}><Note>{registerProblem(err)}</Note></WidgetFrame>;
  }
}

export const omniumViewers: WidgetViewers = {
  "omnium-dienstoverzicht": OmniumDienstoverzicht as WidgetViewers[string],
  "omnium-formulier": OmniumFormulier as WidgetViewers[string],
  "omnium-beslistabel": OmniumBeslistabel as WidgetViewers[string],
  "omnium-tekening": OmniumTekening as WidgetViewers[string],
  "omnium-lijst": OmniumLijst as WidgetViewers[string],
  "omnium-detail": OmniumDetail as WidgetViewers[string],
};
