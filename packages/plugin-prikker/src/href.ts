/**
 * The prikker's addresses under its prefix (default `/prik`). Secrets go
 * after the `#`: the participant link is `meedoen#<token>`, a participant's
 * own edit link `meedoen#<token>.<edit>`, the organiser's `beheer#<token>`.
 */
export const DEFAULT_PREFIX = "prik";

export type PrikkerPaths = { prefix: string };

export const createPath = (prefix: string) => `/${prefix}`;
export const participatePath = (prefix: string, publicToken: string, editToken?: string) => `/${prefix}/meedoen#${publicToken}${editToken ? `.${editToken}` : ""}`;
export const managePath = (prefix: string, adminToken: string) => `/${prefix}/beheer#${adminToken}`;
export const privacyPath = (prefix: string) => `/${prefix}/privacy`;
/** Appointment pages: make one, plan an appointment (`#<token>`), manage (`#<token>`). */
export const bookingCreatePath = (prefix: string) => `/${prefix}/afspraakpagina`;
export const bookingPath = (prefix: string, publicToken: string) => `/${prefix}/afspraak#${publicToken}`;
export const bookingManagePath = (prefix: string, adminToken: string) => `/${prefix}/afspraakbeheer#${adminToken}`;

/** `<token>` or `<token>.<edit>` from a location hash. */
export function readHash(hash: string): { token: string; edit?: string } {
  const [token = "", edit] = hash.replace(/^#/, "").split(".");
  return { token, edit: edit || undefined };
}
