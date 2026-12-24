import type { AnswerRow, NewOption, NewParticipant, NewPoll, OptionRow, ParticipantPatch, ParticipantRow, PollPatch, PollRow, PrikkerStore } from "./store";

/** The prikker's rows in memory: tests, and a site without a database to try the plugin. Rows are copied in and out, as a database would. */
export class MemoryPrikkerStore implements PrikkerStore {
  private polls: PollRow[] = [];
  private options: OptionRow[] = [];
  private participants: ParticipantRow[] = [];
  private answers: AnswerRow[] = [];
  private nextId = 1;

  async insertPoll(poll: NewPoll, options: NewOption[]): Promise<number> {
    const id = this.nextId++;
    this.polls.push({ ...poll, id });
    for (const o of options) this.options.push({ ...o, id: this.nextId++, pollId: id });
    return id;
  }

  async pollByPublicHash(hash: string) {
    return copy(this.polls.find((p) => p.publicHash === hash));
  }

  async pollByAdminHash(hash: string) {
    return copy(this.polls.find((p) => p.adminHash === hash));
  }

  async updatePoll(id: number, patch: PollPatch) {
    const poll = this.polls.find((p) => p.id === id);
    if (poll) Object.assign(poll, patch);
  }

  async deletePoll(id: number) {
    const gone = new Set(this.participants.filter((p) => p.pollId === id).map((p) => p.id));
    this.answers = this.answers.filter((a) => !gone.has(a.participantId));
    this.participants = this.participants.filter((p) => p.pollId !== id);
    this.options = this.options.filter((o) => o.pollId !== id);
    this.polls = this.polls.filter((p) => p.id !== id);
  }

  async addOptions(pollId: number, options: NewOption[]) {
    for (const o of options) this.options.push({ ...o, id: this.nextId++, pollId });
  }

  async optionsOf(pollId: number) {
    return this.options.filter((o) => o.pollId === pollId).sort((a, b) => a.position - b.position).map((o) => ({ ...o }));
  }

  async participantsOf(pollId: number) {
    return this.participants.filter((p) => p.pollId === pollId).sort((a, b) => a.id - b.id).map((p) => ({ ...p }));
  }

  async participantByEditHash(hash: string) {
    return copy(this.participants.find((p) => p.editHash === hash));
  }

  async insertParticipant(participant: NewParticipant, answers: Omit<AnswerRow, "participantId">[]) {
    const id = this.nextId++;
    this.participants.push({ ...participant, id });
    for (const a of answers) this.answers.push({ ...a, participantId: id });
    return id;
  }

  async updateParticipant(id: number, patch: ParticipantPatch, answers: Omit<AnswerRow, "participantId">[]) {
    const p = this.participants.find((x) => x.id === id);
    if (!p) return;
    Object.assign(p, patch);
    this.answers = this.answers.filter((a) => a.participantId !== id);
    for (const a of answers) this.answers.push({ ...a, participantId: id });
  }

  async deleteParticipant(id: number) {
    this.answers = this.answers.filter((a) => a.participantId !== id);
    this.participants = this.participants.filter((p) => p.id !== id);
  }

  async answersOf(pollId: number) {
    const ids = new Set(this.participants.filter((p) => p.pollId === pollId).map((p) => p.id));
    return this.answers.filter((a) => ids.has(a.participantId)).map((a) => ({ ...a }));
  }

  async pollsClosingBetween(from: Date, until: Date) {
    return this.polls
      .filter((p) => p.status === "open" && p.remindedAt === null && p.closesAt !== null && p.closesAt.getTime() > from.getTime() && p.closesAt.getTime() <= until.getTime())
      .map((p) => ({ ...p }));
  }

  async deleteExpired(now: Date) {
    const expired = this.polls.filter((p) => p.deleteAfter.getTime() <= now.getTime());
    for (const p of expired) await this.deletePoll(p.id);
    return expired.length;
  }
}

const copy = <T extends object>(row: T | undefined): T | null => (row ? { ...row } : null);
