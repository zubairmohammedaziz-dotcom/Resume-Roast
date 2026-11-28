import type { MetadataRoute } from "next";
import { seoPages } from "@/lib/seoPages";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://www.offernhire.com";

  const staticPages = [
    "ai-resume-checker",
  ];

  const dynamicPages = Object.keys(seoPages);

  const allPages = [...new Set([...staticPages, ...dynamicPages])];

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...allPages.map((slug) => ({
      url: `${baseUrl}/${slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
