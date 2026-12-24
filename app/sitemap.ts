import { origin } from "@/lib/pages";
import { HEARING_CATEGORY_KEY } from "@/lib/hearing";
import { loadHearingBundle } from "@/lib/hearing-data";

export const revalidate = 21600;

export default async function sitemap() {
  const urls: string[] = ["/", `/hearing/category/${HEARING_CATEGORY_KEY}`];
  try {
    const bundle = await loadHearingBundle();
    for (const q of bundle.questions) {
      urls.push(`/hearing/${encodeURIComponent(q.slug)}`);
    }
    for (const b of bundle.brands) {
      urls.push(`/aid/${encodeURIComponent(b.slug)}`);
    }
  } catch {}
  return Array.from(new Set(urls)).map((p) => ({ url: new URL(p, origin).href }));
}
