import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  TOWER_PRESETS,
  buildInquiryMessage,
  evaluateParking,
  formatFailureBadge,
  getPreset,
  lookupVehicleSpec,
  summarizeCategoryTower,
  type TowerVehicleEntry,
} from "@/lib/tower";
import { buildTowerPdf } from "@/lib/tower-pdf";
import type { SplitBrandRow } from "@/types/genrank";

function mockEntry(slug: string, name: string, overallRate = 0.3): TowerVehicleEntry {
  return {
    row: {
      id: "id-" + slug,
      slug,
      name,
      overallRate,
      cells: [],
    } as unknown as SplitBrandRow,
    spec: lookupVehicleSpec(slug, name),
    topQuestions: [],
  };
}

describe("tower legal presets and specs", () => {
  it("defines all 4 Korean legal mechanical tower presets", () => {
    expect(TOWER_PRESETS.map((p) => p.id)).toEqual([
      "medium",
      "large-sedan",
      "large-rv",
      "ev-2024",
    ]);
  });

  it("matches real vehicles accurately and returns null for unknown cars", () => {
    expect(lookupVehicleSpec("기아-ev3")?.height).toBe(1560);
    expect(lookupVehicleSpec(encodeURIComponent("기아-ev3"))?.weight).toBe(1750);
    expect(lookupVehicleSpec("kia-ev9-2")?.weight).toBe(2550);
    expect(lookupVehicleSpec("unknown-concept-car-9999")).toBeNull();
  });

  it("flags height, width, length, and weight overflows accurately on medium tower", () => {
    const medium = getPreset("medium");
    const casperEv = evaluateParking(lookupVehicleSpec("현대-캐스퍼-일렉트릭")!, medium);
    expect(casperEv.pass).toBe(false);
    expect(casperEv.failures).toHaveLength(1);
    expect(casperEv.failures[0]).toMatchObject({ axis: "height", overflow: 25 });
    expect(formatFailureBadge(casperEv)).toBe("전고 +25mm 초과");

    const ev3 = evaluateParking(lookupVehicleSpec("기아-ev3")!, medium);
    expect(ev3.pass).toBe(false);
    expect(ev3.failures[0]).toMatchObject({ axis: "height", overflow: 10 });

    const modelY = evaluateParking(lookupVehicleSpec("테슬라-model-y")!, medium);
    expect(modelY.pass).toBe(false);
    expect(modelY.failures.map((f) => f.axis)).toEqual(["width", "height", "weight"]);
    expect(formatFailureBadge(modelY)).toBe("3개 항목 초과");

    const model3 = evaluateParking(lookupVehicleSpec("tesla-model-3-2")!, medium);
    expect(model3.pass).toBe(true);
    expect(model3.tight).toBe(false);

    const k8 = evaluateParking(lookupVehicleSpec("기아-k8")!, medium);
    expect(k8.pass).toBe(true);
    expect(k8.tight).toBe(true); // 5050mm exact boundary

    const bmw5 = evaluateParking(lookupVehicleSpec("bmw-5시리즈")!, medium);
    expect(bmw5.pass).toBe(false);
    expect(bmw5.failures[0]).toMatchObject({ axis: "length", overflow: 10 });
  });

  it("flags Kia EV9 even on the 2024 relaxed EV tower preset (2,350kg)", () => {
    const ev2024 = getPreset("ev-2024");
    const ev9 = evaluateParking(lookupVehicleSpec("kia-ev9-2")!, ev2024);
    expect(ev9.pass).toBe(false);
    expect(ev9.failures).toHaveLength(1);
    expect(ev9.failures[0]).toMatchObject({ axis: "weight", overflow: 200 });
  });

  it("applies roof rack (+80mm), unfolded mirrors (+220mm), and alt trim options", () => {
    const medium = getPreset("medium");
    const model3Base = evaluateParking(lookupVehicleSpec("tesla-model-3-2")!, medium);
    expect(model3Base.pass).toBe(true);

    const model3Mirror = evaluateParking(lookupVehicleSpec("tesla-model-3-2")!, medium, {
      mirrorUnfolded: true,
    });
    expect(model3Mirror.pass).toBe(false);
    expect(model3Mirror.failures[0].axis).toBe("width");

    const ev3Alt = evaluateParking(lookupVehicleSpec("기아-ev3")!, medium, {
      roofRack: true,
      useAltTrim: true,
    });
    expect(ev3Alt.effective.height).toBe(1640);
    expect(ev3Alt.effective.weight).toBe(1850);
  });

  it("summarizes live category entries and builds inquiry SMS", () => {
    const medium = getPreset("medium");
    const entries = [
      mockEntry("기아-ev3", "기아 EV3", 0.5),
      mockEntry("현대-캐스퍼-일렉트릭", "현대 캐스퍼 일렉트릭", 0.46),
      mockEntry("tesla-model-3-2", "Tesla Model 3", 0.11),
      mockEntry("unlisted-car", "미등록 차", 0.05),
    ];
    const summary = summarizeCategoryTower(entries, medium);
    expect(summary.matched).toHaveLength(3);
    expect(summary.failed).toHaveLength(2);
    expect(summary.passed).toHaveLength(1);
    expect(summary.unknown).toHaveLength(1);
    expect(summary.topBlocked?.row.name).toBe("기아 EV3");
    expect(summary.topAlternatives[0].row.name).toBe("Tesla Model 3");

    const sms = buildInquiryMessage("기아 EV3", summary.failed[0].evaluation!, medium.label, medium);
    expect(sms).toContain("기아 EV3");
    expect(sms).toContain("전고 +10mm 초과");
    expect(sms).toContain("주차장법 시행규칙 제16조의2");
  });
});

describe("buildTowerPdf", () => {
  it("generates a valid 1-page A4 PDF card with embedded Pretendard fonts", async () => {
    const spec = lookupVehicleSpec("기아-ev3")!;
    const preset = getPreset("medium");
    const evaluation = evaluateParking(spec, preset);
    const bytes = await buildTowerPdf({
      carName: "기아 EV3",
      categoryLabel: "전기차",
      overallRatePct: "50.0",
      period: "2026-11-29 ~ 2026-12-20 · 4주 누적",
      preset,
      spec,
      evaluation,
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(100_000);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
  });
});
