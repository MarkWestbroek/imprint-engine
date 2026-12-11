import { AnnotationThread } from "@imprint/plugin-annotations";
import { pluginAction } from "@/app/admin/actions";

/**
 * The annotation thread under an item (design/annotaties.md): a client
 * island that asks the plugin what this visitor may see and do, so the page
 * itself does not depend on who looks. Renders nothing when the item is not
 * annotatable. Signing in goes through /probeer (no passwords on the demo).
 */
export function Thread({ type, slug }: { type: string; slug: string; path?: string }) {
  return <AnnotationThread target={{ type, slug }} call={pluginAction} loginHref="/probeer" />;
}
