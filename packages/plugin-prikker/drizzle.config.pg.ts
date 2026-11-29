import { defineConfig } from "drizzle-kit";

/**
 * The plugin's own tables (design/plugin-opslag.md), Postgres: its own schema
 * file and its own migration folder, beside the core's. Generate with
 * `npm run db:generate --workspace=@imprint/plugin-prikker`; applied per site
 * by `npm run db:migrate:plugins -- --site=<naam>`.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db-schema.pg.ts",
  out: "./drizzle-pg",
});
