"use client";
import {source,route} from "@/lib/mix";

import { useMemo, useState } from "react";
import {
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Minus,

  Sparkles,
  Globe,
  Compass,
} from "lucide-react";
import type { CategoryBundle, CategorySummary, SurfaceGroup } from "@/types/genrank";
import { HistoryChart } from "@/components/HistoryChart";

interface RadarTabProps {
  categories: CategorySummary[];
  selectedKey: string;
  onSelectCategory: (key: string) => void;
  bundle: CategoryBundle | null;
  loading: boolean;
  error: string | null;
  onInspectBrand: (slugOrId: string) => void;
}

function heatCellClass(rate: number): string {
  if (rate >= 0.8) return "bg-emerald-600 text-white";
  if (rate >= 0.65) return "bg-emerald-500/85 text-white";
  if (rate >= 0.5) return "bg-emerald-100 text-emerald-950";
  if (rate >= 0.35) return "bg-sky-100 text-sky-950";
  if (rate >= 0.2) return "bg-slate-100 text-slate-700";
  return "bg-slate-50 text-slate-400";
}

function groupBadge(group: SurfaceGroup) {
  if (group === "domestic") {
    return (
      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
        <Compass className="h-2.5 w-2.5" />
        국내 포털
      </span>
    );
  }
  if (group === "global") {
    return (
      <span className="inline-flex items-center gap-0.5 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800">
        <Globe className="h-2.5 w-2.5" />
        글로벌
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
      기타
    </span>
  );
}

function ScoreGauge({ score, verdict }: { score: number; verdict: string }) {
  const r = 44;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.max(0, Math.min(100, score)) / 100);
  const strokeColor =
    verdict === "high_split"
      ? "#DC2626"
      : verdict === "moderate_split"
      ? "#D97706"
      : "#10B981";

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={r} fill="none" stroke="#E2E8F0" strokeWidth="10" />
        <circle
          cx="55"
          cy="55"
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{score}</span>
        <span className="text-[10px] font-medium text-slate-500">/ 100</span>
      </div>
    </div>
  );
}

export function RadarTab({
  categories,
  selectedKey,
  onSelectCategory,
  bundle,
  loading,
  error,
  onInspectBrand,
}: RadarTabProps) {
  const [catSearch, setCatSearch] = useState("");
  const [sortBy, setSortBy] = useState<"rank" | "gap">("rank");

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categories.slice(0, 60);
    return categories
      .filter(
        (c) =>
          c.name_ko.toLowerCase().includes(q) ||
          (c.name_en ?? "").toLowerCase().includes(q) ||
          c.key.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [categories, catSearch]);

  const quickChips = useMemo(() => categories.slice(0, 6), [categories]);

  const sortedRows = useMemo(() => {
    const rows = bundle?.splitAnalysis?.rows ?? [];
    if (sortBy === "gap") {
      return [...rows].sort((a, b) => Math.abs(b.gapPctPoints) - Math.abs(a.gapPctPoints));
    }
    return [...rows].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  }, [bundle, sortBy]);

  const split = bundle?.splitAnalysis ?? null;

  return (
    <div className="space-y-6">
      {/* Category Selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder={`카테고리 검색 (전체 ${categories.length}개)...`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {quickChips.map((c) => {
              const active = c.key === selectedKey;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => onSelectCategory(c.key)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {c.name_ko}
                </button>
              );
            })}
          </div>
        </div>

        {catSearch.trim().length > 0 && (
          <div className="mt-3 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto border-t border-slate-100 pt-3">
            {filteredCategories.length === 0 ? (
              <span className="text-xs text-slate-500">일치하는 카테고리가 없습니다.</span>
            ) : (
              filteredCategories.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => {
                    onSelectCategory(c.key);
                    setCatSearch("");
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                    c.key === selectedKey
                      ? "border-indigo-300 bg-indigo-50 font-semibold text-indigo-900"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {c.name_ko}
                  <span className="ml-1 text-[10px] text-slate-400">({c.brands})</span>
                </button>
              ))
            )}
          </div>
        )}
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading && (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
          ))}
        </div>
      )}

      {!loading && bundle && split && (
        <>
          {bundle.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
              {bundle.warnings.join(" · ")}
            </div>
          )}

          {/* Hero Split Verdict Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {split.globalLeader && split.domesticLeader && <ScoreGauge score={split.splitScore} verdict={split.verdict} />}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {bundle.category.name_ko}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        split.verdict === "high_split"
                          ? "bg-rose-100 text-rose-800"
                          : split.verdict === "moderate_split"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      {split.verdictLabel}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
                    {split.summaryText}
                  </h2>
                  <details className="text-xs leading-relaxed text-slate-600">
                    <summary className="cursor-pointer font-semibold text-indigo-700">상위 {split.rows.length}개 브랜드 기준 · 지수 계산 방법</summary>
                    <p className="mt-2">최근 4주 모델별 언급률을 그룹별로 단순 평균합니다. 공동 1위는 표에서 먼저 나온 브랜드를 대표로 표시합니다.</p>
                    <p>상위 5개 평균 절대 격차(%p) × 2 + 그룹 1위 차이(22점) + 모델별 1위 다양성(최대 20점) + 최대 모델 간 차이(%p) × 0.25를 반올림해 100점으로 제한합니다. 추천 차이를 설명하는 자체 지표입니다.</p>
                  </details>
                </div>
              </div>

              {/* Global vs Domestic Head-to-Head */}
              <div className="grid shrink-0 grid-cols-2 gap-3 sm:min-w-[320px]">
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-indigo-700">
                    <Globe className="h-3.5 w-3.5" />
                    글로벌 AI 1위
                  </div>
                  {split.globalLeader ? (
                    <><button
                      type="button"
                      onClick={() => onInspectBrand(split.globalLeader!.id || split.globalLeader!.slug)}
                      className="mt-1.5 block text-left"
                    >
                      <div className="text-base font-bold text-slate-900 hover:underline">
                        {split.globalLeader.name}
                      </div>
                      <div className="text-xs font-semibold text-indigo-700 tabular-nums">
                        평균 언급률 {Math.round(split.globalLeader.rate * 100)}%
                      </div>
                    </button> <a className="ref" href={source("e",split.globalLeader.slug)} target="_blank" rel="noopener noreferrer">브랜드 원문 ↗</a></>
                  ) : (
                    <div className="mt-1.5 text-xs text-slate-400">데이터 없음</div>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <Compass className="h-3.5 w-3.5" />
                    국내 포털 AI 1위
                  </div>
                  {split.domesticLeader ? (
                    <><button
                      type="button"
                      onClick={() => onInspectBrand(split.domesticLeader!.id || split.domesticLeader!.slug)}
                      className="mt-1.5 block text-left"
                    >
                      <div className="text-base font-bold text-slate-900 hover:underline">
                        {split.domesticLeader.name}
                      </div>
                      <div className="text-xs font-semibold text-emerald-700 tabular-nums">
                        평균 언급률 {Math.round(split.domesticLeader.rate * 100)}%
                      </div>
                    </button> <a className="ref" href={source("e",split.domesticLeader.slug)} target="_blank" rel="noopener noreferrer">브랜드 원문 ↗</a></>
                  ) : (
                    <div className="mt-1.5 text-xs text-slate-400">데이터 없음</div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 6 AI Model Leaders Strip */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {split.modelLeaders.map((m) => (
              <div key={m.model_id}><button

                type="button"
                onClick={() => onInspectBrand(m.brandId || m.brandSlug)}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-slate-300 hover:shadow"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-bold text-slate-700">{m.name}</span>
                  {groupBadge(m.group)}
                </div>
                <div className="mt-3">
                  <div className="text-[10px] font-medium text-slate-400">최근 4주 1위</div>
                  <div className="truncate text-sm font-bold text-slate-900">{m.brandName}</div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                    {Math.round(m.rate * 100)}% ({m.mentions}/{m.trials})
                  </div>
                </div>
              </button> <a className="ref" href={source("e",m.brandSlug)} target="_blank" rel="noopener noreferrer">브랜드 원문 ↗</a></div>
            ))}
          </section>

          {/* Heatmap Matrix */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  AI 모델별 브랜드 언급률 히트맵
                </h3>
                <p className="text-xs text-slate-500">
                  브랜드명을 클릭하면 <strong>브랜드 X-Ray</strong>에서 질문별 성적·인용 출처를 해부합니다.
                  {bundle.matrix ? (
                    <span className="ml-1 tabular-nums">
                      ({bundle.matrix.window.from_week} ~ {bundle.matrix.window.to_week})
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setSortBy("rank")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    sortBy === "rank" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  GenRank 공식 순위순
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("gap")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    sortBy === "gap" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  글로벌·국내 격차 큰 순
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-separate border-spacing-1 text-sm">
                <thead>
                  <tr>
                    <th className="w-16 px-2 py-2 text-left text-xs font-semibold text-slate-500">순위</th>
                    <th className="min-w-[160px] px-2 py-2 text-left text-xs font-semibold text-slate-500">
                      브랜드
                    </th>
                    {split.surfaces.map((s) => (
                      <th key={s.model_id} className="px-2 py-2 text-center text-xs font-semibold text-slate-700">
                        <div className="flex flex-col items-center gap-1">
                          <span className="leading-tight">{s.name}</span>
                          {groupBadge(s.group)}
                        </div>
                      </th>
                    ))}
                    <th className="w-28 px-2 py-2 text-center text-xs font-semibold text-slate-500">
                      글로벌-국내 격차
                      <div className="text-[10px] font-normal text-slate-400">(파생 %p)</div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRows.map((row) => {
                    const rankDelta =
                      row.previousRank !== null && row.rank !== null
                        ? row.previousRank - row.rank
                        : 0;
                    const gapAbs = Math.abs(row.gapPctPoints);
                    return (
                      <tr key={row.id}>
                        <td className="rounded-lg bg-slate-50 px-2 py-2.5 text-center tabular-nums">
                          <div className="font-bold text-slate-900">
                            {row.rank ?? "-"}
                          </div>
                          {row.previousRank !== null && row.rank !== null && (
                            <div
                              className={`inline-flex items-center text-[10px] font-semibold ${
                                rankDelta > 0
                                  ? "text-emerald-600"
                                  : rankDelta < 0
                                  ? "text-rose-600"
                                  : "text-slate-400"
                              }`}
                            >
                              {rankDelta > 0 ? (
                                <>
                                  <ArrowUpRight className="h-2.5 w-2.5" />
                                  {rankDelta}
                                </>
                              ) : rankDelta < 0 ? (
                                <>
                                  <ArrowDownRight className="h-2.5 w-2.5" />
                                  {Math.abs(rankDelta)}
                                </>
                              ) : (
                                <Minus className="h-2.5 w-2.5" />
                              )}
                            </div>
                          )}
                        </td>
                        <td className="rounded-lg bg-slate-50 px-3 py-2.5">
                          <a href={route("brand",row.id || row.slug)}
                            className="text-left font-bold text-slate-900 hover:text-indigo-700 hover:underline"
                          >
                            {row.name}
                          </a>{" "}
                          <a className="ref" href={source("e",row.slug)} target="_blank" rel="noopener noreferrer">원문 ↗</a>
                          {row.score !== null && (
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              공식 점수 {row.score.toFixed(1)}
                            </div>
                          )}
                        </td>
                        {row.cells.map((c) => {
                          if (!c.trials) return <td key={c.model_id} className="text-center text-slate-400" title="측정 없음">—</td>;
                          const pct = Math.round(c.rate * 100);
                          return (
                            <td
                              key={c.model_id}
                              className={`rounded-lg px-2 py-2 text-center tabular-nums ${heatCellClass(c.rate)}`}
                              title={`${row.name} · ${c.name}: ${c.mentions}/${c.trials} (${pct}%)`}
                            >
                              <div className="text-sm font-bold">{pct}%</div>
                              <div className="text-[10px] opacity-80">
                                {c.mentions}/{c.trials}
                              </div>
                            </td>
                          );
                        })}
                        <td className="rounded-lg bg-slate-50 px-2 py-2 text-center tabular-nums">
                          {row.globalAvgRate === null || row.domesticAvgRate === null ? "—" : <>
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${
                              gapAbs < 8
                                ? "bg-slate-200 text-slate-700"
                                : row.gapPctPoints > 0
                                ? "bg-indigo-100 text-indigo-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {row.gapPctPoints > 0 ? "+" : ""}
                            {row.gapPctPoints.toFixed(1)}%p
                          </span>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            {gapAbs < 8
                              ? "비슷함"
                              : row.gapPctPoints > 0
                              ? "글로벌 우세"
                              : "국내 우세"}
                          </div></>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
              <span>
                출처: GenRank.com · 측정 주간: {bundle.rankings?.week_start ?? bundle.matrix?.window.to_week ?? "-"} · 방법론:{" "}
                {bundle.rankings?.methodology_version ?? bundle.matrix?.meta.methodology_version ?? "-"}
              </span>
              <span>원시 데이터: GenRank API v2 (`/rankings`, `/matrix`)</span>
            </div>
          </section>

          {/* Weekly History Chart */}
          {bundle.history && (
            <HistoryChart history={bundle.history} onSelectBrand={onInspectBrand} />
          )}
        </>
      )}
    </div>
  );
}
