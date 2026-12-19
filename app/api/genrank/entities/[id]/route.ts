import { publicResponse } from "@/lib/public-response";
import { NextResponse } from "next/server";
import { GenRankApiError, getSharedGenRankClient } from "@/lib/genrank-client";

export const dynamic = "force-dynamic";

const ID_RE = /^[\p{L}\p{M}\p{N}_-]+$/u;

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 120 || !ID_RE.test(id)) {
    return NextResponse.json(
      { error: "유효하지 않은 브랜드 식별자입니다.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const client = getSharedGenRankClient();
  try {
    const env = await client.getEntityOverview(id, "ko");
    return publicResponse(env, env.data.partial?.length ? 0 : 21600);
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "브랜드 상세 정보를 불러오지 못했습니다.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
