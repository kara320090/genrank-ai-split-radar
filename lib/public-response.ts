import { NextResponse } from "next/server";
import type { ApiEnvelope } from "@/types/genrank";

// Share only successful, non-personalized data. Never publish the key owner's quota.
export function publicResponse<T>(envelope: ApiEnvelope<T>, ttlSeconds: number) {
  const { mode, stale, cached, fetchedAt, data } = envelope;
  const seconds = mode === "live" && !stale ? ttlSeconds : 0;
  return NextResponse.json({ mode, stale, cached, fetchedAt, data }, {
    headers: seconds > 0 ? {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Vercel-CDN-Cache-Control": "public, s-maxage=" + seconds,
    } : { "Cache-Control": "private, no-store" },
  });
}
