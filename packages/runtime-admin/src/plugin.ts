import type { ReactNode } from "react";
import type { AuthzenSubject } from "@imprint/content-core";
import type { ImprintInstance, ImprintPluginCore } from "@imprint/extension-api";
import type { AdminContext, AdminSession } from "./admin-context";

/**
 * Plugins (design/fase-5 §3.2): a site-wide capability a site switches on in
 * `imprint.config.ts`. The React-free half (`ImprintPluginCore`: content
 * types, widget schemas, menu items) is what `createImprint` merges; this is
 * the React half the admin uses — screens, actions and, later, a public
 * route. A plugin object carries both; `definePlugin` checks the shape once.
 *
 * Routes and actions go through three fixed hooks in a site (§3.3), so
 * switching a plugin on is one line of config:
 *  - `/admin/<name>/…` → `PluginScreen` (the `[type]` route asks the plugins
 *    when the segment is not a content type);
 *  - the site's one `pluginAction(plugin, action, ...args)` server action →
 *    `runPluginAction`;
 *  - the public catch-all → `publicRoute` (Fase 5, step 4).
 */

/** The site's dispatcher server action, handed to plugin screens and their client parts. */
export type PluginCall = (plugin: string, action: string, ...args: unknown[]) => Promise<unknown>;

export type PluginScreenProps = {
  admin: AdminContext;
  /** The path after `/admin/<name>`: [] for the plugin's index. */
  path: string[];
  call: PluginCall;
};

/** `never[]` so any concrete signature fits (parameters are contravariant); the dispatcher passes what the client sent. */
export type PluginAction = (admin: AdminContext, ...args: never[]) => Promise<unknown>;

/**
 * What a plugin's public route gets. `members` is false in the prerendered
 * catch-all — no cookies were read, so `session` is null and restricted
 * content must be answered with a redirect to `/members/<slug>` — and true
 * under /members, where the session is at hand and the plugin decides with
 * the PDP.
 */
export type PublicRouteContext = {
  imprint: ImprintInstance;
  slug: string[];
  members: boolean;
  session: AdminSession | null;
  /** Under /members: the session's subject with its groups (`subjectFor`), for the PDP. */
  subject?: AuthzenSubject;
  /**
   * The site's action dispatcher, when the page may carry client islands that
   * act (a join button). A prerendered page passes it too: a server action
   * reference is static, the call happens in the browser.
   */
  call?: PluginCall;
  /** The language of the fixed texts on this side of the site; absent = the site's `uiLocale`. */
  locale?: string;
  /** Before the addresses on this side of the site ("/en"), as `WidgetContext.pathPrefix`. */
  pathPrefix?: string;
  /**
   * What the site hangs under one item inside a render of many (the
   * annotation thread of each page in a wiki's print version). The site
   * connects the plugins here: the wiki does not know the annotations.
   */
  itemExtra?: (item: { type: string; slug: string }) => ReactNode;
  /**
   * What a visitor can do with the one item this page is about, placed by the
   * item's own plugin next to its facts (the ticket sale of an event). The
   * site connects the plugins here too: events do not know payments.
   */
  itemAction?: (item: { type: string; slug: string }) => ReactNode;
};

export type PublicRouteResult =
  | { redirect: string }
  | {
      render: ReactNode;
      metadata?: { title?: string; description?: string };
      /** The content item this render is about, for what a site hangs under it (an annotation thread). */
      item?: { type: string; slug: string };
    };

/** A content item got a new version through a member's or editor's action. */
export type ItemChange = { type: string; slug: string; by: string };

export interface ImprintPlugin extends ImprintPluginCore {
  /** Hears about changed items (an annotation plugin tells the annotators); never throws into the writer's action. */
  onItemChanged?: (admin: AdminContext, change: ItemChange) => Promise<void>;
  /** Renders `/admin/<name>/<path>`; null = not found. */
  screen?: (props: PluginScreenProps) => ReactNode | Promise<ReactNode | null> | null;
  /** Server-side actions, by name; each checks the session itself. */
  actions?: Record<string, PluginAction>;
  /** Claims a public URL (the wiki lives at /<wiki>/…); null = not mine. */
  publicRoute?: (ctx: PublicRouteContext) => Promise<PublicRouteResult | null>;
}

const NAME_RE = /^[a-z][a-z0-9-]*$/;

export function definePlugin(plugin: ImprintPlugin): ImprintPlugin {
  if (!NAME_RE.test(plugin.name)) {
    throw new Error(`plugin name "${plugin.name}" must be lowercase letters, digits and dashes`);
  }
  if (!plugin.version) throw new Error(`plugin "${plugin.name}" needs a version`);
  return plugin;
}

export function pluginOf(admin: AdminContext, name: string): ImprintPlugin | undefined {
  return admin.plugins.find((p) => p.name === name);
}

/** Behind the site's `pluginAction`: find the plugin and the action, run it with the context. */
export async function runPluginAction(admin: AdminContext, plugin: string, action: string, args: unknown[]): Promise<unknown> {
  const fn = pluginOf(admin, plugin)?.actions?.[action];
  if (!fn || !Object.hasOwn(pluginOf(admin, plugin)!.actions!, action)) {
    throw new Error(`Unknown plugin action "${plugin}.${action}"`);
  }
  return fn(admin, ...(args as never[]));
}

/** Tell every plugin an item changed (after the write); a failing listener is logged, not thrown. */
export async function itemChanged(admin: AdminContext, change: ItemChange): Promise<void> {
  for (const plugin of admin.plugins) {
    if (!plugin.onItemChanged) continue;
    await plugin.onItemChanged(admin, change).catch((err) => console.error(`plugin ${plugin.name}: onItemChanged failed`, err));
  }
}

/** The public-route hook: the first plugin that claims the slug answers; null = a page, or nothing. */
export async function pluginPublicRoute(ctx: PublicRouteContext): Promise<PublicRouteResult | null> {
  for (const plugin of ctx.imprint.plugins as ImprintPlugin[]) {
    if (!plugin.publicRoute) continue;
    const result = await plugin.publicRoute(ctx);
    if (result) return result;
  }
  return null;
}
