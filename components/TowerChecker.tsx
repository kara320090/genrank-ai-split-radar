"use client";

import { useEffect, useMemo, useState } from "react";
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
  type TowerLimit,
  type TowerPresetId,
  type TowerVehicleEntry,
  type VehicleCategoryKey,
  type VehicleSpec,
} from "@/lib/tower";
import { meeting } from "@/lib/meeting";
import { route, source } from "@/lib/mix";
import { periodLabel } from "@/lib/proof";

type Props = {
  cat: VehicleCategoryKey;
  label: string;
  period: string;
  week: string;
  stale: boolean;
  entries: TowerVehicleEntry[];
};

type SyncState = "idle" | "loading" | "slow" | "empty" | "error" | "ok";
type FilterMode = "all" | "fail" | "pass";

const STORAGE_KEY = "tower-limit-v1";

export function TowerChecker({ cat, label, period, week, stale, entries }: Props) {
  const [presetId, setPresetId] = useState<TowerPresetId | "custom">(DEFAULT_PRESET_ID);
  const [limit, setLimit] = useState<TowerLimit>(() => {
    const p = getPreset(DEFAULT_PRESET_ID);
    return { length: p.length, width: p.width, height: p.height, weight: p.weight };
  });
  const [roofRack, setRoofRack] = useState(false);
  const [mirrorUnfolded, setMirrorUnfolded] = useState(false);
  const [useAltTrim, setUseAltTrim] = useState(false);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [toast, setToast] = useState("");
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [syncMsg, setSyncMsg] = useState("");

  // Custom unlisted car calculator
  const [customName, setCustomName] = useState("");
  const [customSpec, setCustomSpec] = useState<VehicleSpec>({
    length: 4500,
    width: 1850,
    height: 1580,
    weight: 1820,
    trim: "직접 입력 제원",
    source: "사용자 직접 입력",
  });

  // Restore saved building parking sign from localStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (
        saved &&
        Number.isFinite(saved.length) &&
        Number.isFinite(saved.width) &&
        Number.isFinite(saved.height) &&
        Number.isFinite(saved.weight)
      ) {
        if (saved.presetId === "custom" || TOWER_PRESETS.some((p) => p.id === saved.presetId)) {
          setPresetId(saved.presetId);
          setLimit({
            length: Math.max(2500, Math.min(7000, Number(saved.length))),
            width: Math.max(1200, Math.min(3000, Number(saved.width))),
            height: Math.max(1100, Math.min(3000, Number(saved.height))),
            weight: Math.max(500, Math.min(5000, Number(saved.weight))),
          });
        }
      }
    } catch {}
  }, []);

  const opts = useMemo(
    () => ({ roofRack, mirrorUnfolded, useAltTrim }),
    [roofRack, mirrorUnfolded, useAltTrim],
  );

  const summary = useMemo(
    () => summarizeCategoryTower(entries, limit, opts),
    [entries, limit, opts],
  );

  const [selectedSlug, setSelectedSlug] = useState<string>(() => {
    const initial = summarizeCategoryTower(entries, getPreset(DEFAULT_PRESET_ID));
    return initial.topBlocked?.row.slug ?? initial.matched[0]?.row.slug ?? "";
  });

  const selected = useMemo(() => {
    return (
      summary.entries.find((e) => e.row.slug === selectedSlug && e.evaluation) ??
      summary.topBlocked ??
      summary.matched[0] ??
      null
    );
  }, [summary, selectedSlug]);

  const activePresetLabel =
    presetId === "custom" ? "우리 건물 직접 입력" : getPreset(presetId).label;
  const pdfPreset = presetId === "custom" ? "medium" : presetId;

  // Featured live GenRank question (prefer city/small EV question when present)
  const featuredQuestion = useMemo(() => {
    const allQs = entries.flatMap((e) =>
      e.topQuestions.map((q) => ({ ...q, carName: e.row.name })),
    );
    return (
      allQs.find((q) => q.text.includes("도심")) ??
      allQs.find((q) => q.text.includes("소형")) ??
      allQs[0] ??
      null
    );
  }, [entries]);

  const visibleEntries = useMemo(() => {
    if (filter === "fail") return summary.failed;
    if (filter === "pass") return summary.passed;
    return summary.entries;
  }, [summary, filter]);

  const customEval = useMemo(
    () => evaluateParking(customSpec, limit, { roofRack, mirrorUnfolded }),
    [customSpec, limit, roofRack, mirrorUnfolded],
  );

  function saveSetting(nextPreset: TowerPresetId | "custom", nextLimit: TowerLimit) {
    setPresetId(nextPreset);
    setLimit(nextLimit);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ presetId: nextPreset, ...nextLimit }));
    } catch {}
  }

  function applyPreset(id: TowerPresetId) {
    const p = getPreset(id);
    saveSetting(id, { length: p.length, width: p.width, height: p.height, weight: p.weight });
    setToast(`${p.label} 규격으로 다시 판정했습니다.`);
  }

  function updateCustomLimit(axis: AxisKey, raw: string) {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return;
    saveSetting("custom", { ...limit, [axis]: n });
  }

  async function copyInquiry() {
    if (!selected?.evaluation) return;
    const text = buildInquiryMessage(selected.row.name, selected.evaluation, activePresetLabel, limit);
    try {
      await navigator.clipboard.writeText(text);
      setToast("관리실·딜러 확인 문자를 복사했습니다.");
    } catch {
      setToast(text);
    }
  }

  function downloadIcs() {
    if (!selected?.evaluation) return;
    const url = location.origin + `/car/${cat}/${encodeURIComponent(selected.row.slug)}`;
    const body = buildInquiryMessage(selected.row.name, selected.evaluation, activePresetLabel, limit);
    const blob = new Blob(
      [meeting(`타워 주차 확인 · ${selected.row.name}`, body, url)],
      { type: "text/calendar;charset=utf-8" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tower-check-${selected.row.slug}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setToast("시승·주차 확인 일정(.ics)을 저장했습니다.");
  }

  async function syncLiveApi() {
    const ctrl = new AbortController();
    setSyncState("loading");
    setSyncMsg("GenRank.com API에서 최신 차량 추천 데이터를 확인하고 있습니다.");
    const slowTimer = setTimeout(() => {
      setSyncState("slow");
      setSyncMsg("3초가 지나 응답이 늦어지고 있습니다. 잠시 기다리거나 다시 시도하세요.");
    }, 3000);
    const abortTimer = setTimeout(() => ctrl.abort(), 14000);
    try {
      const res = await fetch(route("api", "genrank", "category", cat), {
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const env = await res.json();
      const rows = env?.data?.splitAnalysis?.rows;
      const win = env?.data?.matrix?.window;
      if (!Array.isArray(rows) || !rows.length || !win) {
        setSyncState("empty");
        setSyncMsg("현재 분야의 측정 결과가 비어 있습니다. GenRank.com 원문을 확인하거나 다시 조회하세요.");
        return;
      }
      setSyncState("ok");
      setSyncMsg(`최신 실측 자료(${periodLabel(win)} · ${rows.length}개 차종)를 확인했습니다.`);
    } catch {
      setSyncState("error");
      setSyncMsg("GenRank API 응답을 받지 못했습니다. 기존 판정을 유지하며 다시 시도할 수 있습니다.");
    } finally {
      clearTimeout(slowTimer);
      clearTimeout(abortTimer);
    }
  }

  return (
    <main className="tower-app">
      <div className="tower-hazard-strip" aria-hidden="true" />
      <div className="tower-shell">
        <header className="tower-mast">
          <div className="tower-brand">
            <span className="tower-badge">HEIGHT / WEIGHT CHECK</span>
            <strong>타워 못 들어가요</strong>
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

        {stale && (
          <p className="tower-alert" role="alert">
            응답이 지연되어 마지막 저장 자료를 표시합니다.{" "}
            <button type="button" onClick={() => location.reload()}>
              다시 조회
            </button>
          </p>
        )}

        {/* Hero Shock Finding (SSR) */}
        <section className="tower-hero" aria-label="이번 주 기계식 주차 진입 판정 요약">
          <div className="tower-eyebrow">
            {label} · {period || "측정 주 확인 중"} · 국토교통부 주차장법 시행규칙 제16조의2 대조
          </div>
          <h1>AI가 추천한 도심차, 우리 건물 기계식 주차장에 들어갈까?</h1>
          <p className="tower-stat-line">
            상위 <strong>{summary.matched.length}대</strong> 중{" "}
            <strong className="tower-stat-limit">{activePresetLabel}</strong>{" "}
            <span className="tower-stat-bad">진입 불가 {summary.failed.length}대</span> ·{" "}
            <span className="tower-stat-ok">
              통과 {summary.passed.length}대 ({summary.passRate}%)
            </span>
          </p>
          {featuredQuestion && (
            <div className="tower-q-banner">
              <span>실제 AI 질문</span>
              <a href={source("q", featuredQuestion.slug)} target="_blank" rel="noreferrer">
                “{featuredQuestion.text}” ↗
              </a>
              <small>출처: GenRank.com</small>
            </div>
          )}
        </section>

        {/* Parking Sign Controls */}
        <section className="tower-controls" aria-label="기계식 주차장 규격 설정">
          <div className="tower-preset-row">
            {TOWER_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={presetId === p.id ? "tower-preset active" : "tower-preset"}
                onClick={() => applyPreset(p.id)}
              >
                <strong>{p.label}</strong>
                <span>
                  {p.height.toLocaleString()}mm · {p.weight.toLocaleString()}kg
                </span>
                <small>{p.sub}</small>
              </button>
            ))}
          </div>

          <div className="tower-custom-bar">
            <div className="tower-inputs">
              {(["length", "width", "height", "weight"] as AxisKey[]).map((axis) => {
                const meta = AXIS_META[axis];
                return (
                  <label key={axis}>
                    <span>
                      {meta.label} ({meta.unit})
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={limit[axis]}
                      onChange={(e) => updateCustomLimit(axis, e.target.value)}
                      aria-label={`주차장 ${meta.label} 한계 (${meta.unit})`}
                    />
                  </label>
                );
              })}
            </div>
            <div className="tower-toggles">
              <label>
                <input
                  type="checkbox"
                  checked={roofRack}
                  onChange={(e) => setRoofRack(e.target.checked)}
                />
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
              <label>
                <input
                  type="checkbox"
                  checked={useAltTrim}
                  onChange={(e) => setUseAltTrim(e.target.checked)}
                />
                롱레인지·AWD 트림
              </label>
            </div>
          </div>
        </section>

        {/* Inspection Stage */}
        {selected && selected.spec && selected.evaluation && (
          <section className="tower-stage" aria-label={`${selected.row.name} 상세 판정`}>
            <div className="tower-stage-head">
              <div>
                <div className="tower-stage-eyebrow">
                  GenRank AI 언급률 {(selected.row.overallRate * 100).toFixed(1)}% ·{" "}
                  {selected.evaluation.trimLabel}
                </div>
                <h2>
                  <a href={`/car/${cat}/${encodeURIComponent(selected.row.slug)}`}>
                    {selected.row.name}
                  </a>
                </h2>
              </div>
              <div className={selected.evaluation.pass ? "verdict-stamp ok" : "verdict-stamp bad"}>
                {formatFailureBadge(selected.evaluation)}
              </div>
            </div>

            <PalletDiagram
              carName={selected.row.name}
              limit={limit}
              evaluation={selected.evaluation}
            />

            <div className="tower-axis-grid">
              {(["length", "width", "height", "weight"] as AxisKey[]).map((axis) => {
                const meta = AXIS_META[axis];
                const actual = selected.evaluation!.effective[axis];
                const lim = limit[axis];
                const diff = selected.evaluation!.margins[axis];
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

            <div className="tower-meta-links">
              <a href={`/car/${cat}/${encodeURIComponent(selected.row.slug)}`}>
                4종 타워 전체 판정 보기 →
              </a>
              <a href={source("e", selected.row.slug)} target="_blank" rel="noreferrer">
                GenRank 브랜드 원문 ↗
              </a>
              {selected.topQuestions[0] && (
                <>
                  <a href={source("q", selected.topQuestions[0].slug)} target="_blank" rel="noreferrer">
                    “{selected.topQuestions[0].text}” ↗
                  </a>
                  <a href={`/question/${selected.row.id}/${selected.topQuestions[0].slug}`}>
                    질문별 상세 →
                  </a>
                </>
              )}
            </div>

            {/* Passing AI Alternatives */}
            {!selected.evaluation.pass && summary.topAlternatives.length > 0 && (
              <div className="tower-alts">
                <h3>이 규격({activePresetLabel})에 들어가는 AI 추천 대안</h3>
                <div className="alt-chips">
                  {summary.topAlternatives.map((alt) => (
                    <button
                      key={alt.row.id}
                      type="button"
                      onClick={() => setSelectedSlug(alt.row.slug)}
                    >
                      <strong>{alt.row.name}</strong>
                      <span>
                        언급률 {(alt.row.overallRate * 100).toFixed(1)}% · 여유{" "}
                        {alt.evaluation!.minClearanceMm}mm
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Next Actions */}
            <div className="tower-actions">
              <button type="button" className="btn-primary" onClick={copyInquiry}>
                관리실·딜러 확인 문자 복사
              </button>
              <a
                className="btn-outline"
                href={`/sheets/tower/${cat}/${pdfPreset}/${encodeURIComponent(selected.row.slug)}`}
                target="_blank"
                rel="noreferrer"
              >
                제원 확인 카드 PDF ↗
              </a>
              <button type="button" className="btn-outline" onClick={downloadIcs}>
                시승·주차 확인 일정(.ics)
              </button>
              <button type="button" className="btn-outline" onClick={() => window.print()}>
                바로 인쇄
              </button>
            </div>
            {toast && (
              <p className="tower-toast" role="status">
                {toast}
              </p>
            )}
          </section>
        )}

        {/* Full 15-vehicle live ledger (SSR) */}
        <section className="tower-ledger" aria-label={`${label} 상위 차종 전체 판정표`}>
          <div className="tower-ledger-head">
            <div>
              <h2>{label} 상위 {entries.length}대 전체 판정표</h2>
              <p>차종을 누르면 위 단면도가 바로 바뀝니다. ({period})</p>
            </div>
            <div className="filter-pills" role="group" aria-label="판정 필터">
              <button
                type="button"
                aria-pressed={filter === "all"}
                onClick={() => setFilter("all")}
              >
                전체 {entries.length}
              </button>
              <button
                type="button"
                aria-pressed={filter === "fail"}
                onClick={() => setFilter("fail")}
              >
                진입 불가 {summary.failed.length}
              </button>
              <button
                type="button"
                aria-pressed={filter === "pass"}
                onClick={() => setFilter("pass")}
              >
                통과 {summary.passed.length}
              </button>
            </div>
          </div>

          <div className="tower-table-wrap">
            <table className="tower-table">
              <thead>
                <tr>
                  <th>차종</th>
                  <th>AI 언급률</th>
                  <th>제원 (장×폭×고 · 중량)</th>
                  <th>{activePresetLabel} 판정</th>
                  <th>원문·상세</th>
                </tr>
              </thead>
              <tbody>
                {visibleEntries.map((entry) => {
                  const ev = entry.evaluation;
                  const active = selected?.row.slug === entry.row.slug;
                  return (
                    <tr
                      key={entry.row.id}
                      className={active ? "selected-row" : undefined}
                    >
                      <th>
                        <button
                          type="button"
                          className="car-pick"
                          onClick={() => {
                            setSelectedSlug(entry.row.slug);
                            document.querySelector(".tower-stage")?.scrollIntoView({ behavior: "smooth" });
                          }}
                        >
                          {entry.row.name}
                        </button>
                      </th>
                      <td>{(entry.row.overallRate * 100).toFixed(1)}%</td>
                      <td className="spec-cell">
                        {entry.spec && ev
                          ? `${ev.effective.length.toLocaleString()}×${ev.effective.width.toLocaleString()}×${ev.effective.height.toLocaleString()}mm · ${ev.effective.weight.toLocaleString()}kg`
                          : "제원 확인 필요"}
                      </td>
                      <td>
                        {ev ? (
                          <span className={ev.pass ? (ev.tight ? "pill tight" : "pill ok") : "pill bad"}>
                            {formatFailureBadge(ev)}
                          </span>
                        ) : (
                          <span className="pill muted">미등록</span>
                        )}
                      </td>
                      <td className="links-cell">
                        <a href={`/car/${cat}/${encodeURIComponent(entry.row.slug)}`}>상세 →</a>
                        <a href={source("e", entry.row.slug)} target="_blank" rel="noreferrer">
                          GenRank ↗
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Unlisted custom car evaluator */}
        <details className="tower-custom-car">
          <summary>목록에 없는 내 차 제원 직접 입력해 판정하기</summary>
          <div className="custom-car-body">
            <div className="tower-inputs">
              <label>
                <span>차종명</span>
                <input
                  type="text"
                  placeholder="예: 현대 스타리아"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                />
              </label>
              {(["length", "width", "height", "weight"] as AxisKey[]).map((axis) => {
                const meta = AXIS_META[axis];
                return (
                  <label key={axis}>
                    <span>
                      {meta.label} ({meta.unit})
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={customSpec[axis]}
                      onChange={(e) =>
                        setCustomSpec((prev) => ({
                          ...prev,
                          [axis]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                    />
                  </label>
                );
              })}
            </div>
            <PalletDiagram
              carName={customName || "직접 입력 차량"}
              limit={limit}
              evaluation={customEval}
            />
          </div>
        </details>

        {/* Explicit Stability & Live API Sync Bar */}
        <div className="tower-sync">
          <span role={syncState === "error" || syncState === "empty" ? "alert" : "status"}>
            {syncMsg || `실측 API 기준 · ${period} · ${entries.length}개 차종`}
          </span>
          <div>
            <button
              type="button"
              disabled={syncState === "loading"}
              onClick={syncLiveApi}
            >
              {syncState === "loading"
                ? "조회 중…"
                : syncState === "error" || syncState === "empty" || syncState === "slow"
                ? "다시 시도"
                : "실측 API 동기화"}
            </button>
            <a href={source("c", cat)} target="_blank" rel="noreferrer">
              GenRank 분야 원문 ↗
            </a>
          </div>
        </div>

        <footer className="tower-footer">
          <p>
            <strong>출처: GenRank.com</strong> · 측정 주 {period} ·{" "}
            <a href={source("c", cat)} target="_blank" rel="noreferrer">
              {label} 원문 ↗
            </a>{" "}
            · <a href={route("category", cat)}>AI 서비스별 격차 상세 →</a>
          </p>
          <p>
            기계식 주차장 규격: 국토교통부 주차장법 시행규칙 제16조의2 (2024.08 개정 포함) ·
            차량 제원: 제조사 국내 공식 제원표 기준(실제 건물 타워 오차·사이드미러·장착 옵션에 따라 달라질 수 있습니다).
          </p>
        </footer>
      </div>
    </main>
  );
}
