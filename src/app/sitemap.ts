import type { MetadataRoute } from "next";
import { latestAnalysis } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = "https://swisscapital.news";

  return [
    ...["", "/about", "/archive", "/newsletter"].map((path) => ({ url: `${origin}${path}` })),
    ...latestAnalysis.map((article) => ({ url: `${origin}/articles/${article.slug}` })),
  ];
}
