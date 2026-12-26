/**
 * @imprint/runtime-admin — the engine's rendering layer (architecture.md §0).
 * One package for runtime and admin for now (revision proposal §18): split
 * when the boundary proves stable during extraction. `./layout` is the
 * React-free subset.
 */
export { DefaultView, viewSlugFor, viewTargetType } from "./default-view";
export { LAYOUT_PRESETS, layoutRows } from "./layout";
export { Markdown, type MarkdownComponents } from "./markdown";
export { PrintButton } from "./print-button";
export { imgProps, resolveMedia, resolveMediaAll, type ResolvedMedia } from "./media/resolve";
export { MediaReadError, readMediaText } from "./media/read";
export { ASSET_REF_ROUTE, assetRefUrl, mediaSrc } from "./media/ref";
export { corsHeadersFor, type CorsOffer } from "./media/cors";
export { WidgetFrame } from "./widget-frame";
export { SearchPage } from "./search-page";
export {
  PageRenderer,
  Widget,
  type WidgetContext,
  type WidgetViewer,
  type WidgetViewers,
  type WidgetViewProps,
} from "./page-renderer";
export {
  createAdminContext,
  type AdminAuth,
  type AdminContext,
  type AdminContribution,
  type AdminSession,
  type StudioSlot,
} from "./admin-context";
export { withAccessOptions, withLocaleOptions, contentFormSchema, widgetFormSchemas, type JsonSchema, type WidgetFormSchema } from "./forms";
export { ASOF_COOKIE, getPreview, readOpts, type Preview } from "./preview";
export { definePlugin, itemChanged, pluginOf, pluginPublicRoute, runPluginAction, type ImprintPlugin, type ItemChange, type PluginAction, type PluginCall, type PluginScreenProps, type PublicRouteContext, type PublicRouteResult } from "./plugin";
export { LanguageSwitch, languageName } from "./language-switch";
