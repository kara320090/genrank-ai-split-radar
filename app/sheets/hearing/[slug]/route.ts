import { NextResponse } from "next/server";
import { loadHearingBundle } from "@/lib/hearing-data";
import { buildHearingPdf } from "@/lib/hearing-pdf";
import { publicError } from "@/lib/public-response";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!slug || slug.length > 160) {
    return NextResponse.json({ error: "유효하지 않은 질문 주소입니다." }, { status: 400 });
  }
  try {
    const bundle = await loadHearingBundle();
    const pdfBytes = await buildHearingPdf(bundle, decodeURIComponent(slug));
    const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, "_");
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="hearing-card-${safeSlug}.pdf"`,
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=21600",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (err) {
    return publicError(err);
  }
}
