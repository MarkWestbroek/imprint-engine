import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Markdown } from "@imprint/runtime-admin";
import { FOLDERS, headingId, INTRO_TITLE, pageHref, parseHandleiding } from "../scripts/handleiding";

/** docs/handleiding.md → the wiki of help.imprint-engine.nl (docs/design/help-site.md). */

const source = readFileSync(path.resolve(import.meta.dirname, "../../../docs/handleiding.md"), "utf8");
const h = parseHandleiding(source);
const chapters = [...source.matchAll(/^## (.+)$/gm)].map((m) => m[1]!.trim());

test("every chapter of the handbook is a page, after the introduction", () => {
  assert.equal(h.pages[0]!.title, INTRO_TITLE);
  assert.deepEqual(h.pages.slice(1).map((p) => p.title), chapters);
  assert.equal(new Set(h.pages.map((p) => p.slug)).size, h.pages.length, "no slug twice");
  assert.ok(h.pages.every((p) => p.body.trim().length > 0), "no empty page");
});

test("a renamed chapter does not slip into 'Overig' unnoticed", () => {
  // A new chapter may land in Overig; a line in FOLDERS for a title that is gone means a chapter was renamed.
  const stale = Object.keys(FOLDERS).filter((title) => !chapters.includes(title));
  assert.deepEqual(stale, [], "rename these in FOLDERS (sites/help/scripts/handleiding.ts) too");
});

test("links into the repo point at GitHub, not at a file next to the page", () => {
  for (const p of h.pages) {
    for (const [, target] of p.body.matchAll(/\]\(([^)\s]+)\)/g)) {
      assert.ok(/^(https?:|mailto:|\/|#)/.test(target!), `${p.slug}: ${target}`);
    }
  }
});

test("an #anchor link finds the page that carries the heading", () => {
  const md = "# T\n\nIntro, zie [thema's](#thema-s-kiezen).\n\n## Beginnen\n\nZie [de studio](#pagina-s-maken-in-de-studio).\n\n## Pagina's maken in de studio\n\n### Thema's kiezen\n\nTekst.\n";
  const parsed = parseHandleiding(md);
  const studio = parsed.pages.find((p) => p.title === "Pagina's maken in de studio")!;
  assert.match(parsed.pages[0]!.body, new RegExp(`\\]\\(${pageHref(parsed, studio)}#thema-s-kiezen\\)`));
  assert.match(parsed.pages[1]!.body, new RegExp(`\\]\\(${pageHref(parsed, studio)}#pagina-s-maken-in-de-studio\\)`));
});

test("heading ids are the ones the engine's Markdown renders", () => {
  const titles = ["Pagina's maken in de studio", "Een moment prikken (prikker)", "Café & thema's: één"];
  const html = renderToStaticMarkup(<Markdown>{titles.map((t) => `### ${t}`).join("\n\n")}</Markdown>);
  for (const t of titles) assert.ok(html.includes(`id="${headingId(t)}"`), t);
});

test("sub-folders sit under their parent in the address", () => {
  const plugins = h.pages.find((p) => p.title === "imprint-engine.nl: de plugincatalogus")!;
  assert.equal(pageHref(h, plugins), "/handleiding/per-site/imprint-engine-nl/imprint-engine-nl-de-plugincatalogus");
  assert.ok(h.folders.every((f) => !f.parent || h.folders.some((g) => g.slug === f.parent)));
});

test("the Docker build context keeps the handbook (the build imports it)", () => {
  const ignore = readFileSync(path.resolve(import.meta.dirname, "../../../.dockerignore"), "utf8").split(/\r?\n/).map((l) => l.trim());
  const docs = ignore.lastIndexOf("docs");
  assert.ok(docs === -1 || ignore.lastIndexOf("!docs/handleiding.md") > docs, ".dockerignore must let docs/handleiding.md through");
});
