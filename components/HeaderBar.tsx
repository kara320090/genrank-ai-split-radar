"use client";

import { ExternalLink, Radio, AlertTriangle, Database } from "lucide-react";
import type { QuotaInfo } from "@/types/genrank";

interface HeaderBarProps {
  mode: "live" | "demo";
  weekStart: string | null;
  stale: boolean;
  quota?: QuotaInfo;
}

export function HeaderBar({ mode, weekStart, stale, quota }: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F172A] text-white shadow-sm">
            <Radio className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              AI 편향 레이더
              <span className="ml-2 text-xs font-medium text-slate-400">AI Split Radar</span>
            </h1>
            <p className="text-xs text-slate-500">
              글로벌 AI vs 국내 포털 AI의 브랜드 추천 격차·출처 해부기
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "live" ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
              title={
                quota?.dayRemaining !== undefined
                  ? `일일 남은 할당량: ${quota.dayRemaining}${quota.dayLimit ? `/${quota.dayLimit}` : ""}`
                  : "실시간 GenRank API v2 연동 중"
              }
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              실시간 GenRank API v2
              {weekStart ? <span className="font-normal text-emerald-700">· {weekStart} 주차</span> : null}
              {stale ? <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">캐시</span> : null}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
              <Database className="h-3.5 w-3.5 text-amber-600" />
              로컬 데모 모드
              {weekStart ? <span className="font-normal text-amber-700">· 샘플 {weekStart}</span> : null}
            </span>
          )}

          {mode === "live" && quota?.dayRemaining !== undefined && (
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 tabular-nums sm:inline-flex">
              오늘 잔여 {quota.dayRemaining.toLocaleString()}
              {quota.dayLimit ? `/${quota.dayLimit.toLocaleString()}` : ""}건
            </span>
          )}

          <a
            href="https://www.genrank.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            출처: GenRank.com
            <ExternalLink className="h-3 w-3 text-slate-400" />
          </a>
        </div>
      </div>

      {mode === "demo" && (
        <div className="border-t border-amber-200 bg-amber-50/90">
          <div className="mx-auto flex max-w-7xl items-start gap-2 px-4 py-2 text-xs text-amber-900 sm:items-center sm:px-6">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0" />
            <p>
              <strong>로컬 미리보기 샘플 데이터</strong>로 표시 중입니다 (실제 GenRank.com 측정 결과가 아닙니다).
              서버 환경변수(<code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">GENRANK_API_KEY</code>)를 설정하면 즉시 100% 실시간 GenRank API v2 데이터로 자동 전환됩니다.
            </p>
          </div>
        </div>
      )}
    </header>
  );
}
