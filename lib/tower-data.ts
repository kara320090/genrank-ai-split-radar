import { notFound } from "next/navigation";
import { getEntityOverviewCached, resolvePage } from "./pages";
import { periodLabel } from "./proof";
import {
  VEHICLE_CATEGORIES,
  lookupVehicleSpec,
  type TowerVehicleEntry,
  type VehicleCategoryKey,
} from "./tower";

export function isVehicleCategory(key: string): key is VehicleCategoryKey {
  return Object.hasOwn(VEHICLE_CATEGORIES, key);
}

export async function loadTowerCategory(cat: VehicleCategoryKey) {
  const { category, boot } = await resolvePage("/category/" + cat);
  const { matrix, category: catMeta, splitAnalysis } = category.data;
  const rawRows = [...(splitAnalysis?.rows ?? [])].sort(
    (a, b) => b.overallRate - a.overallRate,
  );

  // Fetch live entity questions for top 6 vehicles in parallel (cached 6h)
  const topTargets = rawRows.slice(0, 6);
  const overviews = await Promise.allSettled(
    topTargets.map((row) => getEntityOverviewCached(row.id)),
  );
  const questionMap = new Map<
    string,
    Array<{ slug: string; text: string; rate: number }>
  >();
  overviews.forEach((res, idx) => {
    if (res.status !== "fulfilled") return;
    const qs = (res.value.data.questions ?? [])
      .filter((q) => q?.slug && q?.text)
      .slice(0, 4)
      .map((q) => ({
        slug: q.slug,
        text: q.text,
        rate: Number.isFinite(q.inclusion_rate_4w) ? q.inclusion_rate_4w : 0,
      }));
    questionMap.set(topTargets[idx].id, qs);
  });

  const entries: TowerVehicleEntry[] = rawRows.map((row) => ({
    row,
    spec: lookupVehicleSpec(row.slug, row.name),
    topQuestions: questionMap.get(row.id) ?? [],
  }));

  return {
    cat,
    label: catMeta.name_ko || VEHICLE_CATEGORIES[cat],
    period: matrix ? periodLabel(matrix.window) : "",
    week: matrix?.window.to_week ?? "",
    window: matrix?.window ?? { from_week: "", to_week: "" },
    stale: Boolean(category.stale || boot.stale),
    entries,
    totalRows: rawRows.length,
  };
}

export async function loadCarDetail(cat: VehicleCategoryKey, slug: string) {
  const decoded = (() => {
    try {
      return decodeURIComponent(slug);
    } catch {
      return slug;
    }
  })();

  const categoryData = await loadTowerCategory(cat);
  const entry = categoryData.entries.find(
    (e) =>
      e.row.slug === slug ||
      e.row.slug === decoded ||
      e.row.id === slug ||
      e.row.id === decoded,
  );
  if (!entry) notFound();

  const overview = await getEntityOverviewCached(entry.row.id).catch(() => null);

  return {
    categoryData,
    entry,
    overview: overview?.data ?? null,
    stale: categoryData.stale || Boolean(overview?.stale),
  };
}
