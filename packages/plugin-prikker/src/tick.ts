import type { AdminContext } from "@imprint/runtime-admin";
import { bookingStoreOf, readCalendarBusy } from "./booking-actions";
import { BookingService } from "./booking-service";
import { prikkerStoreOf } from "./actions";
import { closingReminderMail } from "./mail";
import { PrikkerService } from "./service";
import { formatDateTime } from "./time";

/**
 * The prikker's clock (plan §4.2): what has to happen without anyone
 * visiting. Called by cron on the VPS (`deploy.sh prikker <site>`) with the
 * site's INGEST_TOKEN, like the daily digest: the retention period (without
 * it a poll past its date is only removed when someone makes a new one, and
 * on a quiet site that can be long after what the privacy text says), and
 * the organiser's reminder a day before a poll closes.
 */
export type TickReport = { polls: number; bookingPages: number; reminders: number };

export async function prikkerTick(admin: Pick<AdminContext, "imprint">): Promise<TickReport> {
  const polls = prikkerStoreOf(admin.imprint);
  const bookings = bookingStoreOf(admin.imprint);
  const report: TickReport = {
    polls: polls ? await new PrikkerService(polls).purge() : 0,
    bookingPages: bookings ? await new BookingService(bookings, readCalendarBusy).purge() : 0,
    reminders: 0,
  };
  // Without a mailer nobody is marked as reminded: the reminder goes out once mail works.
  const mailer = admin.imprint.mail;
  if (polls && mailer) {
    const site = await admin.imprint.store.getSiteConfig();
    for (const r of await new PrikkerService(polls).dueReminders()) {
      const closes = formatDateTime(r.closesAt.toISOString(), r.timeZone);
      await mailer
        .send({ to: r.organizerEmail, ...closingReminderMail({ site: site.name, title: r.title, organizerName: r.organizerName, closes, count: r.participantCount }) })
        .then(() => report.reminders++)
        .catch((err) => console.error("[prikker] reminder mail failed", err));
    }
  }
  return report;
}

/** `POST` with `Authorization: Bearer <INGEST_TOKEN>`; answers what was removed, as counts only. */
export async function prikkerTickApi(admin: Pick<AdminContext, "imprint">, req: Request): Promise<Response> {
  if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 });
  const secret = admin.imprint.secrets.ingestToken;
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "");
  if (!secret || !m || m[1] !== secret) return Response.json({ error: "Missing or invalid token" }, { status: 401 });
  const report = await prikkerTick(admin);
  return Response.json({ removed: { polls: report.polls, bookingPages: report.bookingPages }, reminders: report.reminders }, { headers: { "Cache-Control": "no-store" } });
}
