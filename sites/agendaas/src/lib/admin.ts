import { createAdminContext, createSessionAuth } from "@imprint/runtime-admin/admin-server";
import { imprint } from "@/lib/content";
import { widgetCatalog } from "@/widgets/registry";
import { widgetComponents } from "@/widgets/components";
import { WidgetEditorFor } from "@/widgets/editors";
import { StudioChrome } from "@/components/studio-chrome";

/**
 * The admin context of agendaas.nl (design/fase-3 §10, step 7): the shared
 * admin (@imprint/runtime-admin) with this instance, for the pages around the
 * prikker. The prikker has no admin screens: a poll belongs to its organiser,
 * not to the editors.
 */
export const auth = createSessionAuth(imprint);

export const admin = createAdminContext({
  imprint,
  auth,
  widgetCatalog,
  // The page studio with this site's viewers and its header/footer around the canvas.
  studio: { viewers: widgetComponents, editor: WidgetEditorFor, chrome: StudioChrome },
  contributions: [
    { group: "config", items: [{ href: "/admin/model", label: "Content model" }, { href: "/admin/relations", label: "Relations" }] },
  ],
});
