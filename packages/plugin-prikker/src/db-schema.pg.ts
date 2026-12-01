import { bigint, bigserial, boolean, index, integer, pgTable, primaryKey, text, timestamp, varchar } from "drizzle-orm/pg-core";

/**
 * The prikker's own tables (design/prikker-en-agenda-delen.md §4.2,
 * design/plugin-opslag.md). Not bitemporal on purpose: a poll is personal
 * data with a retention period and is removed for good — `delete_after`,
 * then gone, answers and participants with it (`on delete cascade`).
 *
 * Secrets are never stored, only their SHA-256: the participant link, the
 * management link, a participant's edit link and the mail confirmation.
 * Times are UTC (`timestamptz`); a whole day is a date (`YYYY-MM-DD`), not
 * a moment, so it does not shift between zones.
 */
const ts = (name: string) => timestamp(name, { withTimezone: true, precision: 3, mode: "date" });

export const prikkerPolls = pgTable(
  "prikker_polls",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    publicHash: varchar("public_hash", { length: 64 }).notNull().unique(),
    adminHash: varchar("admin_hash", { length: 64 }).notNull().unique(),
    /**
     * pending (made without a verified account: waits until the organiser
     * opens the management link, which only went out by mail) · open · closed
     */
    status: varchar("status", { length: 16 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull().default(""),
    location: varchar("location", { length: 200 }).notNull().default(""),
    online: boolean("online").notNull().default(false),
    /** Minutes; null for whole days. */
    durationMinutes: integer("duration_minutes"),
    /** The organiser's IANA zone, e.g. Europe/Amsterdam. */
    timeZone: varchar("time_zone", { length: 64 }).notNull(),
    /** yes-no · yes-maybe-no */
    answerKind: varchar("answer_kind", { length: 16 }).notNull(),
    /** Participants see each other's names and answers. */
    showAnswers: boolean("show_answers").notNull().default(true),
    requireEmail: boolean("require_email").notNull().default(false),
    closesAt: ts("closes_at"),
    chosenOptionId: bigint("chosen_option_id", { mode: "number" }),
    organizerName: varchar("organizer_name", { length: 80 }).notNull(),
    organizerEmail: varchar("organizer_email", { length: 254 }).notNull(),
    /** The account that made it, when made signed in. */
    organizerUser: varchar("organizer_user", { length: 64 }),
    createdAt: ts("created_at").notNull(),
    confirmedAt: ts("confirmed_at"),
    updatedAt: ts("updated_at").notNull(),
    /** Retention: after this the poll is removed for good. */
    deleteAfter: ts("delete_after").notNull(),
  },
  (t) => [index("idx_prikker_polls_delete_after").on(t.deleteAfter), index("idx_prikker_polls_organizer_user").on(t.organizerUser)]
);

export const prikkerOptions = pgTable(
  "prikker_options",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    pollId: bigint("poll_id", { mode: "number" })
      .notNull()
      .references(() => prikkerPolls.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    /** A moment: start (and end) in UTC … */
    startsAt: ts("starts_at"),
    endsAt: ts("ends_at"),
    /** … or a whole day. */
    day: varchar("day", { length: 10 }),
    maxParticipants: integer("max_participants"),
  },
  (t) => [index("idx_prikker_options_poll").on(t.pollId)]
);

export const prikkerParticipants = pgTable(
  "prikker_participants",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    pollId: bigint("poll_id", { mode: "number" })
      .notNull()
      .references(() => prikkerPolls.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    email: varchar("email", { length: 254 }),
    note: varchar("note", { length: 500 }).notNull().default(""),
    editHash: varchar("edit_hash", { length: 64 }).notNull().unique(),
    userName: varchar("user_name", { length: 64 }),
    createdAt: ts("created_at").notNull(),
    updatedAt: ts("updated_at").notNull(),
  },
  (t) => [index("idx_prikker_participants_poll").on(t.pollId)]
);

export const prikkerAnswers = pgTable(
  "prikker_answers",
  {
    participantId: bigint("participant_id", { mode: "number" })
      .notNull()
      .references(() => prikkerParticipants.id, { onDelete: "cascade" }),
    optionId: bigint("option_id", { mode: "number" })
      .notNull()
      .references(() => prikkerOptions.id, { onDelete: "cascade" }),
    /** yes · maybe · no */
    answer: varchar("answer", { length: 8 }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.participantId, t.optionId] }), index("idx_prikker_answers_option").on(t.optionId)]
);
