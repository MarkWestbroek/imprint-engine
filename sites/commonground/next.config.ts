import path from "node:path";
import type { NextConfig } from "next";

/**
 * Groups that Pleio gave a new address after its backup restore (Dec 2026);
 * the import followed, the old addresses send on (subpages, wiki and join links included).
 */
const MOVED_GROUPS: Record<string, string> = {
  "alv-300926-agendapunt-collectivisering-common-ground": "alv-111226-agendapunt-collectivisering-common-ground",
  "dimpact-podiumd": "dimpact",
  "g4-platform-dienstverlening": "platform-dienstverlening",
  "generiek-publicatieplatform-woo-gpp-woo": "generiek-publicatieplatform-woo",
  "informatie-en-archiefbeheer": "open-archief-beheer",
  "open-stad": "openstad",
};
/** The ALV group's wiki moved with it: every page's folder and slug carry the wiki's slug. */
const ALV_OLD = "alv-300926-agendapunt-collectivisering-common-ground";
const ALV_NEW = "alv-111226-agendapunt-collectivisering-common-ground";
const ALV_PARTS = ["1-opgave", "2-realisatiestrategie", "3-invoeringsstrategie", "4-regieorganisatie", "5-financien", "6-impact", "7-risico-s-en-succesfactoren", "8-succescriteria-en-monitoring"];

const nextConfig: NextConfig = {
  transpilePackages: [
    "@imprint/content-core",
    "@imprint/extension-api",
    "@imprint/runtime-admin",
    "@imprint/widgets-standard",
    "@imprint/plugin-wiki",
    "@imprint/plugin-glossary",
    "@imprint/plugin-groups",
    "@imprint/plugin-blog",
    "@imprint/plugin-events",
    "@imprint/plugin-annotations",
  ],
  // Loaded by Node from node_modules, not bundled: the database drivers
  // (native/dynamic require) and exifr, which imports fs/zlib dynamically
  // ("Couldn't load fs" when bundled). sharp is on Next's own list already.
  serverExternalPackages: ["mysql2", "pg", "exifr"],
  // Container build (Dockerfile sets NEXT_OUTPUT): a self-contained server in
  // .next/standalone. Opt-in, so local builds and `next start` stay as they were.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // A member's picture for a post travels through a server action (plugin-groups `uploadImage`, 10 MB at most).
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  // Trace from the monorepo root, so the workspace packages end up in the output.
  outputFileTracingRoot: path.join(__dirname, "../../"),
  async redirects() {
    return [
      ...Object.entries(MOVED_GROUPS).flatMap(([from, to]) => [
        { source: `/groups/${from}`, destination: `/groups/${to}`, permanent: true },
        { source: `/groups/${from}/:path*`, destination: `/groups/${to}/:path*`, permanent: true },
      ]),
      ...ALV_PARTS.map((p) => ({
        source: `/${ALV_OLD}/${ALV_OLD}-${p}/${ALV_OLD}-${p}`,
        destination: `/${ALV_NEW}/${ALV_NEW}-${p}/${ALV_NEW}-${p}`,
        permanent: true,
      })),
      { source: `/${ALV_OLD}/:path*`, destination: `/${ALV_NEW}`, permanent: true },
    ];
  },
};

export default nextConfig;
