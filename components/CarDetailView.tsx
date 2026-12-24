"use client";

import { useMemo, useState } from "react";
import { PalletDiagram } from "./PalletDiagram";
import {
  AXIS_META,
  DEFAULT_PRESET_ID,
  TOWER_PRESETS,
  VEHICLE_CATEGORIES,
  buildInquiryMessage,
  evaluateParking,
  formatFailureBadge,
  getPreset,
  summarizeCategoryTower,
  type AxisKey,
  type TowerPresetId,
  type TowerVehicleEntry,
  type VehicleCategoryKey,
} from "@/lib/tower";
import { meeting } from "@/lib/meeting";
import { route, source } from "@/lib/mix";
import type { EntityOverviewResponse } from "@/types/genrank";

type Props = {
  cat: VehicleCategoryKey;
  label: string;
  period: string;
  entry: TowerVehicleEntry;
  allEntries: TowerVehicleEntry[];
  overview: EntityOverviewResponse | null;
};

export function CarDetailView({ cat, label, period, entry, allEntries, overview }: Props) {
  const [presetId, setPresetId] = useState<TowerPresetId>(DEFAULT_PRESET_ID);
  const [roofRack, setRoofRack] = useState(false);
  const [mirrorUnfolded, setMirrorUnfolded] = useState(false);
  const [useAltTrim, setUseAltTrim] = useState(false);
  const [toast, setToast] = useState("");

  const opts = useMemo(
    () => ({ roofRack, mirrorUnfolded, useAltTrim }),
    [roofRack, mirrorUnfolded, useAltTrim],
  );

  const activePreset = getPreset(presetId);
  const evaluation = useMemo(
    () => (entry.spec ? evaluateParking(entry.spec, activePreset, opts) : null),
    [entry.spec, activePreset, opts],
  );

  const presetMatrix = useMemo(
    () =>
      TOWER_PRESETS.map((p) => ({
        preset: p,
        ev: entry.spec ? evaluateParking(entry.spec, p, opts) : null,
      })),
    [entry.spec, opts],
  );

  const alternatives = useMemo(() => {
    const s = summarizeCategoryTower(allEntries, activePreset, opts);
    return s.passed.filter((e) => e.row.id !== entry.row.id).slice(0, 4);
  }, [allEntries, activePreset, opts, entry.row.id]);

  const questions = (overview?.questions ?? []).filter((q) => q?.slug && q?.text).slice(0, 12);

  async function copyMsg() {
    if (!evaluation) return;
    const text = buildInquiryMessage(entry.row.name, evaluation, activePreset.label, activePreset);
    try {
      await navigator.clipboard.writeText(text);
      setToast("관리실·딜러 확인 문자를 복사했습니다.");
    } catch {
      setToast(text);
    }
  }

  function downloadIcs() {
    if (!evaluation) return;
    const url = location.href;
    const text = buildInquiryMessage(entry.row.name, evaluation, activePreset.label, activePreset);
    const blob = new Blob([meeting(`타워 주차 확인 · ${entry.row.name}`, text, url)], {
      type: "text/calendar;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tower-check-${entry.row.slug}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setToast("시승·주차 확인 일정(.ics)을 저장했습니다.");
  }

  return (
    <main className="tower-app">
      <div className="tower-hazard-strip" aria-hidden="true" />
      <div className="tower-shell">
        <header className="tower-mast">
          <div className="tower-brand">
            <span className="tower-badge">VEHICLE REPORT</span>
            <a href="/" style={{ textDecoration: "none", color: "inherit" }}>
              <strong>타워 못 들어가요</strong>
            </a>
          </div>
          <nav className="tower-nav" aria-label="차종 분야">
            {(Object.entries(VEHICLE_CATEGORIES) as Array<[VehicleCategoryKey, string]>).map(
              ([key, title]) => (
                <a
                  key={key}
                  href={key === "products-vehicles-ev" ? "/" : `/tower/${key}`}
                  aria-current={key === cat ? "page" : undefined}
                >
                  {title}
                </a>
              ),
            )}
          </nav>
        </header>

        <section className="tower-hero">
          <div className="tower-eyebrow">
            {label} · GenRank AI 언급률 {(entry.row.overallRate * 100).toFixed(1)}% · {period}
          </div>
          <h1>{entry.row.name}</h1>
          <p className="tower-stat-line">
            {entry.spec
              ? `${entry.spec.trim} · ${entry.spec.source}`
              : "국내 공식 제원표 확인이 필요한 차종입니다."}
          </p>
          <div className="tower-meta-links" style={{ marginTop: 12 }}>
            <a href={source("e", entry.row.slug)} target="_blank" rel="noreferrer">
              GenRank 브랜드 원문 ↗
            </a>
            <a href={route("brand", entry.row.id)}>AI별 상세 기록 →</a>
            <a href={cat === "products-vehicles-ev" ? "/" : `/tower/${cat}`}>
              ← {label} 전체 목록
            </a>
          </div>
        </section>

        {/* 4 Legal Tower Matrix */}
        {entry.spec && (
          <section className="tower-controls">
            <h2 className="sub-h2">법정 기계식 주차장 4종 진입 판정</h2>
            <div className="tower-preset-row">
              {presetMatrix.map(({ preset, ev }) => (
                <button
                  key={preset.id}
                  type="button"
                  className={presetId === preset.id ? "tower-preset active" : "tower-preset"}
                  onClick={() => setPresetId(preset.id)}
                >
                  <strong>{preset.label}</strong>
                  <span className={ev?.pass ? "pill-inline ok" : "pill-inline bad"}>
                    {ev ? formatFailureBadge(ev) : "미정"}
                  </span>
                  <small>
                    {preset.length.toLocaleString()}×{preset.width.toLocaleString()}×
                    {preset.height.toLocaleString()}mm · {preset.weight.toLocaleString()}kg
                  </small>
                </button>
              ))}
            </div>
            <div className="tower-toggles" style={{ marginTop: 12 }}>
              <label>
                <input type="checkbox" checked={roofRack} onChange={(e) => setRoofRack(e.target.checked)} />
                루프랙 (+80mm)
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={mirrorUnfolded}
                  onChange={(e) => setMirrorUnfolded(e.target.checked)}
                />
                미러 펼침 (+220mm)
              </label>
              {entry.spec.altTrim && (
                <label>
                  <input
                    type="checkbox"
                    checked={useAltTrim}
                    onChange={(e) => setUseAltTrim(e.target.checked)}
                  />
                  {entry.spec.altTrim.label}
                </label>
              )}
            </div>
          </section>
        )}

        {entry.spec && evaluation && (
          <section className="tower-stage">
            <div className="tower-stage-head">
              <div>
                <div className="tower-stage-eyebrow">{activePreset.legal}</div>
                <h2>{activePreset.label} 단면도</h2>
              </div>
              <div className={evaluation.pass ? "verdict-stamp ok" : "verdict-stamp bad"}>
                {formatFailureBadge(evaluation)}
              </div>
            </div>

            <PalletDiagram carName={entry.row.name} limit={activePreset} evaluation={evaluation} />

            <div className="tower-axis-grid">
              {(["length", "width", "height", "weight"] as AxisKey[]).map((axis) => {
                const meta = AXIS_META[axis];
                const actual = evaluation.effective[axis];
                const lim = activePreset[axis];
                const diff = evaluation.margins[axis];
                const bad = diff < 0;
                return (
                  <div key={axis} className={bad ? "axis-card bad" : "axis-card ok"}>
                    <span>{meta.label}</span>
                    <strong>
                      {actual.toLocaleString()} {meta.unit}
                    </strong>
                    <small>
                      한계 {lim.toLocaleString()} {meta.unit} ·{" "}
                      <b>{bad ? `+${Math.abs(diff)} 초과` : `여유 ${diff}`}</b>
                    </small>
                  </div>
                );
              })}
            </div>

            <div className="tower-actions">
              <button type="button" className="btn-primary" onClick={copyMsg}>
                관리실·딜러 확인 문자 복사
              </button>
              <a
                className="btn-outline"
                href={`/sheets/tower/${cat}/${presetId}/${encodeURIComponent(entry.row.slug)}`}
                target="_blank"
                rel="noreferrer"
              >
                제원 확인 카드 PDF ↗
              </a>
              <button type="button" className="btn-outline" onClick={downloadIcs}>
                시승·주차 확인 일정(.ics)
              </button>
            </div>
            {toast && (
              <p className="tower-toast" role="status">
                {toast}
              </p>
            )}
          </section>
        )}

        {/* Passing alternatives */}
        {alternatives.length > 0 && (
          <section className="tower-ledger">
            <h2 className="sub-h2">
              {activePreset.label}에 들어가는 같은 분야 AI 추천 대안
            </h2>
            <div className="alt-chips" style={{ marginTop: 12 }}>
              {alternatives.map((alt) => (
                <a
                  key={alt.row.id}
                  className="alt-link-chip"
                  href={`/car/${cat}/${encodeURIComponent(alt.row.slug)}`}
                >
                  <strong>{alt.row.name}</strong>
                  <span>
                    언급률 {(alt.row.overallRate * 100).toFixed(1)}% · 여유{" "}
                    {alt.evaluation!.minClearanceMm}mm
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Live 6-AI breakdown */}
        <section className="tower-ledger">
          <h2 className="sub-h2">AI 서비스별 언급 기록 ({period})</h2>
          <div className="tower-table-wrap">
            <table className="tower-table">
              <thead>
                <tr>
                  <th>AI 서비스</th>
                  <th>언급 수</th>
                  <th>시도 수</th>
                  <th>언급률</th>
                </tr>
              </thead>
              <tbody>
                {entry.row.cells.map((c) => (
                  <tr key={c.model_id}>
                    <th>{c.name}</th>
                    <td>{c.mentions}</td>
                    <td>{c.trials}</td>
                    <td>{c.trials ? `${((c.mentions / c.trials) * 100).toFixed(1)}%` : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live GenRank Questions */}
        {questions.length > 0 && (
          <section className="tower-ledger">
            <h2 className="sub-h2">이 차가 추천된 실제 AI 질문 ({questions.length}건)</h2>
            <div className="q-list">
              {questions.map((q) => (
                <div className="q-item" key={q.slug}>
                  <div>
                    <a href={source("q", q.slug)} target="_blank" rel="noreferrer">
                      {q.text} ↗
                    </a>
                    <small>
                      {q.from_week} ~ {q.to_week} · 포함률 {((q.inclusion_rate_4w ?? 0) * 100).toFixed(1)}%
                    </small>
                  </div>
                  <a href={route("question", entry.row.id, q.slug)}>AI별 상세 →</a>
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="tower-footer">
          <p>
            <strong>출처: GenRank.com</strong> · 측정 주 {period} ·{" "}
            <a href={source("e", entry.row.slug)} target="_blank" rel="noreferrer">
              {entry.row.name} 원문 ↗
            </a>
          </p>
          <p>국토교통부 주차장법 시행규칙 제16조의2 및 제조사 국내 공식 제원표 기준</p>
        </footer>
      </div>
    </main>
  );
}
