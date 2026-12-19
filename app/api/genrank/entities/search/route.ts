import { publicResponse } from "@/lib/public-response";
import { NextRequest, NextResponse } from "next/server";
import { GenRankApiError, getSharedGenRankClient } from "@/lib/genrank-client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2 || q.length > 100) {
    return NextResponse.json(
      { error: "검색어는 2~100자 사이로 입력해 주세요.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const client = getSharedGenRankClient();
  try {
    const env = await client.searchEntities(q, "ko", 10);
    return publicResponse(env, 0);
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "브랜드 검색 중 오류가 발생했습니다.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
