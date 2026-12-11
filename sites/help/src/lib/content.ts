import type { ContentStore } from "@imprint/content-core";
import { createImprint } from "@imprint/extension-api";
import config from "../../imprint.config";

/**
 * Composition root of the help site (architecture.md §0): the instance from
 * `imprint.config.ts`, on Postgres via DATABASE_URL. The wiki is database
 * content only; without a database the site shows its start page and no handbook.
 */
export const imprint = createImprint(config);

export const store: ContentStore = imprint.store;
