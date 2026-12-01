import { createPath, privacyPath } from "@imprint/plugin-prikker";

/**
 * Where the poll tool lives on agendaas.nl: /a (maken), /a/meedoen#…,
 * /a/beheer#… and /a/privacy. Short, and no "prik" (Mark, 30-11-2026:
 * prikken klinkt medisch). Fixed once links are out: shared links carry it.
 */
export const PREFIX = "a";
export const MAKE = createPath(PREFIX);
export const PRIVACY = privacyPath(PREFIX);
