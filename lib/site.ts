import { unstable_cache } from "next/cache";
import { getSharedGenRankClient } from "./genrank-client";

export const origin = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
      ? "https://" + process.env.VERCEL_URL
      : process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : "http://localhost:3000"),
);

export const source = (kind: "c" | "e" | "q", slug: string) =>
  `https://www.genrank.com/ko-kr/${kind}/${encodeURIComponent(slug)}`;

export function periodLabel(window: { from_week: string; to_week: string }): string {
  const { from_week: from, to_week: to } = window;
  if (from === to) return `${from} 측정 주`;
  const weeks = (Date.parse(to) - Date.parse(from)) / 604800000 + 1;
  return `${from} ~ ${to} · ${Number.isInteger(weeks) && weeks > 1 ? `${weeks}주 ` : ""}누적`;
}

export const getEntityOverviewCached = unstable_cache(
  async (id: string) => {
    const { mode, stale, cached, fetchedAt, data } =
      await getSharedGenRankClient().getEntityOverview(id, "ko");
    return { mode, stale, cached, fetchedAt, data };
  },
  ["entity-hearing-v2", "live"],
  { revalidate: 21600 },
);
