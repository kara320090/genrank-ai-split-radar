"use client";

import { useState } from "react";
import { ExternalLink, ChevronDown, ChevronUp, BookOpen } from "lucide-react";
import type { CategoryBundle, CategorySummary } from "@/types/genrank";
import { CITATION_TYPE_COLORS, CITATION_TYPE_LABELS } from "@/lib/analytics";

interface CitationsTabProps {
  categories: CategorySummary[];
  selectedKey: string;
  onSelectCategory: (key: string) => void;
  bundle: CategoryBundle | null;
  loading: boolean;
}

export function CitationsTab({
  categories,
  selectedKey,
  onSelectCategory,
  bundle,
  loading,
}: CitationsTabProps) {
  const [expandedDomain, setExpandedDomain] = useState<string | null>(null);

  const profile = bundle?.citationProfile ?? null;

  return (
    <div className="space-y-6">
      {/* Category Quick Switcher */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">AI 출처 해부기</h2>
            <p className="text-xs text-slate-500">
              AI 모델들이 추천할 때 포털·커뮤니티·뉴스·백과·쇼핑 중 어느 출처에 의존하는지 비교합니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.slice(0, 6).map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => onSelectCategory(c.key)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  c.key === selectedKey
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {c.name_ko}
              </button>
            ))}
          </div>
        </div>
      </section>

      {loading && (
        <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
      )}

      {!loading && (!bundle || !profile) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          이 카테고리의 인용 출처 데이터가 아직 집계되지 않았습니다.
        </div>
      )}

      {!loading && bundle && profile && (
        <>
          {/* Stacked Horizontal Bar Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-slate-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {bundle.category.name_ko} · 모델별 인용 출처 유형 비중
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(CITATION_TYPE_LABELS).map(([type, label]) => (
                  <span key={type} className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{
                        backgroundColor:
                          CITATION_TYPE_COLORS[type as keyof typeof CITATION_TYPE_COLORS],
                      }}
                    />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {profile.models.map((m) => (
                <div key={m.model_id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">{m.model_name}</span>
                    <span className="text-slate-500 tabular-nums">
                      주력 출처: <strong className="text-slate-800">{m.dominantLabel}</strong> ({m.dominantSharePct}%)
                      · 총 {m.totalResponses.toLocaleString()}건
                    </span>
                  </div>
                  <div className="flex h-7 w-full overflow-hidden rounded-lg bg-slate-100">
                    {m.segments.map((seg) => (
                      <div
                        key={seg.type}
                        style={{
                          width: `${seg.sharePct}%`,
                          backgroundColor: CITATION_TYPE_COLORS[seg.type] ?? "#94A3B8",
                        }}
                        title={`${m.model_name} · ${seg.label}: ${seg.sharePct}% (${seg.responses}건)`}
                        className="flex items-center justify-center overflow-hidden text-[10px] font-bold text-white transition-all"
                      >
                        {seg.sharePct >= 14 ? `${seg.label} ${Math.round(seg.sharePct)}%` : ""}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Top 15 Domains */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="mb-4 text-base font-bold text-slate-900">
              최다 인용 도메인 Top {profile.topDomains.length}
            </h3>

            <div className="grid gap-3 md:grid-cols-2">
              {profile.topDomains.map((d, idx) => {
                const isOpen = expandedDomain === d.domain;
                return (
                  <div
                    key={d.domain}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-slate-300"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-400 tabular-nums">
                            #{idx + 1}
                          </span>
                          <span
                            className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: CITATION_TYPE_COLORS[d.type] ?? "#64748B" }}
                          >
                            {CITATION_TYPE_LABELS[d.type] ?? d.type}
                          </span>
                          <span className="truncate text-sm font-bold text-slate-900">
                            {d.domain}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500 tabular-nums">
                          응답 인용 {d.responses}건 · 질문 {d.questions}개 · AI 모델 {d.models}개
                        </div>
                      </div>

                      {d.urls.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedDomain(isOpen ? null : d.domain)}
                          className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          URL {d.urls.length}
                          {isOpen ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                      )}
                    </div>

                    {isOpen && d.urls.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-2.5">
                        {d.urls.map((u) => (
                          <a
                            key={u.url}
                            href={u.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs text-indigo-700 hover:bg-indigo-50"
                          >
                            <span className="truncate">{u.title || u.url}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
              출처: GenRank.com · 측정 주간: {bundle.citations?.week_start ?? "-"} · 원시 데이터: GenRank API v2 (`/categories/{"{key}"}/citations`)
            </div>
          </section>
        </>
      )}
    </div>
  );
}
