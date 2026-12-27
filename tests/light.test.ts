import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  analyzeLightingAnswers,
  buildLightCheckIcs,
  DESK_LAMP_QUESTION_SLUG,
  estimateLuxAndKelvinFromRgb,
  evaluateDeskLight,
  resolveLampSpec,
} from "@/lib/light";
import { generateDeskLightPdf } from "@/lib/light-pdf";
import type { QuestionResultsResponse } from "@/types/genrank";

describe("desk light optical engine", () => {
  it("estimates higher lux for bright white and warmer Kelvin for amber light", () => {
    const dark = estimateLuxAndKelvinFromRgb(20, 18, 15);
    const bright = estimateLuxAndKelvinFromRgb(220, 220, 215);
    const warm = estimateLuxAndKelvinFromRgb(230, 175, 110);
    const cool = estimateLuxAndKelvinFromRgb(185, 210, 245);

    expect(bright.lux).toBeGreaterThan(dark.lux * 4);
    expect(cool.kelvin).toBeGreaterThan(warm.kelvin + 1000);
  });

  it("applies inverse-square law and triggers KS 3:1 glare warning in dark rooms", () => {
    const benq = resolveLampSpec("벤큐 WiT MindDuo 2");
    const at40 = evaluateDeskLight({
      roomLux: 35,
      roomKelvin: 3000,
      goalId: "study",
      heightCm: 40,
      lamp: benq,
    });
    const at55 = evaluateDeskLight({
      roomLux: 35,
      roomKelvin: 3000,
      goalId: "study",
      heightCm: 55,
      lamp: benq,
    });

    expect(at40.lampLuxAtDesk).toBeGreaterThan(at55.lampLuxAtDesk);
    expect(at40.contrastRatio).toBeGreaterThan(3);
    expect(at40.verdict).toBe("glare");
  });

  it("detects dim desk for mood lamp and pass for balanced study room", () => {
    const lumena = resolveLampSpec("루메나 무드등 SPACE S");
    const dimEval = evaluateDeskLight({
      roomLux: 90,
      roomKelvin: 3000,
      goalId: "study",
      heightCm: 40,
      lamp: lumena,
    });
    expect(dimEval.verdict).toBe("dim");
    expect(dimEval.totalLux).toBeLessThan(300);

    const philips = resolveLampSpec("필립스 휴");
    const passEval = evaluateDeskLight({
      roomLux: 260,
      roomKelvin: 4500,
      goalId: "study",
      heightCm: 48,
      lamp: philips,
    });
    expect(passEval.verdict).toBe("pass");
    expect(passEval.contrastRatio).toBeLessThanOrEqual(3);
  });

  it("detects too-bright-sleep when a strong study lamp runs at bedtime", () => {
    const prism = resolveLampSpec("프리즘 브로드윙");
    const ev = evaluateDeskLight({
      roomLux: 50,
      roomKelvin: 3000,
      goalId: "sleep",
      heightCm: 40,
      lamp: prism,
    });
    expect(ev.verdict).toBe("too-bright-sleep");
  });

  it("analyzes real GenRank lighting answer texts for KS, 3:1 glare, lux, and Kelvin", () => {
    const sample: QuestionResultsResponse[] = [
      {
        question: {
          id: "q1",
          slug: DESK_LAMP_QUESTION_SLUG,
          text: "눈 안 아픈 공부용 스탠드 추천해 줘",
          status: "active",
          replaced_by: null,
          region_id: null,
          intent: "best",
          topic: null,
          categories: ["products-home-lighting"],
        },
        week_start: "2026-12-27",
        methodology_version: "v2",
        models: [],
        cells_4w: null,
        entities: [],
        responses: [
          {
            model_id: "chatgpt",
            measured_at: "2026-12-27T00:00:00Z",
            week_start: "2026-12-27",
            route: "api",
            search_location: null,
            response_text: "벤큐 WiT MindDuo 2는 40cm 높이에서 500룩스 이상, 4000K 색온도를 지원합니다.",
            entities: [],
            citations: [],
            status: "ok",
          },
          {
            model_id: "gemini",
            measured_at: "2026-12-27T00:00:00Z",
            week_start: "2026-12-27",
            route: "api",
            search_location: null,
            response_text: "눈부심 적은 LED 학습 스탠드를 고르세요.",
            entities: [],
            citations: [],
            status: "ok",
          },
        ],
      },
    ];

    const audit = analyzeLightingAnswers(sample);
    expect(audit.deskLampAnswers).toBe(2);
    expect(audit.deskLampKsCount).toBe(0);
    expect(audit.deskLampGlareCount).toBe(0);
    expect(audit.deskLampLuxNumberCount).toBe(1);
    expect(audit.deskLampKelvinNumberCount).toBe(1);
  });

  it("builds valid 2-event .ics reminder calendar", () => {
    const ics = buildLightCheckIcs({
      lampName: "벤큐 WiT MindDuo 2",
      goalLabel: "공부·독서",
      totalLux: 650,
      contrastRatio: 3.1,
      verdictLabel: "눈부심 경고",
      roomLux: 210,
      heightCm: 40,
      now: new Date("2026-12-28T09:00:00Z"),
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect((ics.match(/BEGIN:VEVENT/g) ?? []).length).toBe(2);
    expect(ics).toContain("책상 불빛 재측정");
    expect(ics).toContain("GenRank 조명 순위");
  });

  it("generates valid 1-page Korean prescription PDF with Pretendard", async () => {
    const lamp = resolveLampSpec("필립스 휴");
    const ev = evaluateDeskLight({
      roomLux: 210,
      roomKelvin: 6500,
      goalId: "study",
      heightCm: 40,
      lamp,
    });
    const pdf = await generateDeskLightPdf({
      lampName: "필립스 휴",
      lampSlug: "philips-hue",
      rank: 1,
      periodText: "2026-12-06 ~ 2026-12-27 · 4주 누적",
      weekStart: "2026-12-27",
      evaluation: ev,
      deskLampKsCount: 0,
      deskLampAnswers: 6,
      deskLampGlareCount: 0,
      genRankUrl: "https://www.genrank.com/ko-kr/e/philips-hue",
    });
    expect(pdf.length).toBeGreaterThan(20_000);
    expect(Buffer.from(pdf.slice(0, 5)).toString("ascii")).toBe("%PDF-");
  });

  it("enforces mobile-first clean tokens in app/phone.css", async () => {
    const css = await readFile(path.join(process.cwd(), "app", "phone.css"), "utf8");
    expect(css).toContain("@media (min-width: 900px)");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("font-size: 16px");
    expect(css).toContain("word-break: keep-all");
    expect(css).toContain("overflow-x: clip");
    expect(css).not.toMatch(/linear-gradient|radial-gradient|backdrop-filter/i);
  });
});
