import type { PluginStorageSpec } from "@imprint/content-core/plugin-storage";

/** React-free: what `npm run db:migrate:plugins` reads (design/plugin-opslag.md). Postgres only: the row and advisory locks below depend on it. */
export const PAYMENTS = "betalingen";

export const paymentsStorage: PluginStorageSpec = { migrations: { postgres: "drizzle-pg" } };

export const pluginStorage = { name: PAYMENTS, storage: paymentsStorage };
