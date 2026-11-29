import type { PluginStorageSpec } from "@imprint/content-core/plugin-storage";

/**
 * React-free: what `npm run db:migrate:plugins` reads (design/plugin-opslag.md).
 * The folder is relative to this package's root. Postgres only for now: the
 * standalone site (Agendaas) runs on Postgres; MariaDB follows when a
 * MariaDB site wants the prikker.
 */
export const PRIKKER = "prikker";

export const prikkerStorage: PluginStorageSpec = { migrations: { postgres: "drizzle-pg" } };

export const pluginStorage = { name: PRIKKER, storage: prikkerStorage };
