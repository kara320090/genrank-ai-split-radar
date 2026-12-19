import { publicResponse, publicError } from "@/lib/public-response";
import { NextRequest, NextResponse } from "next/server";
import { getSharedGenRankClient } from "@/lib/genrank-client";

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
    return publicError(err);
  }
}
