/**
 * An appointment request as a calendar invitation (RFC 5545/5546,
 * `METHOD:REQUEST`): the owner's mail program shows it with Accept /
 * Tentative / Decline, and accepting puts it in the owner's calendar. So the
 * site never writes into anyone's calendar, and needs no rights to.
 *
 * The visitor is the organiser, the owner the invited one: the owner's
 * answer then goes to the visitor by itself. Pure text, no dependencies.
 */
export type InviteInput = {
  /** Stable per request, e.g. `afspraak-42@agendaas.nl`. */
  uid: string;
  /** UTC ms. */
  start: number;
  end: number;
  /** When the request was made (DTSTAMP). */
  stamp: number;
  summary: string;
  description?: string;
  location?: string;
  organizer: { name: string; email: string };
  attendee: { name: string; email: string };
};

const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

/** TEXT value: backslash, semicolon, comma and newline escaped; other control characters dropped. */
export function icsText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/** A parameter value (CN): quoted, so no quotes, and nothing that ends the line. */
function icsParam(value: string): string {
  // eslint-disable-next-line no-control-regex
  return `"${value.replace(/[\u0000-\u001f\u007f"]/g, "").trim()}"`;
}

/** Lines of at most 75 octets (RFC 5545 §3.1), continued with a space; never splits a character. */
export function foldLine(line: string): string {
  const bytes = new TextEncoder();
  let out = "";
  let size = 0;
  for (const ch of line) {
    const n = bytes.encode(ch).length;
    if (size + n > 75) {
      out += "\r\n ";
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
}

/** Strict on purpose: the address lands in a calendar property and a mail header. */
export const INVITE_EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

export function inviteIcs(i: InviteInput): string {
  if (!INVITE_EMAIL_RE.test(i.organizer.email) || !INVITE_EMAIL_RE.test(i.attendee.email)) throw new Error("invite: not a mail address");
  const lines = [
    "BEGIN:VCALENDAR",
    "PRODID:-//Imprint//Agendaas//NL",
    "VERSION:2.0",
    "CALSCALE:GREGORIAN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `UID:${icsText(i.uid)}`,
    `DTSTAMP:${utc(i.stamp)}`,
    `DTSTART:${utc(i.start)}`,
    `DTEND:${utc(i.end)}`,
    `SUMMARY:${icsText(i.summary)}`,
    ...(i.description ? [`DESCRIPTION:${icsText(i.description)}`] : []),
    ...(i.location ? [`LOCATION:${icsText(i.location)}`] : []),
    `ORGANIZER;CN=${icsParam(i.organizer.name)}:mailto:${i.organizer.email}`,
    `ATTENDEE;CN=${icsParam(i.attendee.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${i.attendee.email}`,
    "SEQUENCE:0",
    "STATUS:CONFIRMED",
    "TRANSP:OPAQUE",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
