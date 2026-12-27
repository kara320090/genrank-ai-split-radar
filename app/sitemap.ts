import type { MetadataRoute } from "next";
import { ROOM_GOALS } from "@/lib/light";
import { loadLightBundle } from "@/lib/light-data";
import { origin } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = origin.origin;
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...ROOM_GOALS.map((g) => ({
      url: `${base}/room/${g.id}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];

  try {
    const bundle = await loadLightBundle();
    for (const l of bundle.lamps) {
      entries.push({
        url: `${base}/lamp/${encodeURIComponent(l.slug)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const q of bundle.questions) {
      entries.push({
        url: `${base}/question/${encodeURIComponent(q.slug)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch {
    // Graceful when API key is absent at local build time
  }

  return entries;
}
