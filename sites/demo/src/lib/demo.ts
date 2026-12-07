/**
 * The demo's rules (docs/design/editor-demo.md), React-free so the seed and
 * the tests can use them too.
 *
 * Nobody here has a password they know. /probeer signs a visitor in as one of
 * the two demo members, or makes a throwaway editor `bezoeker-<random>` for the
 * studio. Everything is wiped now and then (deploy.sh reset demo, by hand).
 */

/** The two fixed members, so a second window shows what the other one does. */
export const DEMO_MEMBERS = [
  { name: "sanne", label: "Sanne", about: "beheert de Moestuinploeg" },
  { name: "joris", label: "Joris", about: "beheert de Bijenwerkgroep" },
] as const;
export type DemoMember = (typeof DEMO_MEMBERS)[number]["name"];

/** The admin of the demo itself (for Mark; not offered on /probeer). */
export const DEMO_ADMIN = "beheer";

export const VISITOR_PREFIX = "bezoeker-";
export const isVisitor = (name: string | null | undefined): boolean => !!name && name.startsWith(VISITOR_PREFIX);

/**
 * What a throwaway editor may change: content, not how the site is set up
 * (menu, theme, site settings, relation rules, users, the library).
 */
export const VISITOR_TYPES: ReadonlySet<string> = new Set(["page", "post", "event", "group", "wiki", "wiki-folder", "wiki-page", "term", "annotation"]);
export const visitorMayEdit = (type: string): boolean => VISITOR_TYPES.has(type);

/** The page the studio button opens. */
export const PLAYGROUND = "speeltuin";

/** At most this many throwaway editors per address per hour, and per night in all. */
export const VISITORS_PER_IP_PER_HOUR = 10;
export const VISITORS_PER_NIGHT = 500;

/** A sliding window per address, in the process (one container; the reset restarts it). */
export function rateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}
