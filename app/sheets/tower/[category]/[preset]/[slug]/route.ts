import { evaluateParking, getPreset } from "@/lib/tower";
import { isVehicleCategory, loadCarDetail } from "@/lib/tower-data";
import { buildTowerPdf } from "@/lib/tower-pdf";

export const runtime = "nodejs";
export const revalidate = 21600;

export async function GET(
  _: Request,
  { params }: { params: Promise<{ category: string; preset: string; slug: string }> },
) {
  const { category, preset: presetId, slug } = await params;
  if (!isVehicleCategory(category)) {
    return new Response("Not Found", { status: 404 });
  }

  try {
    const { categoryData, entry } = await loadCarDetail(category, slug);
    if (!entry.spec) {
      return new Response("Spec not found", { status: 404 });
    }
    const preset = getPreset(presetId);
    const evaluation = evaluateParking(entry.spec, preset);
    const pdfBytes = await buildTowerPdf({
      carName: entry.row.name,
      categoryLabel: categoryData.label,
      overallRatePct: (entry.row.overallRate * 100).toFixed(1),
      period: categoryData.period,
      preset,
      spec: entry.spec,
      evaluation,
    });

    const safeSlug = encodeURIComponent(entry.row.slug);
    return new Response(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="tower-${safeSlug}-${preset.id}.pdf"`,
        "Cache-Control": "public, max-age=21600",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return new Response("Unable to generate PDF", { status: 503 });
  }
}
