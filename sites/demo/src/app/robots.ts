import type { MetadataRoute } from "next";

/** A playground wiped now and then: nothing here for search engines. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
