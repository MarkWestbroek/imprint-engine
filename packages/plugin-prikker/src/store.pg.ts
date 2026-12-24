import { and, asc, eq, gt, inArray, isNull, lte } from "drizzle-orm";
import type { PgDb } from "@imprint/content-core/db-store.pg";
import { prikkerAnswers, prikkerOptions, prikkerParticipants, prikkerPolls } from "./db-schema.pg";
import type { AnswerRow, NewOption, NewParticipant, NewPoll, OptionRow, ParticipantPatch, ParticipantRow, PollPatch, PollRow, PrikkerStore } from "./store";

type PollSelect = typeof prikkerPolls.$inferSelect;
type AnswerSelect = typeof prikkerAnswers.$inferSelect;

const poll = (r: PollSelect | undefined): PollRow | null => (r ? ({ ...r } as PollRow) : null);
const answer = (r: AnswerSelect): AnswerRow => ({ participantId: r.participantId, optionId: r.optionId, answer: r.answer as AnswerRow["answer"] });

/** The prikker's tables on Postgres (db-schema.pg.ts), through the instance's own connection (`imprint.pluginDatabase`). */
export class PgPrikkerStore implements PrikkerStore {
  constructor(private readonly db: PgDb) {}

  async insertPoll(row: NewPoll, options: NewOption[]): Promise<number> {
    return this.db.transaction(async (tx) => {
      const [{ id }] = await tx.insert(prikkerPolls).values(row).returning({ id: prikkerPolls.id });
      if (options.length) await tx.insert(prikkerOptions).values(options.map((o) => ({ ...o, pollId: id })));
      return id;
    });
  }

  async pollByPublicHash(hash: string) {
    return poll((await this.db.select().from(prikkerPolls).where(eq(prikkerPolls.publicHash, hash)).limit(1))[0]);
  }

  async pollByAdminHash(hash: string) {
    return poll((await this.db.select().from(prikkerPolls).where(eq(prikkerPolls.adminHash, hash)).limit(1))[0]);
  }

  async updatePoll(id: number, patch: PollPatch) {
    if (Object.keys(patch).length) await this.db.update(prikkerPolls).set(patch).where(eq(prikkerPolls.id, id));
  }

  async deletePoll(id: number) {
    await this.db.delete(prikkerPolls).where(eq(prikkerPolls.id, id));
  }

  async addOptions(pollId: number, options: NewOption[]) {
    if (options.length) await this.db.insert(prikkerOptions).values(options.map((o) => ({ ...o, pollId })));
  }

  async optionsOf(pollId: number): Promise<OptionRow[]> {
    return this.db.select().from(prikkerOptions).where(eq(prikkerOptions.pollId, pollId)).orderBy(asc(prikkerOptions.position));
  }

  async participantsOf(pollId: number): Promise<ParticipantRow[]> {
    return this.db.select().from(prikkerParticipants).where(eq(prikkerParticipants.pollId, pollId)).orderBy(asc(prikkerParticipants.id));
  }

  async participantByEditHash(hash: string): Promise<ParticipantRow | null> {
    return (await this.db.select().from(prikkerParticipants).where(eq(prikkerParticipants.editHash, hash)).limit(1))[0] ?? null;
  }

  async insertParticipant(row: NewParticipant, answers: Omit<AnswerRow, "participantId">[]) {
    return this.db.transaction(async (tx) => {
      const [{ id }] = await tx.insert(prikkerParticipants).values(row).returning({ id: prikkerParticipants.id });
      if (answers.length) await tx.insert(prikkerAnswers).values(answers.map((a) => ({ ...a, participantId: id })));
      return id;
    });
  }

  async updateParticipant(id: number, patch: ParticipantPatch, answers: Omit<AnswerRow, "participantId">[]) {
    await this.db.transaction(async (tx) => {
      if (Object.keys(patch).length) await tx.update(prikkerParticipants).set(patch).where(eq(prikkerParticipants.id, id));
      await tx.delete(prikkerAnswers).where(eq(prikkerAnswers.participantId, id));
      if (answers.length) await tx.insert(prikkerAnswers).values(answers.map((a) => ({ ...a, participantId: id })));
    });
  }

  async deleteParticipant(id: number) {
    await this.db.delete(prikkerParticipants).where(eq(prikkerParticipants.id, id));
  }

  async answersOf(pollId: number) {
    const ids = this.db.select({ id: prikkerParticipants.id }).from(prikkerParticipants).where(eq(prikkerParticipants.pollId, pollId));
    return (await this.db.select().from(prikkerAnswers).where(inArray(prikkerAnswers.participantId, ids))).map(answer);
  }

  async pollsClosingBetween(from: Date, until: Date) {
    const rows = await this.db
      .select()
      .from(prikkerPolls)
      .where(and(eq(prikkerPolls.status, "open"), isNull(prikkerPolls.remindedAt), gt(prikkerPolls.closesAt, from), lte(prikkerPolls.closesAt, until)));
    return rows.map((r) => poll(r)!);
  }

  async deleteExpired(now: Date) {
    const gone = await this.db.delete(prikkerPolls).where(lte(prikkerPolls.deleteAfter, now)).returning({ id: prikkerPolls.id });
    return gone.length;
  }
}
