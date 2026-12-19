import { publicResponse } from "@/lib/public-response";
import { NextResponse } from "next/server";
import { GenRankApiError, getSharedGenRankClient } from "@/lib/genrank-client";
import {
  analyzeCategorySplit,
  analyzeCitationProfile,
  buildCategoryQuiz,
} from "@/lib/analytics";
import type { ApiEnvelope, CategoryBundle } from "@/types/genrank";

export const dynamic = "force-dynamic";

const SLUG_RE = /^[a-z0-9_-]+$/i;

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;
  if (!key || key.length > 120 || !SLUG_RE.test(key)) {
    return NextResponse.json(
      { error: "유효하지 않은 카테고리 키입니다.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const client = getSharedGenRankClient();
  const warnings: string[] = [];

  const [rankingsRes, matrixRes, historyRes, citationsRes, modelsRes] =
    await Promise.allSettled([
      client.getCategoryRankings(key, "ko", 30),
      client.getCategoryMatrix(key, "ko", 15),
      client.getCategoryHistory(key, "ko", 12, 5),
      client.getCategoryCitations(key, "ko", 20, 3),
      client.getModels("ko"),
    ]);

  const rankingsEnv = rankingsRes.status === "fulfilled" ? rankingsRes.value : null;
  const matrixEnv = matrixRes.status === "fulfilled" ? matrixRes.value : null;
  const historyEnv = historyRes.status === "fulfilled" ? historyRes.value : null;
  const citationsEnv = citationsRes.status === "fulfilled" ? citationsRes.value : null;
  const modelsEnv = modelsRes.status === "fulfilled" ? modelsRes.value : null;

  if (!rankingsEnv && !matrixEnv) {
    const firstErr =
      rankingsRes.status === "rejected"
        ? rankingsRes.reason
        : matrixRes.status === "rejected"
        ? matrixRes.reason
        : null;
    if (firstErr instanceof GenRankApiError) {
      return NextResponse.json(
        { error: firstErr.message, code: firstErr.code },
        { status: firstErr.status }
      );
    }
    return NextResponse.json(
      { error: "카테고리 데이터를 찾을 수 없습니다.", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  if (rankingsRes.status === "rejected") {
    warnings.push("공식 순위 정보를 불러오지 못했습니다.");
  }
  if (matrixRes.status === "rejected") {
    warnings.push("모델별 언급 매트릭스를 불러오지 못했습니다.");
  }
  if (historyRes.status === "rejected") {
    warnings.push("주간 순위 추이 데이터가 아직 충분하지 않습니다.");
  }
  if (citationsRes.status === "rejected") {
    warnings.push("인용 출처 분석 데이터가 아직 집계되지 않았습니다.");
  }

  const category =
    rankingsEnv?.data.category ??
    matrixEnv?.data.category ??
    historyEnv?.data.category ??
    citationsEnv!.data.category;

  const modelNameMap: Record<string, string> = {};
  if (modelsEnv) {
    for (const m of modelsEnv.data.models) {
      modelNameMap[m.model_id] = m.name;
    }
  }
  if (matrixEnv) {
    for (const s of matrixEnv.data.surfaces) {
      modelNameMap[s.model_id] = s.name;
    }
  }

  const splitAnalysis = matrixEnv
    ? analyzeCategorySplit(matrixEnv.data, rankingsEnv?.data ?? null)
    : null;

  const citationProfile = citationsEnv
    ? analyzeCitationProfile(citationsEnv.data, modelNameMap)
    : null;

  const quizQuestions = buildCategoryQuiz(
    category.name_ko,
    rankingsEnv?.data ?? null,
    splitAnalysis
  );

  const primaryEnv = matrixEnv ?? rankingsEnv!;
  const payload: ApiEnvelope<CategoryBundle> = {
    mode: primaryEnv.mode,
    stale: Boolean(
      rankingsEnv?.stale ||
        matrixEnv?.stale ||
        historyEnv?.stale ||
        citationsEnv?.stale
    ),
    cached: Boolean(
      (rankingsEnv?.cached ?? true) &&
        (matrixEnv?.cached ?? true) &&
        (historyEnv?.cached ?? true) &&
        (citationsEnv?.cached ?? true)
    ),
    fetchedAt: primaryEnv.fetchedAt,
    quota:
      citationsEnv?.quota ??
      historyEnv?.quota ??
      matrixEnv?.quota ??
      rankingsEnv?.quota,
    data: {
      category,
      rankings: rankingsEnv?.data ?? null,
      matrix: matrixEnv?.data ?? null,
      history: historyEnv?.data ?? null,
      citations: citationsEnv?.data ?? null,
      splitAnalysis,
      citationProfile,
      quizQuestions,
      warnings,
    },
  };

  return publicResponse(payload, warnings.length ? 0 : 21600);
}
