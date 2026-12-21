import type { SplitBrandRow } from "@/types/genrank";

export const source = (kind: "c" | "e" | "q", slug: string) =>
  "https://www.genrank.com/ko-kr/" + kind + "/" + encodeURIComponent(slug);
export const route = (...parts: (string | number)[]) =>
  "/" + parts.map(p => encodeURIComponent(String(p))).join("/");
export const EPS = 1e-10;
export const percent = (rate: number) => (rate * 100).toFixed(2) + "%";

export function compare(a: SplitBrandRow, b: SplitBrandRow) {
  if (a.id === b.id) return null;
  const matched = a.cells.flatMap(x => {
    const y = b.cells.find(c => c.model_id === x.model_id);
    if (!y || x.group === "other" || x.group !== y.group ||
        [x, y].some(c => !Number.isInteger(c.trials) || c.trials <= 0 ||
          !Number.isInteger(c.mentions) || c.mentions < 0 || c.mentions > c.trials)) return [];
    return [{ x, y, delta: x.mentions / x.trials - y.mentions / y.trials }];
  });
  const average = (group: "domestic" | "global") => {
    const cells = matched.filter(c => c.x.group === group);
    const mean = (side: "x" | "y") => cells.reduce((s,c) => s + c[side].mentions / c[side].trials, 0) / cells.length;
    return cells.length ? [mean("x"), mean("y")] : null;
  };
  const g = average("global"), d = average("domestic");
  if (!g || !d) return null;
  const left = g[0] - g[1], right = d[0] - d[1];
  const cross = left * right < 0 && Math.min(Math.abs(left), Math.abs(right)) > EPS
    ? 100 * left / (left - right) : null;
  return {a, b, g, d, matched, cross, swing: Math.abs(left - right)};
}

export type Pair = NonNullable<ReturnType<typeof compare>>;
export function pairs(rows: SplitBrandRow[]) {
  const choices: Pair[] = [];
  for (const [i, a] of rows.entries()) {
    for (const b of rows.slice(i + 1)) {
      const pair = compare(a, b);
      if (pair) choices.push(pair);
    }
  }
  return choices.sort((x,y) => Number(y.cross !== null) - Number(x.cross !== null) || y.swing - x.swing);
}

export function simulate(pair: Pair, mix: number) {
  if (!Number.isInteger(mix) || mix < 0 || mix > 100) throw new RangeError("Invalid share");
  const scores = pair.g.map((v,i) => (v * (100 - mix) + pair.d[i] * mix) / 100);
  const diff = scores[0] - scores[1];
  const leader = Math.abs(diff) < EPS ? null : diff > 0 ? pair.a : pair.b;
  const gap = Math.abs(diff) * 100;
  const line = leader ? leader.name + " 우세 · " + (gap < .005 ? "0.005 미만" : gap.toFixed(2)) + "%p" : "두 브랜드 동률";
  const decisive = pair.matched.map(c => {
    const group = c.x.group;
    const n = pair.matched.filter(m => m.x.group === group).length;
    return { ...c, points: c.delta * (group === "global" ? 100 - mix : mix) / n };
  }).sort((a,b) => Math.abs(b.points) - Math.abs(a.points));
  return { scores, diff, leader, line, decisive };
}

export function audienceShare(global: number, domestic: number) {
  if (![global,domestic,global+domestic].every(n=>Number.isSafeInteger(n) && n>=0) || global+domestic===0) return null;
  return Math.round(domestic / (global + domestic) * 100);
}

// A one-sided sensitivity test. Hold every service denominator and the
// leader fixed. Each eligible missed mention has the same gain per service.
// Taking the largest gains first minimizes the number of additions.
export function reversalTest(pair: Pair, mix: number) {
  const {leader,diff} = simulate(pair,mix);
  if (!leader) return null;
  const behind = leader.id === pair.a.id ? pair.b : pair.a;
  const options = pair.matched.flatMap(({x,y}) => {
    const cell = behind.id === pair.a.id ? x : y;
    const n = pair.matched.filter(m => m.x.group === x.group).length;
    const weight = (x.group === "global" ? 100-mix : mix) / 100;
    if (!weight || cell.mentions === cell.trials) return [];
    return [{cell, gain: weight / (n * cell.trials)}];
  }).sort((a,b) => b.gain - a.gain);
  let extra = 0, total = 0;
  const plan = [];
  for (const {cell,gain} of options) {
    const count = Math.min(cell.trials-cell.mentions,
      Math.floor((Math.abs(diff)+EPS-extra) / gain)+1);
    extra += count*gain;
    total += count;
    plan.push({name:cell.name,count,mentions:cell.mentions,trials:cell.trials});
    if (extra > Math.abs(diff)+EPS) return {behind,total,plan,newGap:(extra-Math.abs(diff))*100};
  }
  return null;
}
