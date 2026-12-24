import { definePlugin, type ImprintPlugin, type PluginAction } from "@imprint/runtime-admin";
import { prikkerActions } from "./actions";
import { DEFAULT_PREFIX } from "./href";
import { prikkerPublicRoute } from "./public";
import { PRIKKER, prikkerStorage } from "./storage";

/**
 * @imprint/plugin-prikker — find a moment together, without ads
 * (design/prikker-en-agenda-delen.md, phase 1). An organiser proposes
 * moments; participants answer without an account through the shared link;
 * the organiser sees the best moments first and picks one.
 *
 * No content types: a poll is personal data with a retention period, so it
 * lives in the plugin's own tables (`storage`, design/plugin-opslag.md),
 * removed for good when its time is up. A site switches it on with
 * `plugins: [prikkerPlugin()]` (Postgres) and runs
 * `npm run db:migrate:plugins -- --site=<naam>`; the pages are under
 * `/prik` (or `prefix`).
 *
 * Node scripts import the React-free entries: `./storage`, `./service`, `./memory-store`.
 */
export function prikkerPlugin(opts: { prefix?: string } = {}): ImprintPlugin {
  const prefix = opts.prefix ?? DEFAULT_PREFIX;
  if (!/^[a-z][a-z0-9-]*$/.test(prefix)) throw new Error(`prikkerPlugin: prefix "${prefix}" must be lowercase letters, digits and dashes`);
  return definePlugin({
    name: PRIKKER,
    version: "0.1.0",
    storage: prikkerStorage,
    actions: prikkerActions(prefix) as unknown as Record<string, PluginAction>,
    publicRoute: prikkerPublicRoute(prefix),
  });
}

export { prikkerStoreOf, type ActionResult, type CreateResult, type Visitor } from "./actions";
export { bookingStoreOf } from "./booking-actions";
export { BookingService, type BookingCreateInput, type BookingManageView, type BookingPageView } from "./booking-service";
export { bookingCreatePath, bookingManagePath, bookingPath, createPath, managePath, participatePath, privacyPath, DEFAULT_PREFIX } from "./href";
export { PrikkerService, type CreateInput, type ManageView, type PollView, type RespondInput } from "./service";
export { prikkerStorage, pluginStorage } from "./storage";
export type { Answer, AnswerKind, PrikkerStore } from "./store";
export { prikkerTick, prikkerTickApi, type TickReport } from "./tick";
export { W } from "./words";
