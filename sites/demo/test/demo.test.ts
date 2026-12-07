import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { ContentTypeRegistry, coreContentTypeDefinitions } from "@imprint/content-core";
import { annotationsContentTypes } from "@imprint/plugin-annotations/content-types";
import { blogContentTypes } from "@imprint/plugin-blog/content-types";
import { eventsContentTypes } from "@imprint/plugin-events/content-types";
import { glossaryContentTypes } from "@imprint/plugin-glossary/content-types";
import { groupsContentTypes } from "@imprint/plugin-groups/content-types";
import { wikiContentTypes } from "@imprint/plugin-wiki/content-types";
import { rateLimiter, visitorMayEdit, isVisitor } from "../src/lib/demo";
import { widgetCatalog, widgetRegistry } from "../src/widgets/registry";
import { demoContent } from "../scripts/demo-content";

/** The demo's own rules (docs/design/editor-demo.md): who may change what, and what the nightly seed writes. */

test("a throwaway editor changes content, not the set-up of the site", () => {
  for (const type of ["page", "post", "event", "group", "term", "wiki-page"]) assert.ok(visitorMayEdit(type), type);
  for (const type of ["menu", "theme", "site", "relations", "asset", "taglist", "user"]) assert.ok(!visitorMayEdit(type), type);
  assert.ok(isVisitor("bezoeker-a1b2c3"));
  assert.ok(!isVisitor("sanne") && !isVisitor("beheer") && !isVisitor(null));
});

test("the rate limit counts per address within the window", () => {
  const allow = rateLimiter(2, 1000);
  assert.ok(allow("a", 0) && allow("a", 10));
  assert.ok(!allow("a", 20), "third in the window");
  assert.ok(allow("b", 20), "another address");
  assert.ok(allow("a", 1100), "after the window");
});

test("no widget that makes the server fetch an address an editor types", () => {
  const names = widgetCatalog.map((d) => d.name);
  for (const name of ["album", "api", "v3model"]) assert.ok(!names.includes(name), name);
  assert.equal(new Set(names).size, names.length, "no name twice");
});

const registry = ContentTypeRegistry.of(coreContentTypeDefinitions, wikiContentTypes, glossaryContentTypes, groupsContentTypes, blogContentTypes, eventsContentTypes, annotationsContentTypes);

test("the seed is valid content, with an agenda that lies ahead", () => {
  const today = new Date("2026-12-07T10:00:00Z");
  const c = demoContent(today);
  for (const page of c.pages) {
    const parsed = registry.validate("page", page) as { layout: Parameters<typeof widgetRegistry.parseLayout>[0] };
    widgetRegistry.parseLayout(parsed.layout);
  }
  for (const t of c.themes) registry.validate("theme", t);
  for (const g of c.groups) registry.validate("group", g);
  for (const p of c.posts) registry.validate("post", p);
  for (const t of c.terms) registry.validate("term", t);
  for (const e of c.events) {
    registry.validate("event", e);
    assert.ok(new Date(e.start) > today, `${e.slug} lies ahead`);
  }
  // A margin note quotes a passage that is in the post, or it would float without an anchor.
  for (const a of c.annotations) {
    const post = c.posts.find((p) => p.slug === a.on.slug);
    assert.ok(post?.body.includes(a.quote), a.slug);
  }
});

test("no meat or fish in the garden", () => {
  const text = JSON.stringify(demoContent(new Date())).toLowerCase();
  for (const word of ["vlees", "kip", "gehakt", "worst", "spek", "ham ", "vis ", "zalm", "haring", "slager"]) assert.ok(!text.includes(word), word);
});

test("signing in without a password exists on the demo only", () => {
  const sites = path.resolve(import.meta.dirname, "../..");
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === ".next" || name.startsWith(".")) continue;
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(name) && /visitorLoginAction|memberLoginAction/.test(readFileSync(full, "utf8"))) offenders.push(full);
    }
  };
  for (const site of readdirSync(sites)) if (site !== "demo") walk(path.join(sites, site, "src"));
  assert.deepEqual(offenders, []);
});
