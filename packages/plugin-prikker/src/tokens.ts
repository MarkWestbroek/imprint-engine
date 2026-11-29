import { createHash, randomBytes } from "node:crypto";

/**
 * Capability links (plan §4.3): 128 bits of chance, base64url; the database
 * holds only the SHA-256. The token travels after the `#` of a link, so it
 * never reaches the server's access log, the statistics or the page cache —
 * the browser hands it to the server in an action, never in a URL.
 */
export function newToken(): string {
  return randomBytes(16).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Looks like one of ours (22 base64url characters); anything else is not looked up. */
export function isToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{22}$/.test(value);
}
