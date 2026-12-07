import { createAdminContext, createSessionAuth } from "@imprint/runtime-admin/admin-server";
import { imprint } from "@/lib/content";
import { widgetCatalog } from "@/widgets/registry";
import { widgetComponents } from "@/widgets/components";
import { WidgetEditorFor } from "@/widgets/editors";
import { StudioChrome } from "@/components/studio-chrome";

/**
 * The admin context of the demo: the shared admin (@imprint/runtime-admin)
 * with this instance. No extra screens: the model overview and the relation
 * rules are left out, a throwaway editor has no business there anyway
 * (lib/demo-guard.tsx).
 */
export const auth = createSessionAuth(imprint);

export const admin = createAdminContext({
  imprint,
  auth,
  widgetCatalog,
  // The page studio with this site's viewers and its header/footer around the canvas.
  studio: { viewers: widgetComponents, editor: WidgetEditorFor, chrome: StudioChrome },
});
