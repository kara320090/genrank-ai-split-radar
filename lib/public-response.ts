import { GenRankApiError } from "@/lib/genrank-client";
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

export function publicError(err: unknown) {
  const known = err instanceof GenRankApiError;
  const status = known && err.status >= 400 && err.status <= 599 ? err.status : 500;
  const code = known ? err.code : "INTERNAL_ERROR";
  const message = code === "QUOTA_EXCEEDED" ? "오늘의 데이터 조회 한도에 도달했습니다."
    : status === 429 ? "분당 조회 한도에 도달했습니다. 잠시 후 다시 시도해 주세요."
    : status === 404 ? "요청한 데이터를 찾을 수 없습니다."
    : "GenRank 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
  const headers = new Headers({"Cache-Control":"private, no-store"});
  if (known && err.retryAfter) headers.set("Retry-After", String(err.retryAfter));
  return NextResponse.json({error:message, code}, {status,headers});
}
