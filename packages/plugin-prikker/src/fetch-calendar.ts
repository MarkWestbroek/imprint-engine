/**
 * Fetch a published calendar address (plan §5.2 level B) for "vul in vanuit
 * mijn agenda". Server only. The address is a secret of the participant: it
 * is used for this one request and never stored or logged.
 *
 * Guards, because the server fetches what a visitor names:
 * - only https (webcal:// is https in disguise);
 * - no addresses inside a private, loopback or link-local network: the check
 *   runs in the connection's own DNS lookup, so a rebinding name can't slip
 *   past it, and again on every redirect (at most 3);
 * - a time limit and a size limit.
 */
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request } from "node:https";
import { isIP, type LookupFunction } from "node:net";

export const MAX_CALENDAR_BYTES = 10 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

export class CalendarFetchError extends Error {
  constructor(
    /** Shown to the participant (Dutch); never contains the address. */
    readonly userMessage: string
  ) {
    super(userMessage);
  }
}

/** A pasted address → an https URL, or null. webcal:// and webcals:// become https://. */
export function calendarUrl(input: unknown): URL | null {
  if (typeof input !== "string") return null;
  const raw = input.trim().replace(/^webcals?:\/\//i, "https://");
  if (raw.length > 2048) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return null;
  if (url.port && url.port !== "443") return null;
  return url;
}

const v4 = (a: string) => a.split(".").map(Number) as [number, number, number, number];

/** True for an address the server must not reach on a visitor's behalf. */
export function blockedAddress(address: string): boolean {
  const kind = isIP(address);
  if (kind === 4) {
    const [a, b] = v4(address);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
      (a === 169 && b === 254) || // link-local, cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224 // multicast, reserved, broadcast
    );
  }
  if (kind === 6) {
    const x = address.toLowerCase();
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(x);
    if (mapped) return blockedAddress(mapped[1]!);
    return x === "::" || x === "::1" || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || /^ff/.test(x) || x.startsWith("64:ff9b:") || x.startsWith("2001:db8");
  }
  return true;
}

/** The connection's DNS lookup, refusing internal addresses. */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 0);
    const list = addresses as LookupAddress[];
    if (!list.length || list.some((a) => blockedAddress(a.address))) {
      return callback(Object.assign(new Error("blocked address"), { code: "EBLOCKED" }), "", 0);
    }
    if ((options as { all?: boolean }).all) return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, list);
    callback(null, list[0]!.address, list[0]!.family);
  });
};

function getOnce(url: URL, signal: AbortSignal): Promise<{ status: number; location?: string; body?: string }> {
  return new Promise((resolve, reject) => {
    if (isIP(url.hostname.replace(/^\[|\]$/g, "")) && blockedAddress(url.hostname.replace(/^\[|\]$/g, ""))) {
      return reject(new CalendarFetchError("Dit adres kan niet worden opgehaald."));
    }
    const req = request(
      url,
      { method: "GET", lookup: safeLookup, signal, headers: { accept: "text/calendar, text/plain;q=0.5, */*;q=0.1", "user-agent": "Agendaas (agenda ophalen voor een deelnemer)" } },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location: res.headers.location });
        }
        if (status !== 200) {
          res.resume();
          return resolve({ status });
        }
        const declared = Number(res.headers["content-length"] ?? 0);
        if (declared > MAX_CALENDAR_BYTES) {
          res.destroy();
          return reject(new CalendarFetchError("Deze agenda is te groot om op te halen (meer dan 10 MB)."));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_CALENDAR_BYTES) {
            res.destroy();
            reject(new CalendarFetchError("Deze agenda is te groot om op te halen (meer dan 10 MB)."));
          } else chunks.push(c);
        });
        res.on("end", () => resolve({ status, body: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", reject);
      }
    );
    req.on("error", reject);
    req.end();
  });
}

/** The calendar text behind a published address. Throws CalendarFetchError with a message for the participant. */
export async function fetchCalendar(input: unknown): Promise<string> {
  const first = calendarUrl(input);
  if (!first) throw new CalendarFetchError("Dit is geen bruikbaar agenda-adres. Plak het volledige adres; het begint met https:// of webcal://.");
  let url: URL = first;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const r = await getOnce(url, signal);
      if (r.status >= 300 && r.status < 400) {
        const next: URL | null = r.location ? calendarUrl(new URL(r.location, url).toString()) : null;
        if (!next) break;
        url = next;
        continue;
      }
      if (r.status === 404 || r.status === 410) throw new CalendarFetchError("Op dit adres staat (niet meer) een agenda. Publiceer je agenda opnieuw en kopieer het nieuwe adres.");
      if (r.status === 401 || r.status === 403) throw new CalendarFetchError("Deze agenda is niet openbaar op dit adres. Gebruik het gepubliceerde of geheime adres (zie hieronder).");
      if (r.status !== 200 || r.body === undefined) throw new CalendarFetchError("De agenda kon niet worden opgehaald. Probeer het later nog eens.");
      return r.body;
    }
    throw new CalendarFetchError("Dit adres stuurt te vaak door; de agenda kon niet worden opgehaald.");
  } catch (err) {
    if (err instanceof CalendarFetchError) throw err;
    if ((err as { code?: string }).code === "EBLOCKED") throw new CalendarFetchError("Dit adres kan niet worden opgehaald.");
    if ((err as { name?: string }).name === "TimeoutError" || (err as { name?: string }).name === "AbortError") {
      throw new CalendarFetchError("Het ophalen duurde te lang. Probeer het later nog eens.");
    }
    throw new CalendarFetchError("De agenda kon niet worden opgehaald. Controleer het adres.");
  }
}
