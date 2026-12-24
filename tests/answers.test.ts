import { describe, expect, it } from "vitest";
import { answerCode, compareTeams, readCode } from "@/lib/answers";
import { makeCases, type Suspect } from "@/lib/cases";
import { divide } from "@/lib/lesson";

function makeRow(id: string, values: number[], n = 8): Suspect {
  return {
    id,
    slug: id,
    name: id,
    cells: values.map((mentions, i) => ({
      model_id: "m" + i,
      name: "AI" + i,
      mentions,
      trials: n,
      rate: mentions / n,
      group: "global" as const,
    })),
  };
}

const sample = [
  makeRow("a", [2, 3]),
  makeRow("b", [2, 3]),
  makeRow("c", [2, 2]),
  makeRow("d", [3, 3]),
];
const mystery = makeCases(sample)[0];
const slips = divide(mystery)!;
const stamp = "외식 · 사건 01 · 2026-11-29 ~ 2026-12-20 · GenRank.com";

describe("answerCode and readCode", () => {
  it("round-trips picked candidate IDs with case and whitespace normalization", () => {
    const picked = slips[0].names.map((r) => r.id);
    const code = answerCode(stamp, mystery, "A", picked);
    expect(code).toMatch(/^A-[A-Z0-9]{3,}-[A-Z0-9]{3}$/);

    const decoded = readCode(stamp, mystery, "A", " " + code.toLowerCase().replaceAll("-", " ") + " ");
    expect(decoded?.map((r) => r.id)).toEqual(picked);
  });

  it("rejects wrong team, stamp, or tampered checksum", () => {
    const code = answerCode(stamp, mystery, "A", ["a", "b"]);
    expect(readCode(stamp, mystery, "B", code)).toBeNull();
    expect(readCode(stamp + "!", mystery, "A", code)).toBeNull();
    const last = code.at(-1) === "0" ? "1" : "0";
    expect(readCode(stamp, mystery, "A", code.slice(0, -1) + last)).toBeNull();
    expect(readCode(stamp, mystery, "A", "INVALID")).toBeNull();
  });

  it("supports large candidate pools (> 53 items) via BigInt bitmask", () => {
    const largePool: Suspect[] = Array.from({ length: 60 }, (_, i) =>
      makeRow("brand" + i, i === 0 || i === 59 ? [2, 3] : [i % 7, (i + 1) % 7], 10),
    );
    const largeCase = makeCases(largePool)[0];
    const picked = [largeCase.pool[0].id, largeCase.pool[59].id];
    const code = answerCode(stamp, largeCase, "B", picked);
    const decoded = readCode(stamp, largeCase, "B", code);
    expect(decoded?.map((r) => r.id)).toEqual(picked);
  });
});

describe("compareTeams", () => {
  it("reports clean intersection when both teams match their clue slips", () => {
    const res = compareTeams(slips[0].names, slips[1].names, slips);
    expect(res.clean).toBe(true);
    expect(res.common.map((r) => r.id)).toEqual(["a", "b"]);
    expect(res.onlyA.map((r) => r.id)).toEqual(["c"]);
    expect(res.onlyB.map((r) => r.id)).toEqual(["d"]);
  });

  it("identifies missing and extra selections for both teams", () => {
    const wrongA = [sample[0], sample[3]]; // picked d instead of b, c
    const wrongB = [sample[0], sample[1]]; // missed d
    const res = compareTeams(wrongA, wrongB, slips);
    expect(res.clean).toBe(false);
    expect(res.common.map((r) => r.id)).toEqual(["a"]);
    expect(res.onlyA.map((r) => r.id)).toEqual(["d"]);
    expect(res.onlyB.map((r) => r.id)).toEqual(["b"]);
    expect(res.feedback[0].missing.map((r) => r.id)).toEqual(["b", "c"]);
    expect(res.feedback[0].extra.map((r) => r.id)).toEqual(["d"]);
    expect(res.feedback[1].missing.map((r) => r.id)).toEqual(["d"]);
    expect(res.feedback[1].extra).toEqual([]);
  });
});
