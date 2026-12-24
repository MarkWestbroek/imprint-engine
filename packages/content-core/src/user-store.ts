import { and, asc, count, desc, eq, gte, inArray, isNull, lt } from "drizzle-orm";

import { apiTokens, attendances, emailTokens, invites, memberValues, memberships, notifications, searchLog, translationLog, translationProposals, users } from "./db-schema";
import {
  UserStore,
  type AttendanceRow,
  type MemberValueRow,
  type NotificationRow,
  type SearchLogRow,
  type TranslationLogRow,
  type TranslationProposalRow,
  type EmailTokenRow,
  type InviteRow,
  type MembershipRow,
  type TokenRow,
  type UserRow,
} from "./user-store-base";
import type { Db } from "./db-store";

export {
  ATTENDANCE_STATUSES,
  EMAIL_TOKEN_PURPOSES,
  MEMBERSHIP_ROLES,
  MEMBERSHIP_STATUSES,
  TOKEN_SCOPES,
  UserStore,
  DIGESTS,
  type Attendance,
  type Digest,
  type Notification,
  type SearchStats,
  type SearchTerm,
  type TranslationLogInput,
  type ProposedChange,
  type TranslationProposal,
  type TranslationProposalInput,
  type TranslationStats,
  type TranslationTotal,
  type NotificationInput,
  type AttendanceStatus,
  type EmailTokenPurpose,
  type Invite,
  type Membership,
  type MembershipRole,
  type MembershipStatus,
  type TokenGrant,
  type TokenRecord,
  type TokenScope,
  type UserRecord,
} from "./user-store-base";

/** MariaDB/MySQL users — the row operations behind UserStore (user-store-base.ts). */
export class DbUserStore extends UserStore {
  constructor(private readonly db: Db) {
    super();
  }

  protected async selectAll(): Promise<UserRow[]> {
    return this.db.select().from(users).orderBy(users.name);
  }

  protected async selectByName(name: string): Promise<UserRow | null> {
    const rows = await this.db.select().from(users).where(eq(users.name, name)).limit(1);
    return rows[0] ?? null;
  }

  protected async insertRow(row: Omit<UserRow, "id">): Promise<void> {
    await this.db.insert(users).values(row);
  }

  protected async updateByName(
    name: string,
    patch: Partial<Pick<UserRow, "hashedPassword" | "role" | "email" | "emailVerifiedAt" | "digest">>
  ): Promise<void> {
    await this.db.update(users).set(patch).where(eq(users.name, name));
  }

  protected async deleteByName(name: string): Promise<void> {
    await this.db.delete(users).where(eq(users.name, name));
  }

  protected async selectTokens(userName: string): Promise<TokenRow[]> {
    return this.db.select().from(apiTokens).where(eq(apiTokens.userName, userName));
  }

  protected async selectTokenByHash(hash: string): Promise<TokenRow | null> {
    const rows = await this.db.select().from(apiTokens).where(eq(apiTokens.hash, hash)).limit(1);
    return rows[0] ?? null;
  }

  protected async insertToken(row: Omit<TokenRow, "id">): Promise<void> {
    await this.db.insert(apiTokens).values(row);
  }

  protected async updateToken(id: number, patch: Partial<Pick<TokenRow, "lastUsedAt" | "revokedAt">>): Promise<void> {
    await this.db.update(apiTokens).set(patch).where(eq(apiTokens.id, id));
  }

  protected async deleteTokensOf(userName: string): Promise<void> {
    await this.db.delete(apiTokens).where(eq(apiTokens.userName, userName));
  }

  protected async selectByEmail(email: string): Promise<UserRow | null> {
    const rows = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return rows[0] ?? null;
  }

  // E-mail tokens
  protected async insertEmailToken(row: Omit<EmailTokenRow, "id">): Promise<void> {
    await this.db.insert(emailTokens).values(row);
  }

  protected async selectEmailTokenByHash(hash: string): Promise<EmailTokenRow | null> {
    const rows = await this.db.select().from(emailTokens).where(eq(emailTokens.hash, hash)).limit(1);
    return rows[0] ?? null;
  }

  protected async updateEmailToken(id: number, patch: Partial<Pick<EmailTokenRow, "usedAt">>): Promise<void> {
    await this.db.update(emailTokens).set(patch).where(eq(emailTokens.id, id));
  }

  protected async deleteEmailTokensOf(userName: string): Promise<void> {
    await this.db.delete(emailTokens).where(eq(emailTokens.userName, userName));
  }

  // Memberships
  protected async selectMembershipsOfUser(userName: string): Promise<MembershipRow[]> {
    return this.db.select().from(memberships).where(eq(memberships.userName, userName)).orderBy(memberships.groupSlug);
  }

  protected async selectMembershipsOfGroup(groupSlug: string): Promise<MembershipRow[]> {
    return this.db.select().from(memberships).where(eq(memberships.groupSlug, groupSlug)).orderBy(memberships.userName);
  }

  protected async selectMembership(groupSlug: string, userName: string): Promise<MembershipRow | null> {
    const rows = await this.db
      .select()
      .from(memberships)
      .where(and(eq(memberships.groupSlug, groupSlug), eq(memberships.userName, userName)))
      .limit(1);
    return rows[0] ?? null;
  }

  protected async insertMembership(row: Omit<MembershipRow, "id">): Promise<void> {
    await this.db.insert(memberships).values(row);
  }

  protected async updateMembership(
    id: number,
    patch: Partial<Pick<MembershipRow, "role" | "status" | "decidedAt" | "decidedBy">>
  ): Promise<void> {
    await this.db.update(memberships).set(patch).where(eq(memberships.id, id));
  }

  protected async deleteMembership(id: number): Promise<void> {
    await this.db.delete(memberships).where(eq(memberships.id, id));
  }

  protected async deleteMembershipsOf(userName: string): Promise<void> {
    await this.db.delete(memberships).where(eq(memberships.userName, userName));
  }

  // Invites
  protected async insertInvite(row: Omit<InviteRow, "id">): Promise<void> {
    await this.db.insert(invites).values(row);
  }

  protected async selectInvitesOfGroup(groupSlug: string): Promise<InviteRow[]> {
    return this.db.select().from(invites).where(eq(invites.groupSlug, groupSlug)).orderBy(invites.createdAt);
  }

  protected async selectInviteByHash(hash: string): Promise<InviteRow | null> {
    const rows = await this.db.select().from(invites).where(eq(invites.hash, hash)).limit(1);
    return rows[0] ?? null;
  }

  protected async updateInvite(id: number, patch: Partial<Pick<InviteRow, "uses" | "expiresAt">>): Promise<void> {
    await this.db.update(invites).set(patch).where(eq(invites.id, id));
  }

  // Attendances
  protected async selectAttendancesOfEvent(eventSlug: string): Promise<AttendanceRow[]> {
    return this.db.select().from(attendances).where(eq(attendances.eventSlug, eventSlug)).orderBy(attendances.createdAt);
  }

  protected async selectAttendancesOfUser(userName: string): Promise<AttendanceRow[]> {
    return this.db.select().from(attendances).where(eq(attendances.userName, userName)).orderBy(attendances.eventSlug);
  }

  protected async selectAttendance(eventSlug: string, userName: string): Promise<AttendanceRow | null> {
    const rows = await this.db
      .select()
      .from(attendances)
      .where(and(eq(attendances.eventSlug, eventSlug), eq(attendances.userName, userName)))
      .limit(1);
    return rows[0] ?? null;
  }

  protected async insertAttendance(row: Omit<AttendanceRow, "id">): Promise<void> {
    await this.db.insert(attendances).values(row);
  }

  protected async updateAttendance(id: number, patch: Partial<Pick<AttendanceRow, "status" | "updatedAt">>): Promise<void> {
    await this.db.update(attendances).set(patch).where(eq(attendances.id, id));
  }

  protected async deleteAttendance(id: number): Promise<void> {
    await this.db.delete(attendances).where(eq(attendances.id, id));
  }

  protected async deleteAttendancesOf(userName: string): Promise<void> {
    await this.db.delete(attendances).where(eq(attendances.userName, userName));
  }

  // Member values
  protected async selectMemberValues(userName: string, scope: string): Promise<MemberValueRow[]> {
    return this.db
      .select()
      .from(memberValues)
      .where(and(eq(memberValues.userName, userName), eq(memberValues.scope, scope)))
      .orderBy(memberValues.key);
  }

  protected async selectMemberValue(userName: string, scope: string, key: string): Promise<MemberValueRow | null> {
    const rows = await this.db
      .select()
      .from(memberValues)
      .where(and(eq(memberValues.userName, userName), eq(memberValues.scope, scope), eq(memberValues.key, key)))
      .limit(1);
    return rows[0] ?? null;
  }

  protected async insertMemberValue(row: Omit<MemberValueRow, "id">): Promise<void> {
    await this.db.insert(memberValues).values(row);
  }

  protected async updateMemberValue(id: number, patch: Pick<MemberValueRow, "value" | "updatedAt">): Promise<void> {
    await this.db.update(memberValues).set(patch).where(eq(memberValues.id, id));
  }

  protected async deleteMemberValue(id: number): Promise<void> {
    await this.db.delete(memberValues).where(eq(memberValues.id, id));
  }

  protected async deleteMemberValuesOf(userName: string): Promise<void> {
    await this.db.delete(memberValues).where(eq(memberValues.userName, userName));
  }

  // Search log
  protected async insertSearch(row: Omit<SearchLogRow, "id">): Promise<void> {
    await this.db.insert(searchLog).values(row);
  }

  protected async selectSearchesSince(since: Date): Promise<SearchLogRow[]> {
    return this.db.select().from(searchLog).where(gte(searchLog.at, since)).orderBy(asc(searchLog.at));
  }

  protected async deleteSearchesBefore(before: Date): Promise<void> {
    await this.db.delete(searchLog).where(lt(searchLog.at, before));
  }

  // Translation proposals
  protected async insertProposal(row: Omit<TranslationProposalRow, "id">): Promise<void> {
    await this.db.insert(translationProposals).values(row);
  }

  protected async selectProposals(type: string, slug: string): Promise<TranslationProposalRow[]> {
    return this.db.select().from(translationProposals).where(and(eq(translationProposals.type, type), eq(translationProposals.slug, slug)));
  }

  protected async deleteProposal(type: string, slug: string, lang: string): Promise<void> {
    await this.db.delete(translationProposals).where(and(eq(translationProposals.type, type), eq(translationProposals.slug, slug), eq(translationProposals.lang, lang)));
  }

  // Translation log
  protected async insertTranslation(row: Omit<TranslationLogRow, "id">): Promise<void> {
    await this.db.insert(translationLog).values(row);
  }

  protected async selectTranslationsSince(since: Date): Promise<TranslationLogRow[]> {
    return this.db.select().from(translationLog).where(gte(translationLog.at, since)).orderBy(asc(translationLog.at));
  }

  protected async deleteTranslationsBefore(before: Date): Promise<void> {
    await this.db.delete(translationLog).where(lt(translationLog.at, before));
  }

  // Notifications
  protected async selectNotificationsOf(userName: string, limit: number): Promise<NotificationRow[]> {
    return this.db.select().from(notifications).where(eq(notifications.userName, userName)).orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(limit);
  }

  protected async countUnread(userName: string): Promise<number> {
    const [row] = await this.db.select({ n: count() }).from(notifications).where(and(eq(notifications.userName, userName), isNull(notifications.readAt)));
    return Number(row?.n ?? 0);
  }

  protected async selectUnmailed(): Promise<NotificationRow[]> {
    return this.db.select().from(notifications).where(isNull(notifications.mailedAt)).orderBy(asc(notifications.createdAt), asc(notifications.id));
  }

  protected async insertNotification(row: Omit<NotificationRow, "id">): Promise<void> {
    await this.db.insert(notifications).values(row);
  }

  protected async markNotifications(userName: string, ids: number[] | null, patch: Partial<Pick<NotificationRow, "readAt" | "mailedAt">>): Promise<void> {
    if (ids && ids.length === 0) return;
    await this.db.update(notifications).set(patch).where(ids ? and(eq(notifications.userName, userName), inArray(notifications.id, ids)) : eq(notifications.userName, userName));
  }

  protected async markMailed(ids: number[], at: Date): Promise<void> {
    await this.db.update(notifications).set({ mailedAt: at }).where(inArray(notifications.id, ids));
  }

  protected async deleteNotificationsOf(userName: string): Promise<void> {
    await this.db.delete(notifications).where(eq(notifications.userName, userName));
  }
}
