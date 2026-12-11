import { slugify } from "@imprint/plugin-wiki/href";

/**
 * docs/handleiding.md → a wiki (docs/design/help-site.md). The markdown file
 * is the source: builders write a chapter there with every change (CLAUDE.md),
 * and the help site's build turns it into wiki content. Pure: no store, no
 * file system, so the tests run it on the real file.
 *
 * - Every `## ` heading is a page; its slug comes from the title, so a link
 *   to it stays put as long as the title does.
 * - The page goes into the folder `FOLDERS` names for it; a chapter that is
 *   not listed lands in "Overig", so a new chapter is never lost.
 * - The text before the first `## ` is the page "Over deze handleiding".
 * - Links into the repo (`architecture.md`, `../README.md#…`) point at GitHub;
 *   `#anchor` links point at the page that has that heading.
 */

export const WIKI = "handleiding";

/**
 * The id the engine's Markdown gives a heading (runtime-admin markdown.tsx,
 * not exported): the same rule here, so an `#anchor` finds its page. A test
 * renders the real component and compares.
 */
export function headingId(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
export const REPO = "https://github.com/MarkWestbroek/imprint-engine/blob/main";

export type Folder = { slug: string; title: string; parent?: string };

/** The folders, in this order. `parent` makes a folder a sub-folder. */
export const FOLDER_LIST: Folder[] = [
  { slug: "aan-de-slag", title: "Aan de slag" },
  { slug: "pagina-s-en-inhoud", title: "Pagina's en inhoud" },
  { slug: "samen", title: "Samen: plugins voor leden" },
  { slug: "per-site", title: "Per site" },
  { slug: "imprint-engine-nl", title: "imprint-engine.nl", parent: "per-site" },
  { slug: "omnium", title: "Omnium", parent: "per-site" },
  { slug: "musicbrain", title: "MusicBrain", parent: "per-site" },
  { slug: "gevorderd", title: "Voor gevorderden" },
  { slug: "overig", title: "Overig" },
];

/**
 * Chapter title (as after `## `) → folder. A new chapter without a line here
 * goes to "Overig"; add one when it belongs elsewhere.
 */
export const FOLDERS: Record<string, string> = {
  "Beginnen": "aan-de-slag",
  "Inloggen & account": "aan-de-slag",
  "De admin in het kort": "aan-de-slag",
  "Het belangrijkste principe: niets is ooit weg": "aan-de-slag",
  "Publiek en beperkt": "aan-de-slag",
  "Wachtwoorden invullen": "aan-de-slag",

  "Contenttypen": "pagina-s-en-inhoud",
  "Vaste pagina's vs. content-pagina's": "pagina-s-en-inhoud",
  "Pagina's maken in de studio": "pagina-s-en-inhoud",
  "Tekst opmaken": "pagina-s-en-inhoud",
  "De widget-catalogus": "pagina-s-en-inhoud",
  "De beeldbibliotheek (Media)": "pagina-s-en-inhoud",
  "Wiki's bewerken": "pagina-s-en-inhoud",
  "Planning-borden": "pagina-s-en-inhoud",
  "Thema's": "pagina-s-en-inhoud",
  "Statistieken": "pagina-s-en-inhoud",

  "Berichten schrijven als lid": "samen",
  "Wie zit er in je community": "samen",
  "Evenementen plannen als lid": "samen",
  "Een moment prikken (prikker)": "samen",
  "Mededelingen": "samen",
  "Reacties (annotaties)": "samen",

  "De Common Ground-showcase": "per-site",
  "De taaltraining": "per-site",
  "demo.imprint-engine.nl: de demo": "per-site",
  "help.imprint-engine.nl: deze handleiding": "per-site",
  "markwestbroek.nl: de patchbay": "per-site",
  "paratmos.nl: pagina's, blog, kennisbank en begrippen": "per-site",
  "pi-utrecht.nl: de praktijksite": "per-site",
  "imprint-engine.nl: de vaste pagina's": "imprint-engine-nl",
  "imprint-engine.nl: de galerij \"Gemaakt met Imprint\"": "imprint-engine-nl",
  "imprint-engine.nl: de plugincatalogus": "imprint-engine-nl",
  "imprint-engine.nl: de widgetcatalogus": "imprint-engine-nl",
  "De Omnium-site": "omnium",
  "De inrichting (Omnium-register)": "omnium",
  "Modules (MusicBrain)": "musicbrain",
  "De patch-pool (MusicBrain)": "musicbrain",

  "Voor gevorderden": "gevorderd",
};

export const INTRO_TITLE = "Over deze handleiding";

export type Page = { slug: string; title: string; folder: string; body: string; order: number };
export type Handleiding = { title: string; folders: (Folder & { order: number })[]; pages: Page[] };

/** Split on `## ` headings outside code fences; the part before the first is the intro. */
function chapters(md: string): { intro: string; title: string; parts: { title: string; body: string }[] } {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  let fence = false;
  let title = "";
  const intro: string[] = [];
  const parts: { title: string; lines: string[] }[] = [];
  for (const line of lines) {
    if (/^(```|~~~)/.test(line)) fence = !fence;
    if (!fence && /^# /.test(line) && !title && parts.length === 0) {
      title = line.slice(2).trim();
      continue;
    }
    if (!fence && /^## /.test(line)) {
      parts.push({ title: line.slice(3).trim(), lines: [] });
      continue;
    }
    (parts.at(-1)?.lines ?? intro).push(line);
  }
  return { intro: intro.join("\n").trim(), title, parts: parts.map((p) => ({ title: p.title, body: p.lines.join("\n").trim() })) };
}

/** Repo-relative links → GitHub; `#anchor` → the page that carries that heading. */
function rewriteLinks(body: string, anchors: Map<string, string>, own: string): string {
  return body.replace(/\]\(([^)\s]+)\)/g, (whole, target: string) => {
    if (/^(https?:|mailto:|\/)/.test(target)) return whole;
    if (target.startsWith("#")) {
      const page = anchors.get(target.slice(1));
      return page && page !== own ? `](${page}${target})` : whole;
    }
    const [file, hash] = target.split("#");
    const resolved = new URL(file!, `${REPO}/docs/`).href;
    return `](${resolved}${hash ? `#${hash}` : ""})`;
  });
}

export function parseHandleiding(md: string): Handleiding {
  const { intro, title, parts } = chapters(md);
  const folderOf = (t: string) => FOLDERS[t] ?? "overig";
  const href = (folder: string, slug: string) => {
    const f = FOLDER_LIST.find((x) => x.slug === folder)!;
    return `/${[WIKI, ...(f.parent ? [f.parent] : []), folder, slug].join("/")}`;
  };

  const raw = [
    { title: INTRO_TITLE, body: intro, folder: "aan-de-slag" },
    ...parts.map((p) => ({ ...p, folder: folderOf(p.title) })),
  ].map((p) => ({ ...p, slug: slugify(p.title) }));

  // Every heading id (the chapter title and its ### sub-headings) → the page it is on.
  const anchors = new Map<string, string>();
  for (const p of raw) {
    const at = href(p.folder, p.slug);
    anchors.set(headingId(p.title), at);
    for (const m of p.body.matchAll(/^#{3,4} (.+)$/gm)) anchors.set(headingId(m[1]!), at);
  }

  const counter = new Map<string, number>();
  const pages = raw.map((p) => {
    const order = counter.get(p.folder) ?? 0;
    counter.set(p.folder, order + 1);
    return { slug: p.slug, title: p.title, folder: p.folder, order, body: rewriteLinks(p.body, anchors, href(p.folder, p.slug)) };
  });

  // Only folders that hold something (a page, or a sub-folder that does).
  const used = new Set(pages.map((p) => p.folder));
  for (const f of FOLDER_LIST) if (f.parent && used.has(f.slug)) used.add(f.parent);
  const folders = FOLDER_LIST.map((f, order) => ({ ...f, order })).filter((f) => used.has(f.slug));
  return { title, folders, pages };
}

/** The address of a page on the help site. */
export function pageHref(h: Handleiding, page: Page): string {
  const f = h.folders.find((x) => x.slug === page.folder);
  return `/${[WIKI, ...(f?.parent ? [f.parent] : []), page.folder, page.slug].join("/")}`;
}
