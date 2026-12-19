"use client";

import { requestData } from "@/lib/request";
import { useEffect, useState } from "react";
import { Search, ExternalLink, Layers, Users, Link2, TrendingUp } from "lucide-react";
import type {
  ApiEnvelope,
  EntityOverviewResponse,
  EntitySearchItem,
  EntitySearchResponse,
  ModelInfo,
} from "@/types/genrank";
import { CITATION_TYPE_COLORS, CITATION_TYPE_LABELS } from "@/lib/analytics";

interface BrandXrayTabProps {
  activeBrandId: string | null;
  onSelectBrand: (idOrSlug: string) => void;
  quickBrands: { id: string; slug: string; name: string }[];
  models: ModelInfo[];
}

export function BrandXrayTab({
  activeBrandId,
  onSelectBrand,
  quickBrands,
  models,
}: BrandXrayTabProps) {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<EntitySearchItem[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [searching, setSearching] = useState(false);
  const [overview, setOverview] = useState<ApiEnvelope<EntityOverviewResponse> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const modelNameMap: Record<string, string> = {};
  for (const m of models) {
    modelNameMap[m.model_id] = m.name;
  }

  useEffect(() => {
    const trimmed = query.trim();
    setSearchResults([]);
    setSearching(false);
    setSearchMessage("");
    if (trimmed.length < 2) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch("/api/genrank/entities/search?q=" + encodeURIComponent(trimmed), {signal});
        if (!res.ok) throw new Error("검색 실패");
        const json = (await res.json()) as ApiEnvelope<EntitySearchResponse>;
        if (signal.aborted) return;
        setSearchResults(json.data.entities ?? []);
        if (!json.data.entities?.length) setSearchMessage("검색 결과가 없습니다. 다른 이름으로 검색해 보세요.");
      } catch {
        if (!signal.aborted) setSearchMessage("검색에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      } finally {
        if (!signal.aborted) setSearching(false);
      }
    }, 550);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  useEffect(() => {
    const target = activeBrandId ?? quickBrands[0]?.id ?? quickBrands[0]?.slug ?? null;
    setOverview(null);
    if (!target) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    requestData(`/api/genrank/entities/${encodeURIComponent(target)}`, controller.signal, setError)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error ?? "브랜드 상세 정보를 불러오지 못했습니다.");
        }
        return (await res.json()) as ApiEnvelope<EntityOverviewResponse>;
      })
      .then((json) => {
        if (!cancelled) setOverview(json);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "오류가 발생했습니다.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeBrandId, quickBrands]);

  const data = overview?.data ?? null;
  const maxCoMention = Math.max(1, ...(data?.co_mentions.map((c) => c.answers) ?? [1]));

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="브랜드 검색 (예: 맘스터치, 버거킹, 넷플릭스)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400 focus:bg-white"
            />
            {searching && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                검색 중...
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-slate-400">추천 브랜드:</span>
            {quickBrands.slice(0, 6).map((b) => {
              const active = data?.entity.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBrand(b.id || b.slug)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {b.name}
                </button>
              );
            })}
          </div>
        </div>

        {searchMessage && <p role="status" className="mt-3 text-sm text-slate-600">{searchMessage}</p>}
        {query.trim().length >= 2 && searchResults.length > 0 && (
          <div className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-3">
            {searchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectBrand(item.id || item.slug);
                  setQuery("");
                  setSearchResults([]);
                }}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">{item.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {item.categories.map((c) => c.name_ko).join(", ") || "브랜드"}
                  </div>
                </div>
                <span className="text-xs font-semibold text-indigo-700 tabular-nums">
                  {Math.round(item.score_summary.inclusion_rate_4w * 100)}%
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading && (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
      )}

      {!loading && data && (
        <>
          {/* Entity Header */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    브랜드 X-Ray
                  </span>
                  {data.meta.week_start && <span className="text-xs text-slate-500">측정 주 {data.meta.week_start} {overview?.stale ? "· 이전 데이터" : ""}</span>}
                  {data.categories.map((cat) => (
                    <span
                      key={cat.key}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums"
                    >
                      {cat.name_ko} {cat.rank ? `· #${cat.rank}/${cat.total}` : ""}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {data.entity.name}
                  </h2>
                  {data.entity.website && /^https?:\/\//i.test(data.entity.website) && (
                    <a
                      href={data.entity.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                    >
                      공식 사이트
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {data.entity.aliases.length > 0 && (
                  <p className="text-xs text-slate-500">
                    별칭: {data.entity.aliases.join(", ")}
                  </p>
                )}
                {data.entity.description && (
                  <p className="max-w-2xl text-sm text-slate-600">{data.entity.description}</p>
                )}
              </div>

              <div className="grid shrink-0 grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                  <div className="text-[11px] font-medium text-slate-500">4주 평균 포함률</div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {Math.round(data.entity.score_summary.inclusion_rate_4w * 100)}%
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                  <div className="text-[11px] font-medium text-slate-500">언급 / 시도</div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {data.entity.score_summary.mentions_4w}
                    <span className="text-sm font-medium text-slate-400">
                      /{data.entity.score_summary.trials_4w}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                  <div className="text-[11px] font-medium text-slate-500">측정 질문 수</div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {data.entity.score_summary.questions}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Question Scorecard */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Layers className="h-4 w-4 text-slate-600" />
              <h3 className="text-base font-bold text-slate-900">질문별 AI 모델 성적표</h3>
            </div>

            {data.questions.length === 0 ? (
              <p className="text-sm text-slate-500">표시할 질문별 측정 결과가 없습니다.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-separate border-spacing-y-2 text-sm">
                  <thead>
                    <tr className="text-xs font-semibold text-slate-500">
                      <th className="px-3 py-1 text-left">측정 질문</th>
                      <th className="w-28 px-2 py-1 text-center">4주 포함률</th>
                      <th className="px-2 py-1 text-left">모델별 언급 (언급/시도)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.questions.slice(0, 10).map((q) => (
                      <tr key={q.slug} className="bg-slate-50">
                        <td className="rounded-l-xl px-3 py-3 font-medium text-slate-900">
                          {q.text}
                          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                            {q.from_week} ~ {q.to_week}
                            {q.mean_rank !== null ? ` · 평균 ${q.mean_rank.toFixed(1)}위` : ""}
                          </div>
                        </td>
                        <td className="px-2 py-3 text-center tabular-nums">
                          <div className="font-bold text-slate-900">
                            {Math.round(q.inclusion_rate_4w * 100)}%
                          </div>
                          <div className="mx-auto mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${Math.min(100, Math.round(q.inclusion_rate_4w * 100))}%` }}
                            />
                          </div>
                        </td>
                        <td className="rounded-r-xl px-2 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {q.models.map((m) => {
                              const hit = m.mentions > 0;
                              return (
                                <span
                                  key={m.model_id}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium tabular-nums ${
                                    hit
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                      : "border-slate-200 bg-white text-slate-400"
                                  }`}
                                >
                                  <span className="font-semibold">
                                    {modelNameMap[m.model_id] ?? m.model_id}
                                  </span>
                                  <span>
                                    {m.mentions}/{m.trials}
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Co-mentions & Citation Sources */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    함께 언급되는 경쟁 브랜드
                  </h3>
                  <p className="text-xs text-slate-500">클릭하면 해당 브랜드로 바로 이동합니다.</p>
                </div>
              </div>

              {data.co_mentions.length === 0 ? (
                <p className="text-sm text-slate-500">함께 언급된 브랜드 데이터가 없습니다.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.co_mentions.slice(0, 8).map((c) => {
                    const pct = Math.round((c.answers / maxCoMention) * 100);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectBrand(c.id || c.slug)}
                        className="group block w-full text-left"
                      >
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800 group-hover:text-indigo-700 group-hover:underline">
                            {c.name}
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            {c.answers}회 · {c.surfaces}개 모델
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0F172A] transition group-hover:bg-indigo-600"
                            style={{ width: `${Math.max(6, pct)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Link2 className="h-4 w-4 text-slate-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    AI가 이 브랜드를 언급할 때 인용한 출처
                  </h3>
                  <p className="text-xs text-slate-500">상위 도메인 및 유형 분류</p>
                </div>
              </div>

              {data.sources.length === 0 ? (
                <p className="text-sm text-slate-500">인용 출처 데이터가 없습니다.</p>
              ) : (
                <div className="space-y-2">
                  {data.sources.slice(0, 8).map((s) => (
                    <div
                      key={s.domain}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: CITATION_TYPE_COLORS[s.type] ?? "#64748B" }}
                        >
                          {CITATION_TYPE_LABELS[s.type] ?? s.type}
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-800">
                          {s.domain}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs font-medium text-slate-500 tabular-nums">
                        {s.answers}회 · {s.surfaces}개 모델
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Trend Mini Cards */}
          {data.trend.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-slate-600" />
                <h3 className="text-base font-bold text-slate-900">카테고리별 최근 순위 흐름</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.trend.slice(0, 6).map((t) => (
                  <div key={t.category.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs font-bold text-slate-800">{t.category.name_ko}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {t.points.slice(-6).map((p) => (
                        <div
                          key={p.week_start}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-center tabular-nums"
                        >
                          <div className="text-[9px] text-slate-400">{p.week_start.slice(5)}</div>
                          <div className="text-xs font-bold text-slate-900">
                            {p.rank ? `${p.rank}위` : "-"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                출처: GenRank.com · 원시 데이터: GenRank API v2 (`/entities/search`, `/entities/{"{id}"}/overview`)
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
