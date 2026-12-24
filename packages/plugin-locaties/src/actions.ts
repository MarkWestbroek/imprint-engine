import { headers } from "next/headers";
import type { ImprintInstance } from "@imprint/extension-api";
import type { AdminContext } from "@imprint/runtime-admin";
import { keptUntil, readEdit, readOffer, RETENTION_DAYS, type OfferError, type OfferInput } from "./service";
import { VENUES } from "./storage";
import type { Offer, OfferStore } from "./store";
import { PgOfferStore } from "./store.pg";

/**
 * The plugin's actions, through the site's dispatcher. Offering a place needs
 * no account; reading and removing offers is for editors. Against forms
 * filled in by machines: a field no person sees, a minimum time, and a limit
 * per IP address.
 */
export type SendResult = { ok: true } | { ok: false; error: OfferError | "busy" | "failed" };
export type SaveResult = { ok: true } | { ok: false; error: OfferError | "failed" };
export type Overview = { offers: Offer[]; limit: number; retentionDays: number };
const OVERVIEW_LIMIT = 500;

const WINDOW_MS = 60 * 60_000;
const MAX_PER_WINDOW = 5;
/** Nobody fills this form in faster. */
const MIN_FILL_MS = 4_000;
const hits = new Map<string, number[]>();
async function limited(): Promise<boolean> {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0]!.trim();
  if (!ip) return false;
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  return recent.length > MAX_PER_WINDOW;
}

const stores = new WeakMap<ImprintInstance, OfferStore>();

export function venueActions(opts: { /** A stand-in for tests. */ store?: OfferStore; limited?: () => Promise<boolean>; now?: () => Date } = {}) {
  function storeOf(imprint: ImprintInstance): OfferStore | null {
    if (opts.store) return opts.store;
    const known = stores.get(imprint);
    if (known) return known;
    const handle = imprint.pluginDatabase(VENUES);
    if (handle?.dialect !== "postgres") return null;
    const store = new PgOfferStore(handle.db);
    stores.set(imprint, store);
    return store;
  }
  const now = () => opts.now?.() ?? new Date();
  const purge = (store: OfferStore) => store.purge(new Date(now().getTime() - RETENTION_DAYS * 86_400_000)).catch(() => 0);

  return {
    /**
     * A visitor offers a place. `trap` is the field no person fills in and
     * `elapsedMs` how long the form was open: a machine gets "thank you" and
     * nothing is kept, so it learns nothing.
     */
    async send(admin: AdminContext, input: OfferInput, trap: string, elapsedMs: number): Promise<SendResult> {
      const store = storeOf(admin.imprint);
      if (!store) return { ok: false, error: "failed" };
      if (typeof input !== "object" || input === null) return { ok: false, error: "failed" };
      if ((typeof trap === "string" && trap !== "") || !(typeof elapsedMs === "number" && elapsedMs >= MIN_FILL_MS)) return { ok: true };
      const read = readOffer(input, now());
      if (!read.ok) return read;
      if (await (opts.limited ?? limited)()) return { ok: false, error: "busy" };
      try {
        await store.add(read.offer);
      } catch (err) {
        console.error("locaties: an offer could not be kept", err instanceof Error ? err.message : err);
        return { ok: false, error: "failed" };
      }
      await purge(store);
      return { ok: true };
    },

    /** For the admin screen: names and addresses, so for editors only. */
    async overview(admin: AdminContext): Promise<Overview | null> {
      const store = storeOf(admin.imprint);
      if (!store || !(await admin.auth.editingSession())) return null;
      await purge(store);
      return { offers: await store.list(OVERVIEW_LIMIT), limit: OVERVIEW_LIMIT, retentionDays: RETENTION_DAYS };
    },

    /** One offer, for the screen where an editor reads and changes it. */
    async get(admin: AdminContext, id: number): Promise<Offer | null> {
      const store = storeOf(admin.imprint);
      if (!store || !(await admin.auth.editingSession()) || !Number.isInteger(id)) return null;
      return store.get(id);
    },

    /** An editor corrects an offer or keeps its administration: status, priority, notes. */
    async update(admin: AdminContext, id: number, input: OfferInput): Promise<SaveResult> {
      const store = storeOf(admin.imprint);
      const session = store ? await admin.auth.editingSession() : null;
      if (!store || !session || !Number.isInteger(id) || typeof input !== "object" || input === null) return { ok: false, error: "failed" };
      const read = readEdit(input);
      if (!read.ok) return read;
      try {
        return (await store.update(id, { ...read.edit, updatedAt: now(), updatedBy: String(session.name ?? "").slice(0, 80) })) ? { ok: true } : { ok: false, error: "failed" };
      } catch (err) {
        console.error("locaties: an offer could not be changed", err instanceof Error ? err.message : err);
        return { ok: false, error: "failed" };
      }
    },

    /** Remove one offer for good. Editors only. */
    async remove(admin: AdminContext, id: number): Promise<{ ok: boolean }> {
      const store = storeOf(admin.imprint);
      if (!store || !(await admin.auth.editingSession()) || !Number.isInteger(id)) return { ok: false };
      return { ok: await store.remove(id) };
    },
  };
}

export { keptUntil };
