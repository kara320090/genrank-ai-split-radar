import { publicResponse } from "@/lib/public-response";
import { NextResponse } from "next/server";
import { GenRankApiError, getSharedGenRankClient } from "@/lib/genrank-client";
import type { ApiEnvelope, BootstrapPayload } from "@/types/genrank";

export const dynamic = "force-dynamic";

export async function GET() {
  const client = getSharedGenRankClient();
  try {
    const [modelsEnv, runsEnv, categoriesEnv] = await Promise.all([
      client.getModels("ko"),
      client.getRuns("ko", 4),
      client.getCategories("ko", undefined, 1000),
    ]);

    const payload: ApiEnvelope<BootstrapPayload> = {
      mode: modelsEnv.mode,
      stale: modelsEnv.stale || runsEnv.stale || categoriesEnv.stale,
      cached: modelsEnv.cached && runsEnv.cached && categoriesEnv.cached,
      fetchedAt: modelsEnv.fetchedAt,
      quota: categoriesEnv.quota ?? runsEnv.quota ?? modelsEnv.quota,
      data: {
        models: modelsEnv.data,
        runs: runsEnv.data,
        categories: categoriesEnv.data,
      },
    };
    return publicResponse(payload, 1800);
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "초기 데이터를 불러오지 못했습니다.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
