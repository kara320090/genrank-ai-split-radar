import { origin } from "@/lib/pages";
import { VEHICLE_CATEGORIES, type VehicleCategoryKey } from "@/lib/tower";
import { loadTowerCategory } from "@/lib/tower-data";

export const revalidate = 21600;

export default async function sitemap() {
  const urls: string[] = ["/"];
  const keys = Object.keys(VEHICLE_CATEGORIES) as VehicleCategoryKey[];
  for (const key of keys) {
    urls.push(`/tower/${key}`);
  }
  try {
    const settled = await Promise.allSettled(keys.map((k) => loadTowerCategory(k)));
    for (const res of settled) {
      if (res.status !== "fulfilled") continue;
      for (const entry of res.value.entries) {
        urls.push(`/car/${res.value.cat}/${encodeURIComponent(entry.row.slug)}`);
        for (const q of entry.topQuestions.slice(0, 1)) {
          urls.push(`/question/${entry.row.id}/${q.slug}`);
        }
      }
    }
  } catch {}
  return Array.from(new Set(urls)).map((p) => ({ url: new URL(p, origin).href }));
}
