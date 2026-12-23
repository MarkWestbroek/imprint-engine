import { definePlugin, type ImprintPlugin, type PluginAction, type WidgetViewers } from "@imprint/runtime-admin";
import { eventsActions } from "./actions";
import { memberEventActions } from "./member-actions";
import { eventsContentTypes } from "./content-types";
import { eventsPublicRoute } from "./public";
import { EventsConfig, EventsMapConfig, EventsMapWidget, EventsWidget } from "./widget";

/**
 * @imprint/plugin-events — the agenda as a plugin (design/communities.md
 * §4.5, step a): the content type `event` (when, where, links, organiser,
 * optionally a group), the `events` widget (the next events of the site, a
 * group or a tag) and `events-map` (the same on a map), the agenda `/events` and a page per event under
 * `/events/<slug>`. Step b: signing up (komt / misschien / komt niet) for
 * members through the site's dispatcher (`AttendButton` on the prerendered
 * event page), and `EventAttendeesScreen` for the organiser, mounted by the
 * site at `/events/<slug>/attendees`. A site switches it on with `plugins: [eventsPlugin()]`
 * and composes the widget into its catalogue (`eventsWidgets` / `eventsViewers`).
 *
 * Node scripts import the React-free entries: `./content-types`, `./schemas`, `./href`.
 */

export const eventsWidgets = [
  {
    name: "events",
    label: "Agenda",
    version: "1.0.0",
    help: "The next events: of the whole site, one group or one tag (or what is over); with a link to the agenda.",
    configSchema: EventsConfig,
  },
  {
    name: "events-map",
    label: "Agenda on a map",
    version: "1.0.0",
    help: "The coming events as markers on a map, with date and link. Shows the events that have coordinates (latitude, longitude).",
    configSchema: EventsMapConfig,
  },
] as const;

export const eventsViewers: WidgetViewers = {
  events: EventsWidget as WidgetViewers[string],
  "events-map": EventsMapWidget as WidgetViewers[string],
};

export function eventsPlugin(): ImprintPlugin {
  return definePlugin({
    name: "events",
    version: "0.12.0",
    contentTypes: eventsContentTypes,
    widgets: [...eventsWidgets],
    menu: [{ group: "content", section: "Agenda", items: [{ href: "/admin/event", label: "Events" }] }],
    actions: { ...eventsActions, ...memberEventActions } as unknown as Record<string, PluginAction>,
    publicRoute: eventsPublicRoute,
  });
}

export { eventsContentTypes } from "./content-types";
export { EVENTS_PREFIX, eventHref, eventSlug, eventSummary, eventsHref, formatDay, formatMonth, formatTime, formatWhen, isPast, withZone } from "./href";
export { EventTools, GroupAgendaTools } from "./event-tools";
export { memberEventActions, type EventInput, type EventRights, type GroupAgenda } from "./member-actions";
export { EventSchema, TicketType, type Event } from "./schemas";
export { EventsConfig, EventsMapConfig, type EventsConfig as EventsWidgetConfig } from "./widget";
export { eventWhen } from "./when";
export { EventsMap } from "./events-map";
export { parseCoordinates, placesOf } from "./places";
export { getEvent, listEvents } from "./events";
export { EventList } from "./event-list";
export { eventsActions, type AttendStatus, type Attendee } from "./actions";
export { EventAttendeesScreen } from "./attendees";
