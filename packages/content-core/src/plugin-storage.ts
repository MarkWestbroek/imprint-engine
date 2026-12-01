import { migrate as migrateMysql } from "drizzle-orm/mysql2/migrator";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import type { Db } from "./db-store";
import type { PgDb } from "./db-store.pg";

/**
 * Plugin storage (design/plugin-opslag.md): tables a plugin owns, beside the
 * content. Optional — a plugin's content types live in the bitemporal store
 * like the core's, and most plugins need nothing else. This is for data that
 * is not editorial content and must be removable for good: personal data
 * with a retention period (a poll and its answers, busy blocks of a shared
 * calendar). No history here, by design.
 *
 * A plugin brings its own drizzle schema and migrations, per dialect it
 * supports, in its own package; `migratePluginStorage` applies them with a
 * journal of their own (`plugin_<name>_migrations`), so the core's migration
 * series stays untouched and a site only gets the tables of the plugins it
 * uses. Its tables carry the plugin's name as prefix (`<name>_…`).
 */
export type Dialect = "mysql" | "postgres";

/** What a plugin declares: per dialect, its migrations folder relative to the plugin's package root. A missing dialect = not supported. */
export type PluginStorageSpec = { migrations: Partial<Record<Dialect, string>> };

/** The instance's own connection, handed to a plugin that declared storage (never to read or write content: that goes through the ContentStore). */
export type DatabaseHandle = { dialect: "postgres"; db: PgDb } | { dialect: "mysql"; db: Db };

const NAME_RE = /^[a-z][a-z0-9-]*$/;

/** The journal table of a plugin's migrations. */
export function pluginMigrationsTable(plugin: string): string {
  if (!NAME_RE.test(plugin)) throw new Error(`plugin name "${plugin}" must be lowercase letters, digits and dashes`);
  return `plugin_${plugin.replace(/-/g, "_")}_migrations`;
}

/** Apply a plugin's migrations (idempotent: what its journal holds is skipped). */
export async function migratePluginStorage(handle: DatabaseHandle, plugin: string, migrationsFolder: string): Promise<void> {
  const migrationsTable = pluginMigrationsTable(plugin);
  if (handle.dialect === "postgres") await migratePg(handle.db, { migrationsFolder, migrationsTable });
  else await migrateMysql(handle.db, { migrationsFolder, migrationsTable });
}
