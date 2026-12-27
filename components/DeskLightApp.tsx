"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { DeskLampStage } from "@/components/DeskLampStage";
import {
  buildLightCheckIcs,
  buildShareDeskText,
  DEFAULT_GOAL_ID,
  estimateLuxAndKelvinFromRgb,
  evaluateDeskLight,
  ROOM_GOALS,
  ROOM_PRESETS,
  type RoomGoalId,
} from "@/lib/light";
import type { LightBundle } from "@/lib/light-data";

const STORAGE_KEY = "desklight.saved.v1";

interface SavedDesk {
  lampSlug: string;
  lampName: string;
  rank: number | null;
  weekStart: string;
  roomLux: number;
  roomKelvin: number;
  goalId: RoomGoalId;
  heightCm: number;
  savedAt: string;
}

interface Props {
  bundle: LightBundle;
}

export function DeskLightApp({ bundle: initialBundle }: Props) {
  const [bundle, setBundle] = useState<LightBundle>(initialBundle);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialBundle.lamps[0]?.slug ?? "");
  const [goalId, setGoalId] = useState<RoomGoalId>(DEFAULT_GOAL_ID);
  const [roomLux, setRoomLux] = useState<number>(210);
  const [roomKelvin, setRoomKelvin] = useState<number>(6500);
  const [heightCm, setHeightCm] = useState<number>(40);

  // Saved desk revisit state
  const [savedDesk, setSavedDesk] = useState<SavedDesk | null>(null);
  const [saveNotice, setSaveNotice] = useState<string>("");

  // Camera measurement state (local canvas only, never uploaded)
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState<string>("");
  const [camResult, setCamResult] = useState<{ lux: number; kelvin: number } | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // API refresh stability state
  const [apiState, setApiState] = useState<"idle" | "loading" | "slow" | "empty" | "error">("idle");
  const [apiMessage, setApiMessage] = useState<string>("");

  // Load saved desk on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDesk;
        if (parsed && parsed.lampSlug) {
          setSavedDesk(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
    return () => {
      stopCamera();
    };
  }, []);

  const selectedLamp = useMemo(() => {
    return bundle.lamps.find((l) => l.slug === selectedSlug) ?? bundle.lamps[0];
  }, [bundle.lamps, selectedSlug]);

  const evaluation = useMemo(() => {
    if (!selectedLamp) return null;
    return evaluateDeskLight({
      roomLux,
      roomKelvin,
      goalId,
      heightCm,
      lamp: selectedLamp.spec,
    });
  }, [roomLux, roomKelvin, goalId, heightCm, selectedLamp]);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  }

  async function startCamera() {
    setCamError("");
    setCamResult(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCamError("이 브라우저는 카메라 측정을 지원하지 않습니다. 아래 방 밝기 버튼을 눌러 주세요.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCamError("카메라 권한을 열지 못했습니다. 사진은 저장되지 않으며, 아래 방 밝기 버튼으로 바로 계산할 수 있습니다.");
    }
  }

  function measureFromCamera() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCamError("카메라 화면이 아직 준비되지 않았습니다. 1초 뒤 다시 눌러 주세요.");
      return;
    }
    const canvas = document.createElement("canvas");
    const w = 64;
    const h = 48;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    const count = w * h;
    for (let i = 0; i < data.length; i += 4) {
      rSum += data[i];
      gSum += data[i + 1];
      bSum += data[i + 2];
    }
    const est = estimateLuxAndKelvinFromRgb(rSum / count, gSum / count, bSum / count);
    setRoomLux(est.lux);
    setRoomKelvin(est.kelvin);
    setCamResult(est);
    stopCamera();
  }

  function saveCurrentDesk() {
    if (!selectedLamp) return;
    const record: SavedDesk = {
      lampSlug: selectedLamp.slug,
      lampName: selectedLamp.name,
      rank: selectedLamp.rank,
      weekStart: bundle.weekStart,
      roomLux,
      roomKelvin,
      goalId,
      heightCm,
      savedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
      setSavedDesk(record);
      setSaveNotice("내 책상 설정을 이 기기에 담아 두었습니다.");
    } catch {
      setSaveNotice("기기 저장 공간이 막혀 있어 담아 두지 못했습니다.");
    }
  }

  function restoreSavedDesk() {
    if (!savedDesk) return;
    setSelectedSlug(savedDesk.lampSlug);
    setRoomLux(savedDesk.roomLux);
    setRoomKelvin(savedDesk.roomKelvin);
    setGoalId(savedDesk.goalId);
    setHeightCm(savedDesk.heightCm);
    setSaveNotice("담아 둔 내 책상 설정을 불러왔습니다.");
  }

  function downloadIcs() {
    if (!selectedLamp || !evaluation) return;
    const ics = buildLightCheckIcs({
      lampName: selectedLamp.name,
      goalLabel: evaluation.goal.label,
      totalLux: evaluation.totalLux,
      contrastRatio: evaluation.contrastRatio,
      verdictLabel: evaluation.verdictLabel,
      roomLux,
      heightCm,
    });
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `desk-light-${selectedLamp.slug}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function copyShareText() {
    if (!selectedLamp || !evaluation) return;
    const url = `${window.location.origin}/lamp/${encodeURIComponent(selectedLamp.slug)}?goal=${goalId}&lux=${roomLux}&k=${roomKelvin}&h=${heightCm}`;
    const text = buildShareDeskText(evaluation, selectedLamp.name, url);
    try {
      await navigator.clipboard.writeText(text);
      setSaveNotice("책상 판정과 링크를 복사했습니다.");
    } catch {
      setSaveNotice(`복사 실패 · 직접 링크: ${url}`);
    }
  }

  async function refreshLiveData() {
    setApiState("loading");
    setApiMessage("GenRank 조명 데이터를 다시 읽는 중…");
    const slowTimer = window.setTimeout(() => {
      setApiState("slow");
      setApiMessage("응답이 3초를 넘고 있습니다. 잠시만 기다려 주세요.");
    }, 3000);
    try {
      const res = await fetch("/api/genrank/light", { cache: "no-store" });
      window.clearTimeout(slowTimer);
      if (!res.ok) {
        setApiState("error");
        setApiMessage(`실측 API 오류 (HTTP ${res.status}). 이전 정상 데이터를 유지합니다.`);
        return;
      }
      const payload = (await res.json()) as { data?: LightBundle };
      if (!payload.data || payload.data.lamps.length === 0) {
        setApiState("empty");
        setApiMessage("돌아온 조명 항목이 비어 있습니다. 잠시 후 다시 확인해 주세요.");
        return;
      }
      setBundle(payload.data);
      setApiState("idle");
      setApiMessage(`최신 확인 완료 · ${payload.data.weekStart} 측정 주 · ${payload.data.audit.totalAnswers}건 응답`);
    } catch {
      window.clearTimeout(slowTimer);
      setApiState("error");
      setApiMessage("네트워크 연결을 확인해 주세요. 이전 정상 데이터를 유지합니다.");
    }
  }

  const savedCurrentRank = savedDesk
    ? bundle.lamps.find((l) => l.slug === savedDesk.lampSlug)?.rank ?? null
    : null;

  const pdfHref = selectedLamp
    ? `/sheets/lamp/${encodeURIComponent(selectedLamp.slug)}?goal=${goalId}&lux=${roomLux}&k=${roomKelvin}&h=${heightCm}`
    : "#";

  const deskQuestionOrigin = "https://www.genrank.com/ko-kr/q/home-lighting-best-desk-lamp";
  const categoryOrigin = "https://www.genrank.com/ko-kr/c/products-home-lighting";

  if (!selectedLamp || !evaluation) {
    return (
      <div className="dl-card">
        <p className="dl-note dl-note-warn">조명 데이터를 찾지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
        <button type="button" className="dl-btn" onClick={refreshLiveData}>
          다시 불러오기
        </button>
      </div>
    );
  }

  const badgeClass =
    evaluation.verdict === "pass"
      ? "dl-badge dl-badge-pass"
      : evaluation.verdict === "glare"
      ? "dl-badge dl-badge-glare"
      : "dl-badge dl-badge-dim";

  return (
    <div className="dl-stack">
      {/* Revisit saved desk banner */}
      {savedDesk && (
        <aside className="dl-revisit" aria-label="담아 둔 내 책상">
          <div>
            <strong>담아 둔 책상: {savedDesk.lampName}</strong> · 방 {savedDesk.roomLux} lx · 높이{" "}
            {savedDesk.heightCm} cm ({savedDesk.weekStart}
            {savedDesk.weekStart !== bundle.weekStart
              ? ` → 새 측정 주 ${bundle.weekStart}`
              : ""}
            {savedDesk.rank !== null && savedCurrentRank !== null && savedDesk.rank !== savedCurrentRank
              ? ` · 순위 ${savedDesk.rank}위→${savedCurrentRank}위`
              : ""}
            )
          </div>
          <button type="button" className="dl-btn dl-btn-sm" onClick={restoreSavedDesk}>
            불러오기
          </button>
        </aside>
      )}

      {/* Main 1-column mobile / 2-column desktop */}
      <div className="dl-grid">
        {/* Left: Immediate verdict + visual stage + camera */}
        <section className="dl-sticky" aria-label="책상 밝기 판정">
          <div className="dl-verdict" data-state={evaluation.verdict}>
            <div className="dl-verdict-row">
              <span className={badgeClass}>{evaluation.verdictLabel}</span>
              <span className="dl-meta">
                {selectedLamp.name}
                {selectedLamp.rank ? ` · 조명 ${selectedLamp.rank}위` : " · 공부용 스탠드 질문"}
              </span>
            </div>
            <h2 className="dl-verdict-headline">{evaluation.headline}</h2>
            <p className="dl-verdict-tip">{evaluation.actionTip}</p>
            <div className="dl-inline-links">
              <Link
                href={`/lamp/${encodeURIComponent(selectedLamp.slug)}?goal=${goalId}&lux=${roomLux}&k=${roomKelvin}&h=${heightCm}`}
              >
                상세 사양·AI 언급 보기
              </Link>
              <a
                href={`https://www.genrank.com/ko-kr/e/${encodeURIComponent(selectedLamp.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                GenRank 원문 ↗
              </a>
            </div>
          </div>

          <DeskLampStage evaluation={evaluation} lampName={selectedLamp.name} />

          <div className="dl-metrics-strip">
            <div className="dl-metric-box">
              <span className="dl-metric-label">예상 책상</span>
              <span className="dl-metric-val">{evaluation.totalLux} lx</span>
            </div>
            <div className="dl-metric-box">
              <span className="dl-metric-label">책상:방 대비</span>
              <span className="dl-metric-val">{evaluation.contrastRatio}:1</span>
            </div>
            <div className="dl-metric-box">
              <span className="dl-metric-label">혼합 색온도</span>
              <span className="dl-metric-val">{evaluation.effectiveKelvin}K</span>
            </div>
          </div>

          <div className="dl-actions-primary">
            <button
              type="button"
              className="dl-btn dl-btn-primary"
              onClick={camActive ? measureFromCamera : startCamera}
            >
              {camActive ? "지금 책상 밝기 읽기" : "카메라로 내 책상 재기"}
            </button>
            <button type="button" className="dl-btn" onClick={saveCurrentDesk}>
              이 책상 담아 두기
            </button>
          </div>

          {camActive && (
            <div className="dl-cam-panel">
              <video ref={videoRef} playsInline muted className="dl-cam-video" />
              <div className="dl-actions-primary" style={{ marginBottom: 6 }}>
                <button type="button" className="dl-btn dl-btn-primary" onClick={measureFromCamera}>
                  현재 화면으로 측정
                </button>
                <button type="button" className="dl-btn" onClick={stopCamera}>
                  닫기
                </button>
              </div>
              <p className="dl-note">사진은 기기 밖으로 보내지 않고 브라우저 안에서 평균 밝기·색온도만 읽습니다.</p>
            </div>
          )}

          {camError && <p className="dl-note dl-note-warn" style={{ marginBottom: 8 }}>{camError}</p>}
          {camResult && (
            <p className="dl-note dl-note-ok" style={{ marginBottom: 8 }}>
              카메라 측정 반영: 약 {camResult.lux} lx · {camResult.kelvin}K (스마트폰 자동 노출 기준 상대 추정값)
            </p>
          )}
          {saveNotice && <p className="dl-note dl-note-ok" style={{ marginBottom: 8 }}>{saveNotice}</p>}
        </section>

        {/* Right: Controls + lamp chips + 3 crisp factual bullets */}
        <div className="dl-stack">
          <section className="dl-card" aria-label="방 환경 설정">
            <p className="dl-section-label">무엇을 할 때 켜시나요? (KS A 3011)</p>
            <div className="dl-seg" role="group" aria-label="사용 목적">
              {ROOM_GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="dl-chip-btn dl-chip-center"
                  aria-pressed={goalId === g.id}
                  onClick={() => setGoalId(g.id)}
                >
                  {g.shortLabel}
                </button>
              ))}
            </div>

            <p className="dl-section-label">지금 방 불빛은 어떤가요?</p>
            <div className="dl-presets" role="group" aria-label="방 배경 밝기">
              {ROOM_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="dl-chip-btn"
                  aria-pressed={roomLux === p.lux && roomKelvin === p.kelvin}
                  onClick={() => {
                    setRoomLux(p.lux);
                    setRoomKelvin(p.kelvin);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="dl-slider-row">
              <div className="dl-slider-head">
                <label htmlFor="dl-room-lux">방 배경 밝기</label>
                <span className="dl-slider-val">{roomLux} lx</span>
              </div>
              <input
                id="dl-room-lux"
                className="dl-range"
                type="range"
                min={20}
                max={600}
                step={5}
                value={roomLux}
                onChange={(e) => setRoomLux(Number(e.target.value))}
              />
            </div>

            <div className="dl-slider-row" style={{ marginBottom: 4 }}>
              <div className="dl-slider-head">
                <label htmlFor="dl-height-cm">스탠드 헤드 높이</label>
                <span className="dl-slider-val">{heightCm} cm</span>
              </div>
              <input
                id="dl-height-cm"
                className="dl-range"
                type="range"
                min={30}
                max={60}
                step={1}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
              />
            </div>
            <p className="dl-note">{evaluation.colorNote}</p>
          </section>

          <section className="dl-card" aria-label="조명 고르기">
            <p className="dl-section-label">
              AI가 권한 조명 고르기 ({bundle.lamps.length}종 · {bundle.periodText})
            </p>
            <div className="dl-lamp-chips" role="group" aria-label="조명 선택">
              {bundle.lamps.map((l) => (
                <button
                  key={l.slug}
                  type="button"
                  className="dl-lamp-chip"
                  aria-pressed={selectedLamp.slug === l.slug}
                  onClick={() => setSelectedSlug(l.slug)}
                >
                  <span>{l.name}</span>
                  <span className="dl-lamp-chip-tag">
                    {l.rank ? `${l.rank}위` : "스탠드"}
                  </span>
                </button>
              ))}
            </div>
            <p className="dl-note" style={{ marginTop: 10 }}>
              {selectedLamp.spec.specSourceLabel} · {selectedLamp.spec.specNote}
            </p>
          </section>

          {/* 3 crisp factual bullets — NO report table on / */}
          <section className="dl-card" aria-label="실제 AI 답변에서 찾은 사실">
            <p className="dl-section-label">
              이번 주 GenRank 조명 응답 {bundle.audit.totalAnswers}건에서 확인한 3가지
            </p>
            <ul className="dl-findings">
              <li>
                <strong>
                  KS 조도 기준 {bundle.audit.deskLampKsCount}/{bundle.audit.deskLampAnswers}건
                </strong>{" "}
                — &ldquo;{bundle.deskQuestionText}&rdquo;에 답한 AI 대부분이 KS A 3011 책상 조도 기준을 말하지 않습니다.
              </li>
              <li>
                <strong>
                  3:1 눈부심 경고 {bundle.audit.deskLampGlareCount}/{bundle.audit.deskLampAnswers}건
                </strong>{" "}
                — 어두운 방에서 밝은 스탠드만 켜면 생기는 책상·방 대비 눈부심 한도를 짚지 않습니다.
              </li>
              <li>
                <strong>
                  구체적 lux 수치 {bundle.audit.deskLampLuxNumberCount}/{bundle.audit.deskLampAnswers}건 · 색온도(K){" "}
                  {bundle.audit.deskLampKelvinNumberCount}/{bundle.audit.deskLampAnswers}건
                </strong>{" "}
                — 같은 스탠드라도 방 밝기({roomLux} lx)와 높이({heightCm}cm)에 따라 편하거나 눈부십니다.
              </li>
            </ul>
            <div className="dl-inline-links" style={{ marginTop: 12 }}>
              <Link href="/question/home-lighting-best-desk-lamp">공부용 스탠드 원문 응답 보기</Link>
              <Link href={`/room/${goalId}`}>목적별({evaluation.goal.shortLabel}) 기준 보기</Link>
              <a href={deskQuestionOrigin} target="_blank" rel="noopener noreferrer">
                질문 원문 ↗
              </a>
            </div>
          </section>
        </div>
      </div>

      {/* Follow-up actions */}
      <section className="dl-card" aria-label="바로 이어 하기">
        <p className="dl-section-label">결과를 보고 바로 이어 하기</p>
        <div className="dl-action-bar">
          <button type="button" className="dl-btn" onClick={downloadIcs}>
            오늘 밤 10시 재측정 일정 (.ics)
          </button>
          <a className="dl-btn dl-btn-soft" href={pdfHref}>
            1장 책상 점검표 (PDF)
          </a>
          <button type="button" className="dl-btn dl-btn-soft" onClick={copyShareText}>
            이 책상 판정 링크 복사
          </button>
        </div>
      </section>

      {/* Direct question pages (SEO + deep links) */}
      <section className="dl-card" aria-label="질문별 조명 AI 기록">
        <p className="dl-section-label">질문별 GenRank 조명 기록 ({bundle.questions.length}개)</p>
        <div className="dl-q-pills">
          {bundle.questions.map((q) => (
            <Link key={q.slug} href={`/question/${encodeURIComponent(q.slug)}`} className="dl-q-pill">
              {q.text}
            </Link>
          ))}
        </div>
      </section>

      {/* Live API stability & refresh control */}
      <div className="dl-status-bar" aria-live="polite">
        <span>
          {apiMessage ||
            `측정 주 ${bundle.weekStart} · ${bundle.totalBrands}개 브랜드 · 6시간 캐시${
              bundle.stale ? " (이전 응답 유지)" : ""
            }`}
        </span>
        <button
          type="button"
          className="dl-btn dl-btn-sm"
          disabled={apiState === "loading" || apiState === "slow"}
          onClick={refreshLiveData}
        >
          {apiState === "loading" || apiState === "slow" ? "확인 중…" : "실측 API 다시 확인"}
        </button>
      </div>

      {bundle.warnings.length > 0 && (
        <p className="dl-note dl-note-warn">{bundle.warnings.join(" ")}</p>
      )}

      <footer className="dl-footer">
        출처:{" "}
        <a href={categoryOrigin} target="_blank" rel="noopener noreferrer">
          GenRank.com (조명 · products-home-lighting)
        </a>{" "}
        · API v2 · {bundle.periodText}. 스마트폰 카메라 측정은 자동 노출 특성상 절대 조도계가 아닌 상대 밝기·색온도 참고치입니다.
      </footer>
    </div>
  );
}
