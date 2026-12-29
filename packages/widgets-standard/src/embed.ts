/**
 * Which pages an embed may give an origin to. A frame with both scripts and
 * its own origin on this site could lift its sandbox and use the visitor's
 * session, so a page of the site itself never gets `allow-same-origin`.
 */
const host = (url: string) => new URL(url).host.replace(/^www\./, "");

/** Is this address a page of the site itself? When in doubt it is. */
export function isOwnAddress(url: string, baseUrl: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    return host(url) === host(baseUrl);
  } catch {
    return true;
  }
}

export const embedSandbox = (own: boolean) =>
  own ? "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms" : "allow-scripts allow-same-origin allow-popups allow-forms";
