import { messagesFor } from "@imprint/content-core/messages";
import { formatDay, formatWhen } from "./href";
import { messages } from "./messages";
import type { Event } from "./schemas";

/** When an event is, in full: day and times, or the day (or days) and "time to be announced". */
export function eventWhen(event: Pick<Event, "start" | "end" | "timeZone" | "timeToCome">, locale = "nl"): string {
  if (!event.timeToCome) return formatWhen(event.start, event.end, locale, event.timeZone);
  const first = formatDay(event.start, locale, event.timeZone);
  const last = event.end ? formatDay(event.end, locale, event.timeZone) : first;
  return `${first === last ? first : `${first} – ${last}`} (${messagesFor(messages, locale).timeToCome})`;
}
