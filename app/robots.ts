import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  // Result pages and badges start live checks of other sites, so keep crawlers off them.
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/r/", "/badge/", "/api/"] }] };
}
