/**
 * @imprint/runtime-admin/admin-server — the server side of the shared admin
 * (design/fase-3 §11.1, step 5): screens (server components) and action
 * implementations, all taking the site's `AdminContext`. A site's route files
 * render the screens; its `"use server"` module wraps the actions. Separate
 * entry from `./admin` (client components), so a client bundle never pulls
 * in `next/cache`.
 */
export { AdminGate } from "./gate";
export { DashboardScreen } from "./dashboard";
export { ListScreen } from "./list";
export { ItemEditScreen } from "./item-edit";
export { CompareScreen } from "./compare";
export { HistoryScreen } from "./history";
export { adminMenu } from "./menu";
export { PluginScreen } from "./plugin-screen";
export { AdminTypeScreen } from "./type-screen";
export { definePlugin, pluginOf, pluginPublicRoute, runPluginAction, type ImprintPlugin, type PluginAction, type PluginCall, type PluginScreenProps, type PublicRouteContext, type PublicRouteResult } from "../plugin";
export { clearDraft, draftKey, getDraft, setDraft } from "./drafts";
export { PageStudioScreen } from "./studio-screen";
export { draftOp, resetDraft, savePageDraft, translateDraft } from "./studio-actions";
export { acceptProposal, discardProposal, editProposal, proposeTranslations } from "./translation-proposals";
export { TranslationChangesScreen } from "./translation-changes";
export { createSessionAuth, type SessionAuth } from "./session";
export {
  accessGroups,
  confirmEmail,
  deleteOwnAccount,
  memberProfile,
  subjectFor,
  registerMember,
  requestPasswordReset,
  resetPasswordByToken,
  sendVerification,
  signInMember,
  signOutMember,
  type MemberErrorCode,
  type MemberMailText,
  type MemberOptions,
  type MemberProfile,
  type RegisterResult,
} from "./members";
export { CONTACT_MAX, sendContactMessage, type ContactErrorCode, type ContactResult } from "./contact";
export { composeDigest, digestApi, digestOffByToken, sendDigests, setDigestPreference, type DigestReport } from "./digest";
export { markNotificationsRead, myNotifications, notify, notifyGroup, notifyManagers, unreadNotifications, type Inbox } from "./notifications";
export { previewEnter, previewExit } from "./preview-routes";
export { StatsScreen } from "./stats";
export { UsersScreen } from "./users-screen";
export { RelationsScreen } from "./relations";
export { ViewsScreen } from "./views";
export { ModelScreen } from "./model";
export { MediaLibraryScreen } from "./media-screen";
export { mediaApi, mediaApiItem } from "./media-api";
export { createToken, revokeToken } from "./tokens";
export {
  assetsRoute,
  deleteAsset,
  deleteTaglist,
  editTag,
  ingestFiles,
  libraryIndex,
  IngestRefused,
  normalizeFolder,
  normalizeGroup,
  normalizeTag,
  readUploadForm,
  replaceAssetFile,
  saveAsset,
  saveTaglist,
  serveAsset,
  uploadAssets,
  type IngestFile,
  type IngestOptions,
  type IngestResult,
  type LibraryIndexEntry,
} from "./media";
export { changeOwnPassword, createUser, deleteUser, resetPassword, setRole } from "./users";
export {
  deleteItem,
  markTranslationCurrent,
  parseType,
  restoreVersion,
  saveItem,
  saveRelations,
  signIn,
  signOut,
  type AdminActions,
} from "./actions";
export {
  createAdminContext,
  type AdminAuth,
  type AdminContext,
  type AdminContribution,
  type AdminSession,
  type StudioSlot,
} from "../admin-context";
