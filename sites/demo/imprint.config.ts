import { createElement } from "react";
import path from "node:path";
import { inProcessPdp, type PolicyDecisionPoint } from "@imprint/content-core";
import { defineImprint } from "@imprint/extension-api";
import { annotationsPlugin } from "@imprint/plugin-annotations";
import { blogPlugin } from "@imprint/plugin-blog";
import { eventsPlugin, GroupAgendaTools } from "@imprint/plugin-events";
import { glossaryPlugin } from "@imprint/plugin-glossary";
import { groupsPlugin } from "@imprint/plugin-groups";
import { wikiPlugin } from "@imprint/plugin-wiki";
import { widgetRegistry } from "@/widgets/registry";
import { isVisitor } from "@/lib/demo";

/**
 * The demo (docs/design/editor-demo.md): a made-up community garden on
 * demo.imprint-engine.nl to try the studio and the plugins for members
 * (groups, agenda, annotations). Its own database, wiped and seeded every
 * night (deploy.sh reset demo); sign-in without a password through /probeer.
 */

/**
 * The fixed rule set, with one thing less for a throwaway editor: no files
 * (the library would otherwise take anyone's uploads). Which content types
 * such an editor may change is decided in the admin's actions (lib/demo.ts).
 */
const demoPdp: PolicyDecisionPoint = {
  async evaluate(request) {
    if (isVisitor(request.subject.id) && request.action.name !== "read" && request.resource.type === "asset") {
      return { decision: false, context: { reason: "demo: no uploads" } };
    }
    return inProcessPdp.evaluate(request);
  },
  async evaluations(requests) {
    return Promise.all(requests.map((r) => this.evaluate(r)));
  },
};

export default defineImprint({
  id: "demo",
  store: {
    databaseUrl: process.env.DATABASE_URL,
    contentDir: path.join(process.cwd(), "content"),
  },
  widgets: widgetRegistry,
  uiLocale: "nl",
  plugins: [
    wikiPlugin(),
    glossaryPlugin({ indexHref: "/termen" }),
    groupsPlugin({ agendaTools: (group, call) => createElement(GroupAgendaTools, { group, call }) }),
    blogPlugin(),
    eventsPlugin(),
    // Annotations everywhere members can read, also on pages: the playground is for trying them.
    annotationsPlugin({
      targets: {
        post: { allow: "members", inline: true },
        "wiki-page": { allow: "members", inline: true },
        term: { allow: "members", inline: true },
        page: "members",
        event: "members",
      },
    }),
  ],
  contentTypes: ["page", "menu", "theme", "site", "relations", "asset", "taglist"],
  // A short session: a visit, not an account.
  session: { hours: 2 },
  assets: {
    root: process.env.ASSET_ROOT,
    baseUrl: process.env.ASSET_BASE_URL,
  },
  secrets: {
    session: process.env.SESSION_SECRET,
  },
  pdp: demoPdp,
});
