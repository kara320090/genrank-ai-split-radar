import { makeCases } from "@/lib/cases";
import { divide, topics } from "@/lib/lesson";
import { resolvePage } from "@/lib/pages";
import { periodLabel } from "@/lib/proof";
import { buildLessonPdf } from "@/lib/sheets";

export const runtime = "nodejs";
export const revalidate = 21600;

export async function GET(
  _: Request,
  { params }: { params: Promise<{ topic: string; week: string; round: string }> },
) {
  const { topic, week, round } = await params;
  if (
    !Object.hasOwn(topics, topic) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(week) ||
    !/^[1-9]\d?$/.test(round)
  ) {
    return new Response("Not Found", { status: 404 });
  }

  const { category } = await resolvePage("/proof/" + topic);
  const { matrix, category: cat, splitAnalysis } = category.data;
  if (!matrix || matrix.window.to_week !== week) {
    return new Response("Not Found", { status: 404 });
  }

  const rows = (splitAnalysis?.rows ?? []).map(({ id, slug, name, cells }) => ({
    id,
    slug,
    name,
    cells,
  }));
  const rounds = makeCases(rows).filter((c) => c.best.length >= 2);
  const roundNum = Number(round);
  if (roundNum < 1 || roundNum > rounds.length) {
    return new Response("Not Found", { status: 404 });
  }

  const c = rounds[roundNum - 1];
  const slips = divide(c);
  if (!slips) {
    return new Response("Not Found", { status: 404 });
  }

  const pdfBytes = await buildLessonPdf({
    topicLabel: cat.name_ko,
    period: periodLabel(matrix.window),
    roundNumber: roundNum,
    c,
    slips,
    demo: category.mode === "demo",
  });

  return new Response(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="casebook-${topic}-${week}-round${roundNum}.pdf"`,
      "Cache-Control": "public, max-age=21600",
      "X-Robots-Tag": "noindex",
    },
  });
}
