import type { WidgetViewer, WidgetViewers } from "@imprint/runtime-admin";
import { standardViewers } from "@imprint/widgets-standard/viewers";
import { glossaryViewers } from "@imprint/plugin-glossary";
import { groupsViewers } from "@imprint/plugin-groups";
import { blogViewers } from "@imprint/plugin-blog";
import { eventsViewers } from "@imprint/plugin-events";
import { NOT_FROM_STANDARD } from "./registry";

/**
 * Widget type name → viewer, for every widget in ./registry.ts. Each viewer
 * is wrapped in a `data-widget` element, so globals.css can style per type.
 */
const viewers: WidgetViewers = {
  ...Object.fromEntries(Object.entries(standardViewers).filter(([name]) => !NOT_FROM_STANDARD.has(name))),
  ...glossaryViewers,
  ...groupsViewers,
  ...blogViewers,
  ...eventsViewers,
};

function tagged(type: string, Viewer: WidgetViewer): WidgetViewer {
  const Tagged: WidgetViewer = (props) => (
    <div data-widget={type}>
      <Viewer {...props} />
    </div>
  );
  return Tagged;
}

export const widgetComponents: WidgetViewers = Object.fromEntries(
  Object.entries(viewers).map(([type, viewer]) => [type, tagged(type, viewer)])
);
