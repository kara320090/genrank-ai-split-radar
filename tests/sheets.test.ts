import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { analyzeCategorySplit } from "@/lib/analytics";
import { makeCases } from "@/lib/cases";
import { getDemoMatrix } from "@/lib/demo-data";
import { divide } from "@/lib/lesson";
import { buildLessonPdf } from "@/lib/sheets";

describe("buildLessonPdf", () => {
  it("generates a valid 3-page A4 PDF with embedded Pretendard Korean fonts", async () => {
    const rows = analyzeCategorySplit(
      getDemoMatrix("services-restaurant-brands")!,
      null,
    ).rows;
    const c = makeCases(rows).find((item) => item.best.length >= 2)!;
    const slips = divide(c)!;

    const bytes = await buildLessonPdf({
      topicLabel: "외식 프랜차이즈",
      period: "2026-11-29 ~ 2026-12-20 · 4주 누적",
      roundNumber: 1,
      c,
      slips,
      demo: true,
    });

    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe("%PDF-");

    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(3);
    expect(bytes.byteLength).toBeGreaterThan(100_000);
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      expect(width).toBeCloseTo(595.28, 1);
      expect(height).toBeCloseTo(841.89, 1);
    }
  });
});
