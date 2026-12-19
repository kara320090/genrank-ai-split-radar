import { publicResponse, publicError } from "@/lib/public-response";
import { loadCategory } from "@/lib/dashboard";
import { NextResponse } from "next/server";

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

  try {
    const result = await loadCategory(key);
    return publicResponse(result, result.data.warnings.length ? 0 : 21600);
  } catch (err) {
    return publicError(err);
  }
}
