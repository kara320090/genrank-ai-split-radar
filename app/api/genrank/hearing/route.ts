import { NextResponse } from "next/server";
import { loadHearingBundle } from "@/lib/hearing-data";
import { publicError } from "@/lib/public-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const bundle = await loadHearingBundle();
    return NextResponse.json(bundle, {
      status: 200,
      headers: {
        "Cache-Control": bundle.stale
          ? "no-store"
          : "public, s-maxage=3600, stale-while-revalidate=21600",
      },
    });
  } catch (err) {
    return publicError(err);
  }
}
