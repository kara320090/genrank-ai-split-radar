import { describe, expect, it } from "vitest";
import { compareWeek, pack, snapshot, unpack, type Evidence } from "@/lib/revisit";
import type { Suspect } from "@/lib/cases";
import type { EntityOverviewResponse } from "@/types/genrank";

const rowA: Suspect = {
  id: "ent-a",
  slug: "shinjeon",
  name: "신전떡볶이",
  cells: [
    { model_id: "m2", name: "B", mentions: 2, trials: 4, rate: 0.5, group: "global" },
    { model_id: "m1", name: "A", mentions: 3, trials: 4, rate: 0.75, group: "global" },
  ],
};

const evA: Evidence = {
  row: rowA,
  q: {
    slug: "q-old",
    text: "떡볶이 프랜차이즈 추천해 줘",
    mentions: 4,
    trials: 8,
    counts: ["2/4", "2/4"],
  },
};

const w1 = { from_week: "2026-11-22", to_week: "2026-12-13" };
const w2 = { from_week: "2026-11-29", to_week: "2026-12-20" };

function makeEnv(
  dates: { from_week: string; to_week: string },
  questions: Array<{ slug: string; text: string; m1: number; m2: number; trials?: number }>,
): EntityOverviewResponse {
  return {
    entity: { id: "ent-a" },
    questions: questions.map((q) => ({
      slug: q.slug,
      text: q.text,
      from_week: dates.from_week,
      to_week: dates.to_week,
      models: [
        { model_id: "m1", mentions: q.m1, trials: q.trials ?? 4 },
        { model_id: "m2", mentions: q.m2, trials: q.trials ?? 4 },
      ],
    })),
  } as EntityOverviewResponse;
}

describe("snapshot / pack / unpack", () => {
  it("round-trips Korean question text and counts safely", () => {
    const snap = snapshot([evA], w1, false);
    const token = pack(snap);
    expect(token).not.toMatch(/[+/=]/);
    const decoded = unpack(token, false);
    expect(decoded).toEqual(snap);
    expect(decoded?.items[0].text).toBe("떡볶이 프랜차이즈 추천해 줘");
  });

  it("rejects mode mismatch, invalid dates, missing text, and malformed tokens", () => {
    const token = pack(snapshot([evA], w1, false));
    expect(unpack(token, true)).toBeNull();
    expect(unpack("not-a-valid-token!", false)).toBeNull();

    const noText = { ...snapshot([evA], w1, false), items: [{ id: "ent-a", name: "a", slug: "q", m: 1, n: 2 }] };
    const noTextToken = btoa(JSON.stringify(noText)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    expect(unpack(noTextToken, false)).toBeNull();

    const badDate = { ...snapshot([evA], w1, false), from: "2026-12-30", to: "2026-12-13" };
    const badDateToken = btoa(unescape(encodeURIComponent(JSON.stringify(badDate)))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    expect(unpack(badDateToken, false)).toBeNull();
  });
});

describe("compareWeek", () => {
  it("returns 0 delta when comparing the same week", () => {
    const snap = snapshot([evA], w1, false);
    const env = makeEnv(w1, [{ slug: "q-old", text: "떡볶이 추천", m1: 2, m2: 2 }]);
    const res = compareWeek(snap, 0, rowA, env, w1);
    expect(res).not.toBeNull();
    expect(res?.delta).toBe(0);
    expect(res?.changed).toBe(false);
  });

  it("computes %p delta and detects changed top question in the next week", () => {
    const snap = snapshot([evA], w1, false);
    const env = makeEnv(w2, [
      { slug: "q-old", text: "떡볶이 프랜차이즈 추천해 줘", m1: 3, m2: 3 },
      { slug: "q-new", text: "매운 떡볶이 브랜드 어디가 좋아?", m1: 4, m2: 3 },
    ]);
    const res = compareWeek(snap, 0, rowA, env, w2);
    expect(res?.delta).toBeCloseTo(25, 5);
    expect(res?.changed).toBe(true);
    expect(res?.top.slug).toBe("q-new");
  });

  it("returns null delta when old question is absent in the new week", () => {
    const snap = snapshot([evA], w1, false);
    const env = makeEnv(w2, [{ slug: "q-new", text: "새 질문", m1: 3, m2: 4 }]);
    const res = compareWeek(snap, 0, rowA, env, w2);
    expect(res?.current).toBeNull();
    expect(res?.delta).toBeNull();
    expect(res?.changed).toBe(true);
  });

  it("rejects mismatched models, older target dates, or different window length", () => {
    const snap = snapshot([evA], w2, false);
    const env = makeEnv(w2, [{ slug: "q-old", text: "t", m1: 2, m2: 2 }]);
    expect(compareWeek(snap, 0, rowA, env, w1)).toBeNull();
    expect(compareWeek(snap, 0, rowA, env, { from_week: "2026-12-06", to_week: "2026-12-20" })).toBeNull();
    const diffModel = { ...rowA, cells: [rowA.cells[0]] };
    expect(compareWeek(snap, 0, diffModel, env, w2)).toBeNull();
  });
});
