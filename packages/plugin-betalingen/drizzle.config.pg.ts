import { defineConfig } from "drizzle-kit";

/** The plugin's own tables (design/plugin-opslag.md), Postgres. Generate with `npm run db:generate --workspace=@imprint/plugin-betalingen`. */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db-schema.pg.ts",
  out: "./drizzle-pg",
});
