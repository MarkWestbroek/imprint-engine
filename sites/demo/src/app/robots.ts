import type { MetadataRoute } from "next";

/** A playground wiped every night: nothing here for search engines. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
