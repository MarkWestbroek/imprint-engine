/**
 * The prikker's rows and the operations on them — nothing more. What is
 * allowed (who may answer, when a poll is full, retention) lives in
 * service.ts, so the memory store (tests) and the Postgres store behave the
 * same by construction; test/store-contract.ts proves the row operations equal.
 */

export const ANSWER_KINDS = ["yes-no", "yes-maybe-no"] as const;
export type AnswerKind = (typeof ANSWER_KINDS)[number];
export const ANSWERS = ["yes", "maybe", "no"] as const;
export type Answer = (typeof ANSWERS)[number];
export const POLL_STATUSES = ["pending", "open", "closed"] as const;
export type PollStatus = (typeof POLL_STATUSES)[number];

export type PollRow = {
  id: number;
  publicHash: string;
  adminHash: string;
  status: PollStatus;
  title: string;
  description: string;
  location: string;
  online: boolean;
  durationMinutes: number | null;
  timeZone: string;
  answerKind: AnswerKind;
  showAnswers: boolean;
  requireEmail: boolean;
  closesAt: Date | null;
  chosenOptionId: number | null;
  organizerName: string;
  organizerEmail: string;
  organizerUser: string | null;
  createdAt: Date;
  confirmedAt: Date | null;
  updatedAt: Date;
  deleteAfter: Date;
  inviteSequence: number;
  invitedAt: Date | null;
  invitedOptionId: number | null;
  remindedAt: Date | null;
};

export type OptionRow = {
  id: number;
  pollId: number;
  position: number;
  startsAt: Date | null;
  endsAt: Date | null;
  day: string | null;
  maxParticipants: number | null;
};

export type ParticipantRow = {
  id: number;
  pollId: number;
  name: string;
  email: string | null;
  note: string;
  editHash: string;
  userName: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AnswerRow = { participantId: number; optionId: number; answer: Answer };

export type NewPoll = Omit<PollRow, "id">;
export type NewOption = Omit<OptionRow, "id" | "pollId">;
export type NewParticipant = Omit<ParticipantRow, "id">;
export type PollPatch = Partial<Pick<PollRow, "status" | "chosenOptionId" | "confirmedAt" | "updatedAt" | "deleteAfter" | "closesAt" | "title" | "description" | "location" | "online" | "inviteSequence" | "invitedAt" | "invitedOptionId" | "remindedAt">>;
export type ParticipantPatch = Partial<Pick<ParticipantRow, "name" | "email" | "note" | "updatedAt">>;

export interface PrikkerStore {
  /** A poll with its options, in one go; returns the poll's id. */
  insertPoll(poll: NewPoll, options: NewOption[]): Promise<number>;
  pollByPublicHash(hash: string): Promise<PollRow | null>;
  pollByAdminHash(hash: string): Promise<PollRow | null>;
  updatePoll(id: number, patch: PollPatch): Promise<void>;
  /** For good, with its options, participants and answers. */
  deletePoll(id: number): Promise<void>;
  /** More moments for an existing poll (the organiser edits it). */
  addOptions(pollId: number, options: NewOption[]): Promise<void>;
  /** In `position` order. */
  optionsOf(pollId: number): Promise<OptionRow[]>;
  /** Oldest first. */
  participantsOf(pollId: number): Promise<ParticipantRow[]>;
  participantByEditHash(hash: string): Promise<ParticipantRow | null>;
  /** A participant with their answers, in one go; returns the participant's id. */
  insertParticipant(participant: NewParticipant, answers: Omit<AnswerRow, "participantId">[]): Promise<number>;
  /** Change a participant and replace all their answers, in one go. */
  updateParticipant(id: number, patch: ParticipantPatch, answers: Omit<AnswerRow, "participantId">[]): Promise<void>;
  deleteParticipant(id: number): Promise<void>;
  answersOf(pollId: number): Promise<AnswerRow[]>;
  /** Open polls that close between `from` and `until` and whose organiser was not reminded yet. */
  pollsClosingBetween(from: Date, until: Date): Promise<PollRow[]>;
  /** Remove every poll whose `deleteAfter` has passed; returns how many. */
  deleteExpired(now: Date): Promise<number>;
}
