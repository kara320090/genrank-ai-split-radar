"use client";
import {source} from "@/lib/mix";

import { useState } from "react";
import type { CategoryHistoryResponse } from "@/types/genrank";

const LINE_COLORS = ["#0F172A", "#2563EB", "#10B981", "#F59E0B", "#EC4899"];

interface HistoryChartProps {
  history: CategoryHistoryResponse;
  onSelectBrand?: (slugOrId: string) => void;
}

export function HistoryChart({ history, onSelectBrand }: HistoryChartProps) {
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null);

  const weeks = history.weeks.map((w) => w.week_start);
  const entities = history.entities.slice(0, 5);

  if (weeks.length < 2 || entities.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
        주간 순위 추이를 표시하기 위한 시계열 데이터가 아직 충분하지 않습니다.
      </div>
    );
  }

  const allRanks = history.points
    .map((p) => p.rank)
    .filter((r): r is number => r !== null && r > 0);
  const maxRank = Math.max(5, ...allRanks);

  const width = 760;
  const height = 250;
  const padL = 44;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xFor = (idx: number) =>
    weeks.length === 1 ? padL + plotW / 2 : padL + (idx / (weeks.length - 1)) * plotW;
  const yFor = (rank: number) =>
    padT + ((rank - 1) / Math.max(1, maxRank - 1)) * plotH;

  const yTicks: number[] = [];
  const step = maxRank <= 6 ? 1 : Math.ceil(maxRank / 5);
  for (let r = 1; r <= maxRank; r += step) {
    yTicks.push(r);
  }
  if (!yTicks.includes(maxRank)) yTicks.push(maxRank);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            상위 브랜드 주간 순위 추이
          </h3>
          <p className="text-xs text-slate-500">
            최근 {weeks.length}주 · 위로 갈수록 높은 순위 (1위가 최상단)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {entities.map((ent, idx) => {
            const color = LINE_COLORS[idx % LINE_COLORS.length];
            const active = hoveredEntityId === null || hoveredEntityId === ent.id;
            return (
              <span key={ent.id} className="flex gap-1 items-center"><button
                type="button"
                onMouseEnter={() => setHoveredEntityId(ent.id)}
                onMouseLeave={() => setHoveredEntityId(null)}
                onClick={() => onSelectBrand?.(ent.id || ent.slug)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border-slate-200 bg-slate-50 text-slate-800"
                    : "border-slate-100 bg-white text-slate-400"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
                {ent.name}
                {ent.current_rank ? (
                  <span className="text-[10px] text-slate-500 tabular-nums">#{ent.current_rank}</span>
                ) : null}
              </button><a className="ref" href={source("e",ent.slug)} target="_blank" rel="noopener noreferrer">원문 ↗</a></span>
            );
          })}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[560px]"
          role="img"
          aria-label="상위 브랜드 주간 순위 추이 그래프"
        >
          {yTicks.map((rank) => {
            const y = yFor(rank);
            return (
              <g key={rank}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 4"
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[11px] tabular-nums"
                >
                  {rank}위
                </text>
              </g>
            );
          })}

          {weeks.map((w, idx) => {
            const show =
              weeks.length <= 8 || idx === 0 || idx === weeks.length - 1 || idx % 2 === 0;
            if (!show) return null;
            return (
              <text
                key={w}
                x={xFor(idx)}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 text-[11px] tabular-nums"
              >
                {w.slice(5)}
              </text>
            );
          })}

          {entities.map((ent, idx) => {
            const color = LINE_COLORS[idx % LINE_COLORS.length];
            const pts = weeks
              .map((w, wIdx) => {
                const match = history.points.find(
                  (p) => p.entity_id === ent.id && p.week_start === w && p.rank !== null
                );
                if (!match || match.rank === null) return null;
                return { x: xFor(wIdx), y: yFor(match.rank), rank: match.rank, week: w };
              })
              .filter((p): p is { x: number; y: number; rank: number; week: string } => p !== null);

            if (pts.length === 0) return null;
            const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
            const dimmed = hoveredEntityId !== null && hoveredEntityId !== ent.id;

            return (
              <g
                key={ent.id}
                opacity={dimmed ? 0.2 : 1}
                className="transition-opacity duration-200"
              >
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={hoveredEntityId === ent.id ? 3.2 : 2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {pts.map((p) => (
                  <circle key={p.week} cx={p.x} cy={p.y} r={3.5} fill="#fff" stroke={color} strokeWidth={2}>
                    <title>{`${ent.name} (${p.week}): ${p.rank}위`}</title>
                  </circle>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
