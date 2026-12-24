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
  /** Stable per appointment, e.g. `afspraak-42@agendaas.nl`: a later message with the same UID updates it. */
  uid: string;
  /**
   * REQUEST asks the attendee to answer; CANCEL takes the appointment away;
   * PUBLISH is a copy to put in one's own calendar (no attendee, no answer).
   */
  method?: "REQUEST" | "CANCEL" | "PUBLISH";
  /** Counts up with every change to the same UID (RFC 5546); a calendar ignores a lower one. */
  sequence?: number;
  /** UTC ms. Ignored when `day` is given. */
  start: number;
  end: number;
  /** A whole day (`YYYY-MM-DD`) instead of a moment: a date, the same in every zone. */
  day?: string;
  /** When this message was made (DTSTAMP). */
  stamp: number;
  summary: string;
  description?: string;
  location?: string;
  organizer: { name: string; email: string };
  /** Absent for PUBLISH. */
  attendee?: { name: string; email: string };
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

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function inviteIcs(i: InviteInput): string {
  const method = i.method ?? "REQUEST";
  if (!INVITE_EMAIL_RE.test(i.organizer.email) || (i.attendee && !INVITE_EMAIL_RE.test(i.attendee.email))) throw new Error("invite: not a mail address");
  if (method !== "PUBLISH" && !i.attendee) throw new Error("invite: an attendee is needed");
  if (i.day && !DAY_RE.test(i.day)) throw new Error("invite: not a date");
  const dayAfter = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const when = i.day
    ? [`DTSTART;VALUE=DATE:${i.day.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${dayAfter(i.day).replace(/-/g, "")}`]
    : [`DTSTART:${utc(i.start)}`, `DTEND:${utc(i.end)}`];
  const lines = [
    "BEGIN:VCALENDAR",
    "PRODID:-//Imprint//Agendaas//NL",
    "VERSION:2.0",
    "CALSCALE:GREGORIAN",
    `METHOD:${method}`,
    "BEGIN:VEVENT",
    `UID:${icsText(i.uid)}`,
    `DTSTAMP:${utc(i.stamp)}`,
    ...when,
    `SUMMARY:${icsText(i.summary)}`,
    ...(i.description ? [`DESCRIPTION:${icsText(i.description)}`] : []),
    ...(i.location ? [`LOCATION:${icsText(i.location)}`] : []),
    `ORGANIZER;CN=${icsParam(i.organizer.name)}:mailto:${i.organizer.email}`,
    ...(i.attendee && method !== "PUBLISH"
      ? [`ATTENDEE;CN=${icsParam(i.attendee.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=${method === "REQUEST" ? "TRUE" : "FALSE"}:mailto:${i.attendee.email}`]
      : []),
    `SEQUENCE:${Math.max(0, Math.floor(i.sequence ?? 0))}`,
    `STATUS:${method === "CANCEL" ? "CANCELLED" : "CONFIRMED"}`,
    "TRANSP:OPAQUE",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
