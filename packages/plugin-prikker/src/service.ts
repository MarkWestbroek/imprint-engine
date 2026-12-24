import { createHash } from "node:crypto";
import { ANSWER_KINDS, ANSWERS, type Answer, type AnswerKind, type AnswerRow, type NewOption, type OptionRow, type ParticipantRow, type PollRow, type PrikkerStore } from "./store";
import { bestIds, rankIds } from "./rank";
import { PENDING_DAYS, RETENTION_DAYS } from "./retention";
import { hashToken, isToken, newToken } from "./tokens";
import { W } from "./words";

/**
 * The prikker's rules (plan §4), over any `PrikkerStore`. React-free and
 * Next-free: actions.ts adds the session, mail and rate limits around it.
 *
 * Three secrets per poll, never stored, only hashed:
 *  - the management token (organiser), which also confirms a poll made
 *    without a verified account — it only ever went out by mail;
 *  - the participant token, derived from the management token, so the
 *    organiser can always show the link to share without it being stored;
 *  - per participant an edit token, to change or withdraw their answers.
 */

export { PENDING_DAYS, RETENTION_DAYS };
export const MAX_OPTIONS = 60;
const DAY_MS = 86_400_000;

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export type OptionInput = { start: string; end?: string } | { day: string };

export type CreateInput = {
  title: string;
  description?: string;
  location?: string;
  online?: boolean;
  /** Minutes, for moments; ignored for whole days. */
  durationMinutes?: number | null;
  /** The organiser's IANA zone. */
  timeZone: string;
  answerKind?: AnswerKind;
  showAnswers?: boolean;
  requireEmail?: boolean;
  /** ISO moment after which no more answers are taken. */
  closesAt?: string | null;
  maxParticipants?: number | null;
  organizerName: string;
  organizerEmail: string;
  options: OptionInput[];
};

/** Who makes it: an account with a verified address makes an open poll; anyone else a pending one, until the mailed link is opened. */
export type Maker = { verifiedUser?: string };

export type Created = { adminToken: string; publicToken: string; pending: boolean };

/** What the organiser may change afterwards. Absent = leave as it is. */
export type EditInput = {
  title?: string;
  description?: string;
  location?: string;
  online?: boolean;
  /** ISO moment, or null to take the closing date away. */
  closesAt?: string | null;
  /** More moments, of the kind the poll already has (whole days or moments with a time). */
  addOptions?: OptionInput[];
};

export type RespondInput = { name: string; email?: string; note?: string; answers: Record<string, Answer> };

export type Counts = Record<Answer, number>;
export type OptionView = {
  id: number;
  startsAt: string | null;
  endsAt: string | null;
  day: string | null;
  maxParticipants: number | null;
  counts: Counts | null;
  full: boolean;
};
export type ParticipantView = { name: string; note: string; answers: Record<string, Answer> };
export type PollView = {
  title: string;
  description: string;
  location: string;
  online: boolean;
  durationMinutes: number | null;
  timeZone: string;
  answerKind: AnswerKind;
  showAnswers: boolean;
  requireEmail: boolean;
  /** Open for answers right now (status open and not past `closesAt`). */
  open: boolean;
  closesAt: string | null;
  chosenOptionId: number | null;
  organizerName: string;
  options: OptionView[];
  /** Empty when the organiser hid the answers. */
  participants: ParticipantView[];
  participantCount: number;
  mine: (ParticipantView & { email: string | null }) | null;
};
export type ManageView = Omit<PollView, "mine"> & {
  status: "open" | "closed";
  publicToken: string;
  /** Option ids, best first: most yes, then most maybe, then fewest no, then the order entered (`rank.ts`). */
  ranking: number[];
  /** Every option equal to the best one; empty when nobody can make any (`rank.ts`). */
  best: number[];
  /** Participants who left an address (for the invitation, phase 2). */
  withEmail: number;
  /** The invitation that is out: for which moment and since when; null when none is. */
  invited: { optionId: number; at: string } | null;
  /** This visit confirmed the poll (the first opening of the mailed link). */
  confirmedNow: boolean;
  deleteAfter: string;
};

/** What an invitation (or its cancellation) needs; the mails are made in actions.ts. */
export type Outgoing = {
  /** Stable per poll; the site's host is added to make the UID. */
  uidSeed: string;
  sequence: number;
  title: string;
  description: string;
  location: string;
  timeZone: string;
  organizer: { name: string; email: string };
  moment: { startsAt: Date | null; endsAt: Date | null; day: string | null };
  recipients: { name: string; email: string }[];
};
export type Reminder = { title: string; organizerName: string; organizerEmail: string; closesAt: Date; timeZone: string; participantCount: number };
/** A calendar takes an update only with a higher SEQUENCE; this caps how often one poll can mail everyone. */
export const MAX_INVITE_ROUNDS = 10;
/** The organiser is reminded this long before the closing date. */
export const REMIND_HOURS = 24;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

/** The participant token that belongs to a management token. */
export function publicTokenFor(adminToken: string): string {
  return createHash("sha256").update(`prikker-public:${adminToken}`).digest().subarray(0, 16).toString("base64url");
}

export function validTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return zone.length <= 64;
  } catch {
    return false;
  }
}

function validDay(day: string): boolean {
  if (!DAY_RE.test(day)) return false;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}

function parseMoment(iso: unknown): Date | null {
  if (typeof iso !== "string" || iso.length > 40) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** The end of an option in time, for retention and "is it over". A whole day ends at the end of that day anywhere (+14h covers every zone). */
function optionEnd(o: Pick<OptionRow, "startsAt" | "endsAt" | "day">): number {
  if (o.day) return new Date(`${o.day}T00:00:00Z`).getTime() + DAY_MS + 14 * 3_600_000;
  return (o.endsAt ?? o.startsAt)!.getTime();
}

function deleteAfterOf(options: Pick<OptionRow, "startsAt" | "endsAt" | "day">[], closesAt: Date | null): Date {
  const last = Math.max(...options.map(optionEnd), closesAt?.getTime() ?? 0);
  return new Date(last + RETENTION_DAYS * DAY_MS);
}

type ParsedOptions = { error: string } | { options: NewOption[] };

function parseOptions(input: OptionInput[], durationMinutes: number | null, maxParticipants: number | null, now: Date): ParsedOptions {
  if (!Array.isArray(input) || input.length === 0) return { error: "Stel minstens één moment voor." };
  if (input.length > MAX_OPTIONS) return { error: `Hooguit ${MAX_OPTIONS} momenten.` };
  const days = input.every((o) => o && typeof o === "object" && "day" in o);
  const moments = input.every((o) => o && typeof o === "object" && "start" in o);
  if (!days && !moments) return { error: "Kies óf hele dagen óf momenten met een tijd, niet door elkaar." };
  const seen = new Set<string>();
  const out: NewOption[] = [];
  const horizon = now.getTime() + 2 * 365 * DAY_MS;
  for (const o of input) {
    if ("day" in o) {
      if (!validDay(o.day)) return { error: `Geen geldige datum: ${String(o.day).slice(0, 20)}.` };
      if (optionEnd({ day: o.day, startsAt: null, endsAt: null }) < now.getTime()) return { error: `${o.day} ligt in het verleden.` };
      if (new Date(o.day).getTime() > horizon) return { error: "Momenten liggen hooguit twee jaar vooruit." };
      if (seen.has(o.day)) continue;
      seen.add(o.day);
      out.push({ position: out.length, day: o.day, startsAt: null, endsAt: null, maxParticipants });
    } else {
      const start = parseMoment(o.start);
      if (!start) return { error: "Een van de momenten heeft geen geldige tijd." };
      const end = o.end ? parseMoment(o.end) : durationMinutes ? new Date(start.getTime() + durationMinutes * 60_000) : null;
      if (o.end && !end) return { error: "Een van de eindtijden klopt niet." };
      if (end && end.getTime() <= start.getTime()) return { error: "Een moment eindigt voor het begint." };
      if (start.getTime() < now.getTime()) return { error: "Een van de momenten ligt in het verleden." };
      if (start.getTime() > horizon) return { error: "Momenten liggen hooguit twee jaar vooruit." };
      const key = `${start.toISOString()}/${end?.toISOString() ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ position: 0, day: null, startsAt: start, endsAt: end, maxParticipants });
    }
  }
  if (moments) {
    out.sort((a, b) => a.startsAt!.getTime() - b.startsAt!.getTime());
    out.forEach((o, i) => (o.position = i));
  } else {
    out.sort((a, b) => a.day!.localeCompare(b.day!));
    out.forEach((o, i) => (o.position = i));
  }
  return { options: out };
}

export class PrikkerService {
  constructor(
    private readonly store: PrikkerStore,
    private readonly now: () => Date = () => new Date()
  ) {}

  async create(input: CreateInput, maker: Maker = {}): Promise<Result<Created>> {
    const now = this.now();
    const title = text(input?.title, 160);
    if (title.length < 2) return fail("Geef een titel van minstens twee tekens.");
    const description = String(input.description ?? "").trim();
    if (description.length > 5000) return fail("De toelichting is te lang (hooguit 5.000 tekens).");
    const organizerName = text(input.organizerName, 80);
    if (!organizerName) return fail("Vul je naam in.");
    const organizerEmail = text(input.organizerEmail, 254).toLowerCase();
    if (!EMAIL_RE.test(organizerEmail)) return fail("Vul een geldig e-mailadres in; daar komt de beheerlink naartoe.");
    if (!validTimeZone(String(input.timeZone ?? ""))) return fail("Onbekende tijdzone.");
    const answerKind: AnswerKind = ANSWER_KINDS.includes(input.answerKind as AnswerKind) ? input.answerKind! : "yes-maybe-no";
    const duration = input.durationMinutes == null ? null : Math.round(Number(input.durationMinutes));
    if (duration !== null && !(duration >= 5 && duration <= 24 * 60)) return fail("De duur ligt tussen 5 minuten en 24 uur.");
    const max = input.maxParticipants == null ? null : Math.round(Number(input.maxParticipants));
    if (max !== null && !(max >= 1 && max <= 10_000)) return fail("Het maximum per moment is minstens 1.");
    const parsed = parseOptions(input.options, duration, max, now);
    if ("error" in parsed) return fail(parsed.error);
    const isDays = parsed.options[0]!.day !== null;
    let closesAt: Date | null = null;
    if (input.closesAt) {
      closesAt = parseMoment(input.closesAt);
      if (!closesAt) return fail("De sluitdatum klopt niet.");
      if (closesAt.getTime() <= now.getTime()) return fail("De sluitdatum ligt in het verleden.");
    }

    const adminToken = newToken();
    const publicToken = publicTokenFor(adminToken);
    const pending = !maker.verifiedUser;
    await this.store.deleteExpired(now);
    await this.store.insertPoll(
      {
        publicHash: hashToken(publicToken),
        adminHash: hashToken(adminToken),
        status: pending ? "pending" : "open",
        title,
        description,
        location: text(input.location, 200),
        online: !!input.online,
        durationMinutes: isDays ? null : duration,
        timeZone: input.timeZone,
        answerKind,
        showAnswers: input.showAnswers !== false,
        requireEmail: !!input.requireEmail,
        closesAt,
        chosenOptionId: null,
        organizerName,
        organizerEmail,
        organizerUser: maker.verifiedUser ?? null,
        createdAt: now,
        confirmedAt: pending ? null : now,
        updatedAt: now,
        deleteAfter: pending ? new Date(now.getTime() + PENDING_DAYS * DAY_MS) : deleteAfterOf(parsed.options, closesAt),
        inviteSequence: 0,
        invitedAt: null,
        invitedOptionId: null,
        remindedAt: null,
      },
      parsed.options
    );
    return { ok: true, adminToken, publicToken, pending };
  }

  private async byPublic(token: unknown): Promise<PollRow | null> {
    if (!isToken(token)) return null;
    const poll = await this.store.pollByPublicHash(hashToken(token));
    return poll && poll.deleteAfter.getTime() > this.now().getTime() ? poll : null;
  }

  private async byAdmin(token: unknown): Promise<PollRow | null> {
    if (!isToken(token)) return null;
    const poll = await this.store.pollByAdminHash(hashToken(token));
    return poll && poll.deleteAfter.getTime() > this.now().getTime() ? poll : null;
  }

  private isOpen(poll: PollRow): boolean {
    return poll.status === "open" && (!poll.closesAt || poll.closesAt.getTime() > this.now().getTime());
  }

  private async participantOf(poll: PollRow, editToken: unknown): Promise<ParticipantRow | null> {
    if (!isToken(editToken)) return null;
    const p = await this.store.participantByEditHash(hashToken(editToken));
    return p && p.pollId === poll.id ? p : null;
  }

  /** In time order: moments added later land where they belong, not at the end. */
  private async optionsInTime(pollId: number): Promise<OptionRow[]> {
    const key = (o: OptionRow) => o.day ?? o.startsAt!.toISOString();
    return (await this.store.optionsOf(pollId)).sort((a, b) => key(a).localeCompare(key(b)) || a.position - b.position);
  }

  private async assemble(poll: PollRow, withParticipants: boolean) {
    const [options, participants, answers] = await Promise.all([this.optionsInTime(poll.id), this.store.participantsOf(poll.id), this.store.answersOf(poll.id)]);
    const byParticipant = new Map<number, Record<string, Answer>>();
    for (const a of answers) {
      const m = byParticipant.get(a.participantId) ?? {};
      m[String(a.optionId)] = a.answer;
      byParticipant.set(a.participantId, m);
    }
    const counts = new Map<number, Counts>(options.map((o) => [o.id, { yes: 0, maybe: 0, no: 0 }]));
    for (const a of answers) counts.get(a.optionId)![a.answer]++;
    const optionViews: OptionView[] = options.map((o) => ({
      id: o.id,
      startsAt: o.startsAt?.toISOString() ?? null,
      endsAt: o.endsAt?.toISOString() ?? null,
      day: o.day,
      maxParticipants: o.maxParticipants,
      counts: withParticipants ? counts.get(o.id)! : null,
      full: o.maxParticipants !== null && counts.get(o.id)!.yes >= o.maxParticipants,
    }));
    const view = (p: ParticipantRow): ParticipantView => ({ name: p.name, note: p.note, answers: byParticipant.get(p.id) ?? {} });
    const base = {
      title: poll.title,
      description: poll.description,
      location: poll.location,
      online: poll.online,
      durationMinutes: poll.durationMinutes,
      timeZone: poll.timeZone,
      answerKind: poll.answerKind,
      showAnswers: poll.showAnswers,
      requireEmail: poll.requireEmail,
      open: this.isOpen(poll),
      closesAt: poll.closesAt?.toISOString() ?? null,
      chosenOptionId: poll.chosenOptionId,
      organizerName: poll.organizerName,
      options: optionViews,
      participants: withParticipants ? participants.map(view) : [],
      participantCount: participants.length,
    };
    return { base, options, participants, counts, view, byParticipant };
  }

  /** What a participant sees through the shared link (and their own answers, with their edit token). */
  async view(publicToken: unknown, editToken?: unknown): Promise<Result<{ poll: PollView }>> {
    const poll = await this.byPublic(publicToken);
    if (!poll) return fail(`${W.This} bestaat niet (meer). Controleer de link.`);
    if (poll.status === "pending") return fail(`De organisator heeft ${W.this} nog niet bevestigd. Probeer het later nog eens.`);
    const { base, participants, view } = await this.assemble(poll, poll.showAnswers);
    const me = await this.participantOf(poll, editToken);
    const mine = me ? { ...view(me), email: participants.find((p) => p.id === me.id)?.email ?? null } : null;
    return { ok: true, poll: { ...base, mine } };
  }

  /** The moments of an open poll, for reading a participant's calendar against (`calendarFromUrl`). */
  async momentsFor(publicToken: unknown): Promise<Result<{ moments: { id: number; startsAt: string | null; endsAt: string | null; day: string | null }[]; durationMinutes: number | null; timeZone: string }>> {
    const poll = await this.byPublic(publicToken);
    if (!poll || poll.status === "pending") return fail(`${W.This} bestaat niet (meer).`);
    if (!this.isOpen(poll)) return fail(`${W.This} is gesloten; antwoorden kan niet meer.`);
    const options = await this.optionsInTime(poll.id);
    const moments = options.map((o) => ({ id: o.id, startsAt: o.startsAt?.toISOString() ?? null, endsAt: o.endsAt?.toISOString() ?? null, day: o.day }));
    return { ok: true, moments, durationMinutes: poll.durationMinutes, timeZone: poll.timeZone };
  }

  /** Answer (or change one's answers, with the edit token). Returns the edit token: new for a new participant, the same one back otherwise. */
  async respond(publicToken: unknown, input: RespondInput, editToken?: unknown, userName?: string): Promise<Result<{ editToken: string; isNew: boolean }>> {
    const poll = await this.byPublic(publicToken);
    if (!poll || poll.status === "pending") return fail(`${W.This} bestaat niet (meer).`);
    if (!this.isOpen(poll)) return fail(`${W.This} is gesloten; antwoorden kan niet meer.`);
    const name = text(input?.name, 80);
    if (!name) return fail("Vul je naam in.");
    const email = text(input.email, 254).toLowerCase() || null;
    if (email && !EMAIL_RE.test(email)) return fail("Dat e-mailadres klopt niet.");
    if (poll.requireEmail && !email) return fail("De organisator vraagt om een e-mailadres.");
    const note = text(input.note, 500);
    const options = await this.store.optionsOf(poll.id);
    const allowed: readonly Answer[] = poll.answerKind === "yes-no" ? ["yes", "no"] : ANSWERS;
    const answers: Omit<AnswerRow, "participantId">[] = [];
    for (const o of options) {
      const a = input.answers?.[String(o.id)];
      if (a === undefined) continue;
      if (!allowed.includes(a)) return fail("Een antwoord klopt niet.");
      answers.push({ optionId: o.id, answer: a });
    }
    if (answers.length === 0) return fail("Geef bij minstens één moment antwoord.");
    const me = await this.participantOf(poll, editToken);

    const limited = options.filter((o) => o.maxParticipants !== null);
    if (limited.length) {
      const all = await this.store.answersOf(poll.id);
      for (const o of limited) {
        const wantsYes = answers.some((a) => a.optionId === o.id && a.answer === "yes");
        if (!wantsYes) continue;
        const hadYes = me ? all.some((a) => a.participantId === me.id && a.optionId === o.id && a.answer === "yes") : false;
        const yes = all.filter((a) => a.optionId === o.id && a.answer === "yes").length;
        if (!hadYes && yes >= o.maxParticipants!) return fail("Een van de momenten is vol; kies daar 'nee' of 'misschien'.");
      }
    }

    const now = this.now();
    if (me) {
      await this.store.updateParticipant(me.id, { name, email, note, updatedAt: now }, answers);
      return { ok: true, editToken: editToken as string, isNew: false };
    }
    const token = newToken();
    await this.store.insertParticipant({ pollId: poll.id, name, email, note, editHash: hashToken(token), userName: userName ?? null, createdAt: now, updatedAt: now }, answers);
    return { ok: true, editToken: token, isNew: true };
  }

  /** A participant takes their answers back (and their name and address with them). */
  async withdraw(publicToken: unknown, editToken: unknown): Promise<Result> {
    const poll = await this.byPublic(publicToken);
    if (!poll) return fail(`${W.This} bestaat niet (meer).`);
    const me = await this.participantOf(poll, editToken);
    if (!me) return fail("Je antwoord is niet gevonden.");
    await this.store.deleteParticipant(me.id);
    return { ok: true };
  }

  /** The organiser's overview. The first opening of a pending poll confirms it. */
  async manage(adminToken: unknown): Promise<Result<{ poll: ManageView; organizerEmail: string }>> {
    let poll = await this.byAdmin(adminToken);
    if (!poll) return fail(`Deze beheerlink klopt niet, of ${W.the} is al verwijderd.`);
    let confirmedNow = false;
    if (poll.status === "pending") {
      const now = this.now();
      const options = await this.store.optionsOf(poll.id);
      const patch = { status: "open" as const, confirmedAt: now, updatedAt: now, deleteAfter: deleteAfterOf(options, poll.closesAt) };
      await this.store.updatePoll(poll.id, patch);
      poll = { ...poll, ...patch };
      confirmedNow = true;
    }
    const { base, options, participants, counts } = await this.assemble(poll, true);
    const tally = (o: OptionRow) => counts.get(o.id)!;
    const ranking = rankIds(options, tally);
    const best = bestIds(options, tally);
    return {
      ok: true,
      organizerEmail: poll.organizerEmail,
      poll: {
        ...base,
        status: poll.status === "closed" ? "closed" : "open",
        publicToken: publicTokenFor(adminToken as string),
        ranking,
        best,
        withEmail: participants.filter((p) => p.email).length,
        invited: poll.invitedOptionId !== null && poll.invitedAt ? { optionId: poll.invitedOptionId, at: poll.invitedAt.toISOString() } : null,
        confirmedNow,
        deleteAfter: poll.deleteAfter.toISOString(),
      },
    };
  }

  private outgoing(poll: PollRow, option: OptionRow, sequence: number, recipients: ParticipantRow[]): Outgoing {
    return {
      uidSeed: poll.publicHash.slice(0, 24),
      sequence,
      title: poll.title,
      description: poll.description,
      location: [poll.location, poll.online ? "online" : ""].filter(Boolean).join(" / "),
      timeZone: poll.timeZone,
      organizer: { name: poll.organizerName, email: poll.organizerEmail },
      moment: { startsAt: option.startsAt, endsAt: option.endsAt ?? (option.startsAt ? new Date(option.startsAt.getTime() + (poll.durationMinutes ?? 60) * 60_000) : null), day: option.day },
      recipients: recipients.filter((p) => p.email).map((p) => ({ name: p.name, email: p.email! })),
    };
  }

  /**
   * The invitation for the chosen moment, to everyone who left an address
   * (phase 2). Returns what to mail and counts the message: the same UID
   * with a higher SEQUENCE, so sending again after picking another moment
   * moves the appointment in everyone's calendar instead of adding one.
   */
  async beginInvite(adminToken: unknown): Promise<Result<{ invite: Outgoing }>> {
    const poll = await this.byAdmin(adminToken);
    if (!poll || poll.status === "pending") return fail("Deze beheerlink klopt niet.");
    if (poll.chosenOptionId === null) return fail("Kies eerst een moment.");
    if (poll.inviteSequence >= MAX_INVITE_ROUNDS) return fail("De uitnodiging is al te vaak verstuurd.");
    const option = (await this.store.optionsOf(poll.id)).find((o) => o.id === poll.chosenOptionId);
    if (!option) return fail("Het gekozen moment bestaat niet meer.");
    const now = this.now();
    const invite = this.outgoing(poll, option, poll.inviteSequence, await this.store.participantsOf(poll.id));
    await this.store.updatePoll(poll.id, { inviteSequence: poll.inviteSequence + 1, invitedAt: now, invitedOptionId: option.id, updatedAt: now });
    return { ok: true, invite };
  }

  /** Take the invitation that is out back (the organiser undid the choice): the same UID, as a cancellation. */
  async beginCancel(adminToken: unknown): Promise<Result<{ invite: Outgoing }>> {
    const poll = await this.byAdmin(adminToken);
    if (!poll || poll.status === "pending") return fail("Deze beheerlink klopt niet.");
    if (poll.invitedOptionId === null) return fail("Er is geen uitnodiging verstuurd.");
    const option = (await this.store.optionsOf(poll.id)).find((o) => o.id === poll.invitedOptionId);
    if (!option) return fail("Het moment van de uitnodiging bestaat niet meer.");
    const now = this.now();
    const invite = this.outgoing(poll, option, poll.inviteSequence, await this.store.participantsOf(poll.id));
    await this.store.updatePoll(poll.id, { inviteSequence: poll.inviteSequence + 1, invitedAt: null, invitedOptionId: null, updatedAt: now });
    return { ok: true, invite };
  }

  /**
   * Polls that close within `REMIND_HOURS`, each once: the organiser hears
   * how many answered, while there is still time to send the link round
   * again. Participants are not mailed: who didn't answer left no address.
   */
  async dueReminders(): Promise<Reminder[]> {
    const now = this.now();
    const due = await this.store.pollsClosingBetween(now, new Date(now.getTime() + REMIND_HOURS * 3_600_000));
    const out: Reminder[] = [];
    for (const poll of due) {
      const participants = await this.store.participantsOf(poll.id);
      await this.store.updatePoll(poll.id, { remindedAt: now });
      out.push({ title: poll.title, organizerName: poll.organizerName, organizerEmail: poll.organizerEmail, closesAt: poll.closesAt!, timeZone: poll.timeZone, participantCount: participants.length });
    }
    return out;
  }

  /** Pick the moment (or `null`: undo the pick). Picking closes the poll. */
  async choose(adminToken: unknown, optionId: number | null): Promise<Result> {
    const poll = await this.byAdmin(adminToken);
    if (!poll || poll.status === "pending") return fail("Deze beheerlink klopt niet.");
    const now = this.now();
    if (optionId === null) {
      await this.store.updatePoll(poll.id, { chosenOptionId: null, updatedAt: now });
      return { ok: true };
    }
    const options = await this.store.optionsOf(poll.id);
    const option = options.find((o) => o.id === optionId);
    if (!option) return fail(`Dat moment hoort niet bij ${W.this}.`);
    await this.store.updatePoll(poll.id, { chosenOptionId: option.id, status: "closed", updatedAt: now });
    return { ok: true };
  }

  /**
   * Change the text, the closing date, or add moments. Moments are never
   * taken away or moved: people answered them. Who already answered has no
   * answer yet for a new moment; the overview shows that as open.
   */
  async edit(adminToken: unknown, input: EditInput): Promise<Result<{ added: number }>> {
    const poll = await this.byAdmin(adminToken);
    if (!poll || poll.status === "pending") return fail("Deze beheerlink klopt niet.");
    const now = this.now();
    const patch: Parameters<PrikkerStore["updatePoll"]>[1] = { updatedAt: now };
    if (input?.title !== undefined) {
      const title = text(input.title, 160);
      if (title.length < 2) return fail("Geef een titel van minstens twee tekens.");
      patch.title = title;
    }
    if (input.description !== undefined) {
      const description = String(input.description ?? "").trim();
      if (description.length > 5000) return fail("De toelichting is te lang (hooguit 5.000 tekens).");
      patch.description = description;
    }
    if (input.location !== undefined) patch.location = text(input.location, 200);
    if (input.online !== undefined) patch.online = !!input.online;
    let closesAt = poll.closesAt;
    if (input.closesAt !== undefined) {
      closesAt = input.closesAt ? parseMoment(input.closesAt) : null;
      if (input.closesAt && !closesAt) return fail("De sluitdatum klopt niet.");
      if (closesAt && closesAt.getTime() <= now.getTime()) return fail("De sluitdatum ligt in het verleden.");
      patch.closesAt = closesAt;
    }
    const existing = await this.store.optionsOf(poll.id);
    let fresh: NewOption[] = [];
    if (input.addOptions?.length) {
      if (poll.chosenOptionId !== null) return fail("Er is al een moment gekozen. Maak die keuze eerst ongedaan om momenten toe te voegen.");
      const isDays = existing[0]?.day != null;
      if (input.addOptions.some((o) => o && typeof o === "object" && "day" in o !== isDays)) {
        return fail(isDays ? `${W.This} gaat over hele dagen; voeg dagen toe, geen tijden.` : `${W.This} gaat over momenten met een tijd; voeg die toe, geen hele dagen.`);
      }
      const parsed = parseOptions(input.addOptions, poll.durationMinutes, existing[0]?.maxParticipants ?? null, now);
      if ("error" in parsed) return fail(parsed.error);
      const key = (o: Pick<OptionRow, "day" | "startsAt" | "endsAt">) => o.day ?? `${o.startsAt!.toISOString()}/${o.endsAt?.toISOString() ?? ""}`;
      const have = new Set(existing.map(key));
      const last = Math.max(-1, ...existing.map((o) => o.position));
      fresh = parsed.options.filter((o) => !have.has(key(o))).map((o, i) => ({ ...o, position: last + 1 + i }));
      if (existing.length + fresh.length > MAX_OPTIONS) return fail(`Hooguit ${MAX_OPTIONS} momenten.`);
    }
    if (fresh.length) await this.store.addOptions(poll.id, fresh);
    patch.deleteAfter = deleteAfterOf([...existing, ...fresh], closesAt);
    await this.store.updatePoll(poll.id, patch);
    return { ok: true, added: fresh.length };
  }

  /** Stop (or start again) taking answers. */
  async setOpen(adminToken: unknown, open: boolean): Promise<Result> {
    const poll = await this.byAdmin(adminToken);
    if (!poll || poll.status === "pending") return fail("Deze beheerlink klopt niet.");
    const now = this.now();
    const patch: Parameters<PrikkerStore["updatePoll"]>[1] = { status: open ? "open" : "closed", updatedAt: now };
    // Opening again past the closing date: the closing date goes, or nobody could answer.
    if (open && poll.closesAt && poll.closesAt.getTime() <= now.getTime()) patch.closesAt = null;
    await this.store.updatePoll(poll.id, patch);
    return { ok: true };
  }

  /** Remove the poll for good, now — with everyone's answers. */
  async remove(adminToken: unknown): Promise<Result> {
    const poll = await this.byAdmin(adminToken);
    if (!poll) return fail(`Deze beheerlink klopt niet, of ${W.the} is al verwijderd.`);
    await this.store.deletePoll(poll.id);
    return { ok: true };
  }

  /** The retention period: remove what is past its `deleteAfter`. */
  async purge(): Promise<number> {
    return this.store.deleteExpired(this.now());
  }
}
