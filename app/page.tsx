import { unstable_cache } from "next/cache";
import { SplitRadarApp } from "@/components/SplitRadarApp";
import { loadBootstrap, loadCategory } from "@/lib/dashboard";

export const revalidate = 21600;

// Share the weekly landing data across visitors. No key or quota goes into props.
const loadLanding = unstable_cache(async () => {
  const bootstrap = await loadBootstrap();
  const categories = bootstrap.data.categories.categories;
  const selected = categories.find(c => c.key === "services-restaurant-brands") ?? categories[0];
  if (!selected) throw new Error("No categories");
  const category = await loadCategory(selected.key);
  if (!category.data.rankings || !category.data.matrix) throw new Error("Incomplete results");
  return {
    bootstrap: {
      ...bootstrap, data: {
        ...bootstrap.data,
        categories: {...bootstrap.data.categories, categories: categories.map(c => ({...c, leaders: []}))}
      }
    },
    category,
  };
}, ["radar-home-v1", process.env.GENRANK_API_KEY?.trim() ? "live" : "demo"], { revalidate: 21600 });

export default async function HomePage() {
  const initial = await loadLanding().catch(() => null);
  return <SplitRadarApp initial={initial} />;
}
