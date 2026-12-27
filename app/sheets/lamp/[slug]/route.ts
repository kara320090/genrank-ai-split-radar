import { NextRequest } from "next/server";
import { DEFAULT_GOAL_ID, evaluateDeskLight, getRoomGoal, type RoomGoalId } from "@/lib/light";
import { loadLampDetail } from "@/lib/light-data";
import { generateDeskLightPdf } from "@/lib/light-pdf";
import { source } from "@/lib/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const sp = req.nextUrl.searchParams;

  try {
    const detail = await loadLampDetail(slug);
    if (!detail) {
      return new Response("조명을 찾을 수 없습니다.", { status: 404 });
    }

    const goal = getRoomGoal((sp.get("goal") as RoomGoalId) || DEFAULT_GOAL_ID);
    const roomLux = Math.max(20, Math.min(800, Number(sp.get("lux")) || 210));
    const roomKelvin = Math.max(2200, Math.min(7500, Number(sp.get("k")) || 6500));
    const heightCm = Math.max(30, Math.min(60, Number(sp.get("h")) || 40));

    const evaluation = evaluateDeskLight({
      roomLux,
      roomKelvin,
      goalId: goal.id,
      heightCm,
      lamp: detail.lamp.spec,
    });

    const bytes = await generateDeskLightPdf({
      lampName: detail.lamp.name,
      lampSlug: detail.lamp.slug,
      rank: detail.lamp.rank,
      periodText: detail.bundle.periodText,
      weekStart: detail.bundle.weekStart,
      evaluation,
      deskLampKsCount: detail.bundle.audit.deskLampKsCount,
      deskLampAnswers: detail.bundle.audit.deskLampAnswers,
      deskLampGlareCount: detail.bundle.audit.deskLampGlareCount,
      genRankUrl: source("e", detail.lamp.slug),
    });

    const safeName = detail.lamp.slug.replace(/[^a-zA-Z0-9_-]/g, "_");
    return new Response(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="desk-light-${safeName}.pdf"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new Response("점검표 PDF를 생성하지 못했습니다.", { status: 503 });
  }
}
