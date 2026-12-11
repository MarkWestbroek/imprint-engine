import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ContentTypeRegistry, coreContentTypeDefinitions } from "@imprint/content-core";
import { openContentDatabase } from "@imprint/content-core/db";
import { annotationsContentTypes } from "@imprint/plugin-annotations/content-types";
import { blogContentTypes } from "@imprint/plugin-blog/content-types";
import { eventsContentTypes } from "@imprint/plugin-events/content-types";
import { glossaryContentTypes } from "@imprint/plugin-glossary/content-types";
import { groupsContentTypes } from "@imprint/plugin-groups/content-types";
import { wikiContentTypes } from "@imprint/plugin-wiki/content-types";
import { widgetRegistry } from "../src/widgets/registry";
import { DEMO_ADMIN, DEMO_MEMBERS, PLAYGROUND } from "../src/lib/demo";
import { demoContent } from "./demo-content";

/**
 * Fill an empty demo database (docs/design/editor-demo.md §3): the made-up
 * community garden, its two members with their groups, a sign-up and a few
 * notes in the margin. Dates count from today, so the agenda has something
 * coming for months. Run after the database is emptied (now and then, by hand):
 *
 *   npm run seed:demo --workspace=demo            (DATABASE_URL from .env.local / .env)
 *   ./deploy.sh reset demo                         (on the VPS: empty + migrate + this + restart)
 *
 * Writes through the store only (never SQL), like every other import.
 * DEMO_ADMIN_PASSWORD, when set, makes the admin `beheer` (for Mark); the two
 * members get a random password, /probeer sets a fresh one at every sign-in.
 */

for (const file of [".env.local", ".env"]) {
  try {
    for (const line of readFileSync(path.join(process.cwd(), file), "utf8").split(/\r?\n/)) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line);
      if (m && process.env[m[1]!] === undefined) process.env[m[1]!] = m[2]!.replace(/^"|"$/g, "");
    }
  } catch {
    // no such file
  }
}

const registry = ContentTypeRegistry.of(coreContentTypeDefinitions, wikiContentTypes, glossaryContentTypes, groupsContentTypes, blogContentTypes, eventsContentTypes, annotationsContentTypes);
const BY = "seed-demo";
const LANG = "en"; // the stored label, as on the other community site; the fixed texts are Dutch (uiLocale)

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("seed-demo needs DATABASE_URL");
  const db = openContentDatabase(url, { widgets: widgetRegistry, contentTypes: registry });
  const { store, users } = db;
  const content = demoContent(new Date());

  const put = (type: string, slug: string, data: unknown) => store.putItem(type, slug, { slug, lang: LANG, ...(data as object) }, { lang: LANG, by: BY });

  await put("site", "site", content.site);
  for (const theme of content.themes) await put("theme", theme.name, theme);
  await put("menu", "main", content.menu);
  for (const page of content.pages) await put("page", page.slug, page);
  for (const group of content.groups) await put("group", group.slug, group);
  for (const event of content.events) await put("event", event.slug, event);
  for (const post of content.posts) await put("post", post.slug, post);
  for (const term of content.terms) await put("term", term.slug, term);

  // The people: two members (a random password; /probeer sets a fresh one) and, if asked, the admin.
  // Members comment, join and attend only with a verified address: give them one on the
  // reserved example.org domain and verify it the way a mail link would (the demo sends no mail).
  for (const m of DEMO_MEMBERS) {
    if (!(await users.get(m.name))) await users.create(m.name, randomBytes(24).toString("base64url"), "reader");
    if (!(await users.get(m.name))?.emailVerified) {
      await users.setEmail(m.name, `${m.name}@example.org`);
      await users.consumeEmailToken(await users.createEmailToken(m.name, "verify"), "verify");
    }
  }
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD;
  if (adminPassword && !(await users.get(DEMO_ADMIN))) await users.create(DEMO_ADMIN, adminPassword, "admin");

  for (const m of content.memberships) await users.join(m.group, m.user, { role: m.role, status: m.status, by: m.user });
  for (const a of content.attendances) await users.attend(a.event, a.user, a.status);

  // Notes in the margin: on the version of the post as it is now.
  for (const note of content.annotations) {
    const parentType = note.on.type;
    const parent = await store.getItem(parentType, note.on.slug, LANG);
    if (!parent) throw new Error(`seed-demo: ${parentType} ${note.on.slug} is missing`);
    await put("annotation", note.slug, {
      author: note.author,
      created: note.created,
      motivation: note.motivation,
      target: [
        {
          source: { type: parentType, slug: note.on.slug, href: note.on.href },
          field: note.quote ? "body" : "",
          selector: note.quote ? [{ type: "TextQuoteSelector", exact: note.quote, prefix: "", suffix: "" }] : [],
          state: { type: "TimeState", sourceDate: parent.txFrom.toISOString() },
        },
      ],
      body: [{ type: "TextualBody", value: note.text, format: "text/markdown" }],
    });
  }

  console.log(
    `Demo geseed: ${content.pages.length} pagina's (speeltuin: /${PLAYGROUND}), ${content.groups.length} groepen, ${content.events.length} evenementen, ` +
      `${content.posts.length} berichten, ${content.terms.length} begrippen, ${content.annotations.length} kanttekeningen; ` +
      `leden ${DEMO_MEMBERS.map((m) => m.name).join(", ")}${adminPassword ? `, admin ${DEMO_ADMIN}` : ""}.`
  );
  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
