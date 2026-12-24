import type { PluginStorageSpec } from "@imprint/content-core/plugin-storage";

/** React-free: what `npm run db:migrate:plugins` reads (design/plugin-opslag.md). Postgres only. */
export const VENUES = "locaties";

export const venuesStorage: PluginStorageSpec = { migrations: { postgres: "drizzle-pg" } };

export const pluginStorage = { name: VENUES, storage: venuesStorage };
