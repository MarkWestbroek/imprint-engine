import { z } from "zod";
import { Access, Locale, assetSrc } from "@imprint/content-core";
import { DEFAULT_ZONE, isTimeZone } from "./href";
import { parseCoordinates } from "./places";

/**
 * An event in the agenda (design/communities.md §4.5, step a): when, where,
 * what, and the links around it. Signing up (komt / misschien / komt niet)
 * is step b and personal data: it will live next to memberships, not here.
 * `rsvp` and `maxAttendees` are kept from the source so that step has them.
 */
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)?$/;

/** One kind of ticket (needs the payments plugin): sold on the event's page. */
export const TicketType = z.object({
  /** Counts what was sold: do not change it once the sale has begun. */
  code: z.string().regex(/^[a-z0-9-]{1,40}$/, "Use lowercase letters, digits and dashes, for example regular"),
  name: z.string().min(1).max(120),
  /** In euros, as text: "25" or "25.00"; "0" is a free ticket. */
  price: z.string().regex(/^\d{1,5}([.,]\d{2})?$/, "Use euros, for example 25 or 25.00"),
  /** How many there are; empty = no limit of its own. */
  quantity: z.number().int().positive().optional(),
});
export type TicketType = z.infer<typeof TicketType>;

/** What the form says when a date is not a date and time. */
const WHEN_HINT = "Choose a date and a time (is the time not known yet? choose any time and tick timeToCome)";

export const EventSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  lang: Locale.default("en"),
  access: Access.default("public"),
  title: z.string().min(1),
  summary: z.string().default(""),
  body: z.string().default(""),
  /** Start, ISO 8601 with offset (e.g. 2026-11-30T15:00+01:00). */
  start: z.string().regex(ISO_DATETIME, WHEN_HINT).meta({ "x-imprint": { datetime: true } }),
  /** End, same form; empty = no end given. */
  end: z
    .string()
    .regex(ISO_DATETIME, WHEN_HINT)
    .or(z.literal(""))
    .default("")
    .meta({ "x-imprint": { datetime: true } }),
  /** The day is known, the time not yet: the agenda shows the day and "time to be announced"; the time in start and end is not shown. */
  timeToCome: z.boolean().default(false),
  /** Place as written ("Utrecht, Jaarbeurs", "Teams"). */
  location: z.string().default(""),
  address: z.string().default(""),
  /** A map or venue link. */
  locationLink: z.string().default(""),
  /** Where it is on the map: "latitude, longitude", as a map site copies it ("42.6977, 23.3219"); empty = not on the map. */
  coordinates: z
    .string()
    .refine((v) => v.trim() === "" || parseCoordinates(v) !== null, "Use \"latitude, longitude\", for example 52.0907, 5.1214")
    .default(""),
  /** The time zone of the place (IANA name, "Europe/Sofia"): the times are shown as the clock there says. */
  timeZone: z
    .string()
    .refine((v) => v === "" || isTimeZone(v), "Use a time zone name, for example Europe/Sofia")
    .default(DEFAULT_ZONE),
  /** The event's own page elsewhere (the organiser's site). */
  externalLink: z.string().default(""),
  /** Tickets sold elsewhere. */
  ticketLink: z.string().default(""),
  /** Tickets sold on this site; `maxAttendees` limits all kinds together. */
  tickets: z
    .array(TicketType)
    .refine((list) => new Set(list.map((t) => t.code)).size === list.length, "Give every ticket kind its own code")
    .default([])
    .meta({ "x-imprint": { rows: true } }),
  /** Online attendance is possible (a video call, a stream). */
  online: z.boolean().default(false),
  /** Display name of the organiser. */
  organizer: z.string().default(""),
  /** The account that made it, when a member did (set by the engine; the policy's "own work"). */
  author: z.string().default(""),
  /** Sign-up asked for (step b); informational until then. */
  rsvp: z.boolean().default(false),
  maxAttendees: z.number().int().positive().optional(),
  /** A repeat rule as text ("elke 2 weken op maandag, t/m 1 december 2026"); the occurrences are not expanded. */
  repeat: z.string().default(""),
  tags: z.array(z.string()).default([]),
  /** Slug of the group this event belongs to; empty = the site itself. */
  group: z.string().default(""),
  /** A library asset (`asset:<slug>`), a URL, or a path under public/. */
  image: assetSrc().optional(),
});
export type Event = z.infer<typeof EventSchema>;
