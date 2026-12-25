"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AudiogramCanvas } from "./AudiogramCanvas";
import {
  ADAPTATION_MILESTONES,
  AUDIO_SCENARIOS,
  HEARING_MODES,
  LOSS_LEVELS,
  PRIMARY_HEARING_QUESTION_SLUG,
  SCENARIO_QUIZZES,
  buildFamilyShareNote,
  buildHearingJourneyIcs,
  calculateNhisBenefit,
  getFilterProfile,
  gradeDictationQuiz,
  type AdaptationRating,
  type AudioScenarioId,
  type HearingLossLevel,
  type HearingMode,
} from "@/lib/hearing";
import type { HearingBundle } from "@/lib/hearing-data";
import { source } from "@/lib/site";

type Props = {
  bundle: HearingBundle;
  initialQuestionSlug?: string;
};

type SyncState = "idle" | "loading" | "slow" | "empty" | "error" | "ok";

interface WatchedBrand {
  slug: string;
  name: string;
  savedWeek: string;
  savedRate: number;
}

const VISIT_KEY = "ireoke-hearing-visit-v2";
const WATCH_KEY = "ireoke-hearing-watch-v1";
const ADAPT_KEY = "ireoke-hearing-adapt-v1";

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 256;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  const k = Math.max(0, amount);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = k === 0 ? x : ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export function HearingLab({ bundle, initialQuestionSlug }: Props) {
  const [mode, setMode] = useState<HearingMode>("presbycusis");
  const [loss, setLoss] = useState<HearingLossLevel>("moderate");
  const [scenarioId, setScenarioId] = useState<AudioScenarioId>("dinner");
  const [roomNoise, setRoomNoise] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [hasCustomVoice, setHasCustomVoice] = useState(false);
  const [micError, setMicError] = useState("");

  // 10-second dictation quiz state
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState(false);

  const [activeQSlug, setActiveQSlug] = useState<string>(
    initialQuestionSlug &&
      bundle.audit.questions.some((q) => q.slug === initialQuestionSlug)
      ? initialQuestionSlug
      : bundle.audit.questions.find((q) => q.slug === PRIMARY_HEARING_QUESTION_SLUG)?.slug ??
          bundle.audit.questions[0]?.slug ??
          "",
  );

  // NHIS Calculator
  const [registeredDisability, setRegisteredDisability] = useState(true);
  const [lowIncome, setLowIncome] = useState(false);
  const [receivedWithin5Years, setReceivedWithin5Years] = useState(false);
  const [under19BothEars, setUnder19BothEars] = useState(false);

  // Revisit loop: watchlist + 30-day adaptation log
  const [lastVisitWeek, setLastVisitWeek] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<WatchedBrand[]>([]);
  const [adaptLog, setAdaptLog] = useState<Record<string, AdaptationRating>>({});
  const [toast, setToast] = useState("");

  // Explicit API sync status
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [syncMsg, setSyncMsg] = useState("");

  // Web Audio graph refs
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const noiseSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const lowShelfRef = useRef<BiquadFilterNode | null>(null);
  const midPeakRef = useRef<BiquadFilterNode | null>(null);
  const highShelfRef = useRef<BiquadFilterNode | null>(null);
  const lowpassRef = useRef<BiquadFilterNode | null>(null);
  const shaperRef = useRef<WaveShaperNode | null>(null);
  const noiseGainRef = useRef<GainNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const customBufferRef = useRef<AudioBuffer | null>(null);
  const bufferCacheRef = useRef<Map<string, AudioBuffer>>(new Map());
  const recorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const qMode = sp.get("mode");
      const qLoss = sp.get("loss");
      const qSlug = sp.get("q");
      if (qMode && ["normal", "presbycusis", "amplifier", "fitted"].includes(qMode)) {
        setMode(qMode as HearingMode);
      }
      if (qLoss && ["mild", "moderate", "severe"].includes(qLoss)) {
        setLoss(qLoss as HearingLossLevel);
      }
      if (qSlug && bundle.audit.questions.some((q) => q.slug === qSlug)) {
        setActiveQSlug(qSlug);
      }
    } catch {}

    try {
      const prev = localStorage.getItem(VISIT_KEY);
      if (prev && bundle.week && prev !== bundle.week) {
        setLastVisitWeek(prev);
      }
      if (bundle.week) localStorage.setItem(VISIT_KEY, bundle.week);
      const savedWatch = JSON.parse(localStorage.getItem(WATCH_KEY) || "null");
      if (Array.isArray(savedWatch)) setWatchlist(savedWatch);
      const savedAdapt = JSON.parse(localStorage.getItem(ADAPT_KEY) || "null");
      if (savedAdapt && typeof savedAdapt === "object") setAdaptLog(savedAdapt);
    } catch {}

    return () => {
      stopPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const p = getFilterProfile(mode, loss);
    const t = ctx.currentTime;
    lowShelfRef.current?.gain.setTargetAtTime(p.lowShelfDb, t, 0.04);
    midPeakRef.current?.gain.setTargetAtTime(p.midPeakDb, t, 0.04);
    highShelfRef.current?.gain.setTargetAtTime(p.highShelfDb, t, 0.04);
    lowpassRef.current?.frequency.setTargetAtTime(p.lowpassHz, t, 0.04);
    if (shaperRef.current) shaperRef.current.curve = makeDistortionCurve(p.clipDrive);
    noiseGainRef.current?.gain.setTargetAtTime(roomNoise ? p.noiseGain : 0, t, 0.05);
    masterGainRef.current?.gain.setTargetAtTime(p.masterGain, t, 0.04);
  }, [mode, loss, roomNoise]);

  function ensureAudioContext(): AudioContext {
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === "suspended") {
      void ctxRef.current.resume();
    }
    return ctxRef.current;
  }

  function stopPlayback() {
    try {
      srcRef.current?.stop();
    } catch {}
    try {
      noiseSrcRef.current?.stop();
    } catch {}
    srcRef.current = null;
    noiseSrcRef.current = null;
    setIsPlaying(false);
  }

  async function startBufferPlayback(buffer: AudioBuffer, forcedMode?: HearingMode) {
    stopPlayback();
    const ctx = ensureAudioContext();
    const targetMode = forcedMode ?? mode;
    const p = getFilterProfile(targetMode, loss);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = "lowshelf";
    lowShelf.frequency.value = 320;
    lowShelf.gain.value = p.lowShelfDb;

    const midPeak = ctx.createBiquadFilter();
    midPeak.type = "peaking";
    midPeak.frequency.value = 2200;
    midPeak.Q.value = 1.1;
    midPeak.gain.value = p.midPeakDb;

    const highShelf = ctx.createBiquadFilter();
    highShelf.type = "highshelf";
    highShelf.frequency.value = 3000;
    highShelf.gain.value = p.highShelfDb;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = p.lowpassHz;

    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(p.clipDrive);

    const masterGain = ctx.createGain();
    masterGain.gain.value = p.masterGain;

    const noiseLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const out = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < noiseLen; i++) {
      const white = Math.random() * 2 - 1;
      out[i] = (last + 0.04 * white) / 1.04;
      last = out[i];
      out[i] *= 2.8;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    const noiseBand = ctx.createBiquadFilter();
    noiseBand.type = "bandpass";
    noiseBand.frequency.value = 520;
    noiseBand.Q.value = 0.7;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = roomNoise ? p.noiseGain : 0;

    src.connect(lowShelf);
    lowShelf.connect(midPeak);
    midPeak.connect(highShelf);
    highShelf.connect(lowpass);
    lowpass.connect(shaper);
    shaper.connect(masterGain);
    masterGain.connect(ctx.destination);

    noiseSrc.connect(noiseBand);
    noiseBand.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    lowShelfRef.current = lowShelf;
    midPeakRef.current = midPeak;
    highShelfRef.current = highShelf;
    lowpassRef.current = lowpass;
    shaperRef.current = shaper;
    noiseGainRef.current = noiseGain;
    masterGainRef.current = masterGain;
    srcRef.current = src;
    noiseSrcRef.current = noiseSrc;

    src.start();
    noiseSrc.start();
    setIsPlaying(true);
  }

  async function toggleSamplePlayback(overrideId?: AudioScenarioId, forcedMode?: HearingMode) {
    setMicError("");
    if (isPlaying && !overrideId && !forcedMode) {
      stopPlayback();
      return;
    }
    const targetId = overrideId ?? scenarioId;
    if (overrideId) {
      setHasCustomVoice(false);
      setScenarioId(overrideId);
      setPicks({});
      setRevealed(false);
    }
    if (forcedMode) setMode(forcedMode);
    if (hasCustomVoice && !overrideId && customBufferRef.current) {
      await startBufferPlayback(customBufferRef.current, forcedMode);
      return;
    }
    const sc = AUDIO_SCENARIOS.find((s) => s.id === targetId) ?? AUDIO_SCENARIOS[0];
    try {
      const ctx = ensureAudioContext();
      let buf = bufferCacheRef.current.get(sc.file);
      if (!buf) {
        const res = await fetch(sc.file);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arr = await res.arrayBuffer();
        buf = await ctx.decodeAudioData(arr);
        bufferCacheRef.current.set(sc.file, buf);
      }
      await startBufferPlayback(buf, forcedMode);
    } catch {
      setMicError("음성 샘플을 불러오지 못했습니다. 다시 눌러 주세요.");
    }
  }

  async function recordMyVoice() {
    setMicError("");
    if (isRecording) {
      recorderRef.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicError("이 브라우저에서는 마이크 녹음을 지원하지 않습니다. 위 대화 샘플을 들어 보세요.");
      return;
    }
    stopPlayback();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);
        try {
          const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          const arr = await blob.arrayBuffer();
          const ctx = ensureAudioContext();
          const decoded = await ctx.decodeAudioData(arr);
          customBufferRef.current = decoded;
          setHasCustomVoice(true);
          setRevealed(true);
          await startBufferPlayback(decoded);
        } catch {
          setMicError("녹음 소리를 변환하지 못했습니다. 위 대화 샘플로 체험해 주세요.");
        }
      };
      rec.start();
      setIsRecording(true);
      setTimeout(() => {
        if (rec.state === "recording") rec.stop();
      }, 3200);
    } catch {
      setIsRecording(false);
      setMicError("마이크 권한이 거부되었거나 장치가 없습니다. 위 [부모님 귀 소리로 10초 듣기]로 바로 체험하세요.");
    }
  }

  function pickQuizAnswer(blankId: string, choice: string) {
    const next = { ...picks, [blankId]: choice };
    setPicks(next);
    const quiz = SCENARIO_QUIZZES[scenarioId];
    if (quiz.blanks.every((b) => next[b.id])) {
      setRevealed(true);
    }
  }

  function toggleWatch(brand: { slug: string; name: string; overallRate: number }) {
    setWatchlist((prev) => {
      const exists = prev.some((w) => w.slug === brand.slug);
      const next = exists
        ? prev.filter((w) => w.slug !== brand.slug)
        : [...prev, { slug: brand.slug, name: brand.name, savedWeek: bundle.week, savedRate: brand.overallRate }];
      try {
        localStorage.setItem(WATCH_KEY, JSON.stringify(next));
      } catch {}
      setToast(
        exists
          ? `${brand.name}을 관심 목록에서 뺐습니다.`
          : `${brand.name}을 관심 목록에 담았습니다. 다음 주 방문 시 언급률 변화를 비교합니다.`,
      );
      return next;
    });
  }

  function setMilestoneRating(id: string, rating: AdaptationRating) {
    setAdaptLog((prev) => {
      const next = { ...prev, [id]: rating };
      try {
        localStorage.setItem(ADAPT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  const activeModeMeta = HEARING_MODES.find((m) => m.id === mode)!;
  const activeLossMeta = LOSS_LEVELS.find((l) => l.id === loss)!;
  const activeScenario = AUDIO_SCENARIOS.find((s) => s.id === scenarioId)!;
  const activeQuiz = SCENARIO_QUIZZES[scenarioId];
  const quizGrade = useMemo(() => gradeDictationQuiz(scenarioId, picks), [scenarioId, picks]);
  const activeGroup =
    bundle.audit.questions.find((q) => q.slug === activeQSlug) ??
    bundle.audit.questions[0] ??
    null;

  const nhis = useMemo(
    () =>
      calculateNhisBenefit({
        registeredDisability,
        lowIncome,
        receivedWithin5Years,
        under19BothEars,
      }),
    [registeredDisability, lowIncome, receivedWithin5Years, under19BothEars],
  );

  const watchComparisons = useMemo(() => {
    return watchlist.map((w) => {
      const current = bundle.brands.find((b) => b.slug === w.slug);
      const deltaPct = current ? (current.overallRate - w.savedRate) * 100 : null;
      return { ...w, currentRate: current?.overallRate ?? null, deltaPct };
    });
  }, [watchlist, bundle.brands]);

  const a4 = bundle.audit4w.totals;

  async function copyFamilyLink() {
    const shareUrl = `${window.location.origin}/?mode=${mode}&loss=${loss}&q=${encodeURIComponent(activeQSlug)}`;
    const text = buildFamilyShareNote(
      activeModeMeta.label,
      activeLossMeta.label,
      a4.missingHighFreq,
      a4.totalAnswers,
      shareUrl,
      revealed ? { correct: quizGrade.correct, total: quizGrade.total } : null,
    );
    try {
      await navigator.clipboard.writeText(text);
      setToast("가족 10초 받아쓰기 테스트 링크와 요약 문자를 복사했습니다.");
    } catch {
      setToast(shareUrl);
    }
  }

  function downloadJourneyIcs() {
    const url = `${window.location.origin}/hearing/${encodeURIComponent(activeQSlug)}`;
    const ics = buildHearingJourneyIcs(
      activeGroup?.text ?? "부모님께 해드리기 좋은 보청기 추천해 줘",
      url,
    );
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "hearing-check-journey.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setToast("청력검사 · 비교 피팅 · 4주 재조정 일정(.ics)을 저장했습니다.");
  }

  async function recheckLiveApi() {
    const ctrl = new AbortController();
    setSyncState("loading");
    setSyncMsg("GenRank.com API에서 최신 보청기 AI 답변 원문을 확인하고 있습니다.");
    const slowTimer = setTimeout(() => {
      setSyncState("slow");
      setSyncMsg("3초 이상 응답이 지연되고 있습니다. 잠시 기다리거나 다시 시도해 주세요.");
    }, 3000);
    const abortTimer = setTimeout(() => ctrl.abort(), 14000);
    try {
      const res = await fetch("/api/genrank/hearing", {
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const env = await res.json();
      const total = env?.audit4w?.totals?.totalAnswers ?? env?.audit?.totals?.totalAnswers ?? 0;
      if (total === 0) {
        setSyncState("empty");
        setSyncMsg("응답은 성공했으나 현재 측정된 보청기 AI 답변이 비어 있습니다.");
        return;
      }
      setSyncState("ok");
      setSyncMsg(
        `최신 실측 확인 완료 · ${env.period} · 4주 누적 AI 답변 ${total}편 (고주파 설명 ${env.audit4w.totals.mentionsHighFreq}편)`,
      );
    } catch {
      setSyncState("error");
      setSyncMsg("GenRank.com API 응답을 받지 못했습니다. 기존 실측 결과를 유지하며 다시 시도할 수 있습니다.");
    } finally {
      clearTimeout(slowTimer);
      clearTimeout(abortTimer);
    }
  }

  return (
    <main className="hl-app">
      <div className="hl-top-bar" aria-hidden="true" />
      <div className="hl-shell">
        <header className="hl-header">
          <a href="/" className="hl-brand">
            <strong>이렇게 들려요</strong>
            <span>AI 추천 보청기 청각 체험</span>
          </a>
          <nav className="hl-nav" aria-label="주요 메뉴">
            <a href="#listen" aria-current="page">
              10초 체험
            </a>
            <a href="#audit">4주 실측</a>
            <a href="#nhis">급여·적응일지</a>
            <a href={`/hearing/category/${bundle.categoryKey}`}>브랜드 15종</a>
            <a href={source("c", bundle.categoryKey)} target="_blank" rel="noreferrer">
              GenRank 원문 ↗
            </a>
          </nav>
        </header>

        {bundle.stale && (
          <div className="hl-banner alert" role="alert">
            <span>응답이 지연되어 마지막 저장 실측 자료({bundle.period})를 표시합니다.</span>
            <button type="button" onClick={() => window.location.reload()}>
              다시 조회
            </button>
          </div>
        )}

        {(lastVisitWeek || watchComparisons.length > 0) && (
          <div className="hl-banner" role="status">
            <span>
              {lastVisitWeek && `지난 방문(${lastVisitWeek}) 이후 새 측정 주(${bundle.week}) 반영 · `}
              {watchComparisons.length > 0 &&
                `관심 브랜드 ${watchComparisons.length}종 추적 중: ${watchComparisons
                  .slice(0, 3)
                  .map((w) =>
                    w.currentRate !== null
                      ? `${w.name} ${(w.currentRate * 100).toFixed(1)}%${
                          w.deltaPct && Math.abs(w.deltaPct) >= 0.05
                            ? ` (${w.deltaPct > 0 ? "+" : ""}${w.deltaPct.toFixed(1)}%p)`
                            : ""
                        }`
                      : w.name,
                  )
                  .join(" · ")}`}
            </span>
          </div>
        )}

        {/* First Fold: 10-second dictation challenge */}
        <section className="hl-hero" id="listen">
          <div className="hl-eyebrow">
            보청기 · {bundle.period} · 출처: GenRank.com
          </div>
          <h1>부모님 귀에는 내 목소리가 이렇게 들립니다</h1>
          <p className="hl-lead">
            먼저 부모님 귀 소리로 10초만 듣고 빈칸 3개를 골라 보세요. 왜 ‘음성증폭기’가 아니라
            맞춤 피팅이 필요한지 귀로 바로 알게 됩니다.
          </p>
        </section>

        <section className="hl-stage" aria-label="10초 받아쓰기 및 실시간 청력 시뮬레이터">
          <div className="hl-cta-row">
            <button
              type="button"
              className={isPlaying ? "hl-btn-primary playing" : "hl-btn-primary"}
              onClick={() => toggleSamplePlayback(undefined, revealed ? undefined : "presbycusis")}
            >
              {isPlaying
                ? hasCustomVoice
                  ? "내 목소리 재생 멈추기"
                  : `${activeScenario.label} 멈추기`
                : hasCustomVoice
                ? "내 목소리 다시 듣기"
                : "① 부모님 귀 소리로 10초 듣기"}
            </button>
            <button
              type="button"
              className={isRecording ? "hl-btn-secondary recording" : "hl-btn-secondary"}
              onClick={recordMyVoice}
            >
              {isRecording ? "녹음 중… 눌러서 끝내기" : "내 목소리 3초 말하기"}
            </button>
          </div>
          <p className="hl-privacy-note">
            내 목소리는 기기 안에서만 필터링되며 서버로 전송되지 않습니다.
          </p>
          {micError && (
            <p className="hl-mic-error" role="alert">
              {micError}
            </p>
          )}

          {/* 10-second dictation quiz (masks high-frequency words until guessed or revealed) */}
          {!hasCustomVoice && (
            <div className="hl-quiz-box">
              <div className="hl-quiz-head">
                <strong>② 들린 대로 빈칸 3개를 골라 보세요 ({activeScenario.label})</strong>
                <button
                  type="button"
                  className="hl-watch-btn"
                  onClick={() => setRevealed((v) => !v)}
                >
                  {revealed ? "다시 가리고 해 보기" : "정답 보고 4가지 소리 비교"}
                </button>
              </div>
              <p className="hl-quiz-sentence">
                {activeQuiz.parts.map((part, idx) => {
                  const blank = activeQuiz.blanks[idx];
                  if (!blank) return <span key={idx}>{part}</span>;
                  const chosen = picks[blank.id];
                  const cls = !revealed
                    ? chosen
                      ? "hl-blank-slot filled"
                      : "hl-blank-slot"
                    : chosen === blank.answer
                    ? "hl-blank-slot correct"
                    : "hl-blank-slot wrong";
                  return (
                    <span key={idx}>
                      {part}
                      <span className={cls}>
                        {revealed ? blank.answer : chosen || `빈칸 ${idx + 1}`}
                      </span>
                    </span>
                  );
                })}
              </p>

              <div className="hl-quiz-grid">
                {activeQuiz.blanks.map((blank, idx) => (
                  <div className="hl-quiz-col" key={blank.id}>
                    <span>
                      빈칸 {idx + 1} (고주파 자음 ‘{blank.hint}’)
                    </span>
                    {blank.choices.map((ch) => {
                      const selected = picks[blank.id] === ch;
                      let cls = "hl-choice-btn";
                      if (revealed && ch === blank.answer) cls += " is-right";
                      else if (revealed && selected && ch !== blank.answer) cls += " is-wrong";
                      return (
                        <button
                          key={ch}
                          type="button"
                          className={cls}
                          aria-pressed={selected}
                          onClick={() => pickQuizAnswer(blank.id, ch)}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              {revealed && (
                <div className={quizGrade.correct === quizGrade.total ? "hl-quiz-result perfect" : "hl-quiz-result"}>
                  <strong>
                    {quizGrade.total}개 중 {quizGrade.correct}개 맞혔습니다.
                  </strong>{" "}
                  {quizGrade.missedWords.length > 0
                    ? `놓친 ‘${quizGrade.missedWords.join(" · ")}’는 2~8kHz 고주파 자음이라 소리를 무작정 키워도 뭉개집니다. 아래에서 ‘정상 귀 · 음성증폭기 · 맞춤 피팅’을 눌러 직접 비교하세요.`
                    : "잘 들으셨습니다! 이번엔 ‘음성증폭기’와 ‘맞춤 피팅’을 전환해 식당 소음 차이를 비교해 보세요."}{" "}
                  <button type="button" className="hl-watch-btn" onClick={copyFamilyLink}>
                    내 결과({quizGrade.correct}/{quizGrade.total}) 가족에게 보내기
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 4 live listening modes */}
          <div className="hl-mode-grid" role="group" aria-label="청취 모드 선택">
            {HEARING_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={mode === m.id ? `hl-mode-btn active tone-${m.tone}` : "hl-mode-btn"}
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
              >
                <strong>{m.shortLabel}</strong>
                <span>
                  {m.id === "presbycusis"
                    ? "고주파 자음 손실"
                    : m.id === "amplifier"
                    ? "소음 동시 증폭"
                    : m.id === "fitted"
                    ? "자음 선택 보완"
                    : "기준 청력"}
                </span>
              </button>
            ))}
          </div>

          <p className="hl-mode-desc">
            <b>{activeModeMeta.label}:</b> {activeModeMeta.summary}
          </p>

          <div className="hl-controls-row">
            <div className="hl-pill-group" role="group" aria-label="대화 상황">
              {AUDIO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  className="hl-pill"
                  aria-pressed={!hasCustomVoice && scenarioId === sc.id}
                  onClick={() => {
                    if (isPlaying) void toggleSamplePlayback(sc.id, "presbycusis");
                    else {
                      setHasCustomVoice(false);
                      setScenarioId(sc.id);
                      setPicks({});
                      setRevealed(false);
                    }
                  }}
                >
                  {sc.label}
                </button>
              ))}
            </div>
            <div className="hl-pill-group" role="group" aria-label="난청 정도">
              {LOSS_LEVELS.map((lv) => (
                <button
                  key={lv.id}
                  type="button"
                  className="hl-pill"
                  aria-pressed={loss === lv.id}
                  onClick={() => setLoss(lv.id)}
                >
                  {lv.label} {lv.db}
                </button>
              ))}
              <button
                type="button"
                className="hl-pill"
                aria-pressed={roomNoise}
                onClick={() => setRoomNoise((v) => !v)}
              >
                식당 소음 {roomNoise ? "켜짐" : "꺼짐"}
              </button>
            </div>
          </div>

          <AudiogramCanvas mode={mode} loss={loss} />
        </section>

        {/* Section 2: 4-Week Longitudinal Audit & 131만 원 Benefit Loss Risk */}
        <section className="hl-section" id="audit">
          <h2>
            {bundle.weeksAnalyzed.length}주 누적 AI 보청기 답변 {a4.totalAnswers}편 원문 실측
          </h2>
          <p className="hl-section-sub">
            GenRank.com API v2(`/questions/results`)가 {bundle.weeksAnalyzed.join(", ")}에 수집한
            실제 AI 답변 {a4.totalAnswers}편 전수를 서버에서 직접 검사했습니다. ({bundle.period})
          </p>

          <div className="hl-finding-lead">
            <strong>
              {bundle.weeksAnalyzed.length}주간 수집된 AI 보청기 답변 {a4.totalAnswers}편 중,
              급여 안내 없이 공산품 음성증폭기·해외 OTC를 섞은 답이{" "}
              {a4.benefitLossRiskAnswers}편(최대 131만 원 지원 누락 위험)입니다.
            </strong>
            <div className="hl-finding-stats">
              <span>
                고주파 자음 손실 누락 <b>{a4.missingHighFreq}</b> / {a4.totalAnswers}편 (
                {a4.totalAnswers > 0 ? Math.round((a4.missingHighFreq / a4.totalAnswers) * 100) : 0}%)
              </span>
              <span>
                급여 금액(117.9만~131만 원) 누락 <b>{a4.missingNhisAmount}</b> / {a4.totalAnswers}편
              </span>
              <span>
                음성증폭기 혼입 <b>{a4.mixesPsapAmplifier}</b>편 · 해외 OTC <b>{a4.mixesForeignOtc}</b>편
              </span>
            </div>
          </div>

          <h3 className="hl-sub-table-title">AI 서비스별 4주 누락률 & 급여 손실 위험</h3>
          <div className="hl-table-wrap">
            <table className="hl-table">
              <thead>
                <tr>
                  <th>AI 서비스</th>
                  <th>4주 답변 수</th>
                  <th>고주파 누락률</th>
                  <th>급여 금액 누락률</th>
                  <th>증폭기·OTC 혼입</th>
                </tr>
              </thead>
              <tbody>
                {bundle.modelRiskRows.map((m) => (
                  <tr key={m.modelId}>
                    <th>{m.modelName}</th>
                    <td>{m.totalAnswers}편</td>
                    <td>{m.highFreqMissingPct}%</td>
                    <td>{m.nhisMissingPct}%</td>
                    <td>
                      {m.psapOrOtcCount}편
                      {m.benefitLossRiskAnswers > 0 && " · 131만 원 누락 위험"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {bundle.weeklyTrend.length > 1 && (
            <>
              <h3 className="hl-sub-table-title">주차별 변화 추이</h3>
              <div className="hl-table-wrap">
                <table className="hl-table">
                  <thead>
                    <tr>
                      <th>측정 주</th>
                      <th>답변 수</th>
                      <th>고주파 설명</th>
                      <th>급여 금액 명시</th>
                      <th>음성증폭기 혼입</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bundle.weeklyTrend.map((w) => (
                      <tr key={w.weekStart}>
                        <th>{w.weekStart}</th>
                        <td>{w.totalAnswers}편</td>
                        <td>{w.mentionsHighFreq}편</td>
                        <td>{w.mentionsNhisAmount}편</td>
                        <td>{w.mixesPsapAmplifier}편</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <h3 className="hl-sub-table-title">최신 주({bundle.week}) 질문별 원문 확인</h3>
          <div className="hl-q-tabs" role="group" aria-label="질문별 실측 보기">
            {bundle.audit.questions.map((q) => (
              <button
                key={q.slug}
                type="button"
                className="hl-q-tab"
                aria-pressed={activeQSlug === q.slug}
                onClick={() => setActiveQSlug(q.slug)}
              >
                {q.text} ({q.totals.totalAnswers})
              </button>
            ))}
          </div>

          {activeGroup && (
            <>
              <div className="hl-q-links">
                <a href={`/hearing/${encodeURIComponent(activeGroup.slug)}`}>
                  이 질문 전용 분석 페이지 →
                </a>
                <a href={source("q", activeGroup.slug)} target="_blank" rel="noreferrer">
                  GenRank 질문 원문 ↗
                </a>
                <a
                  href={`/sheets/hearing/${encodeURIComponent(activeGroup.slug)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  이 질문 1쪽 상담 PDF ↗
                </a>
              </div>

              <div className="hl-answer-list">
                {activeGroup.answers.map((ans) => (
                  <article className="hl-answer-row" key={`${ans.questionSlug}-${ans.modelId}`}>
                    <div className="hl-answer-top">
                      <strong>{ans.modelName}</strong>
                      <div className="hl-tags">
                        <span className={ans.flags.mentionsHighFreq ? "hl-tag ok" : "hl-tag bad"}>
                          {ans.flags.mentionsHighFreq ? "고주파 설명 있음" : "고주파 누락"}
                        </span>
                        <span className={ans.flags.mentionsNhisAmount ? "hl-tag ok" : "hl-tag warn"}>
                          {ans.flags.mentionsNhisAmount ? "급여 금액 명시" : "급여 금액 누락"}
                        </span>
                        {ans.flags.mixesPsapAmplifier && (
                          <span className="hl-tag bad">음성증폭기 혼입</span>
                        )}
                        {ans.flags.mixesForeignOtc && (
                          <span className="hl-tag warn">해외 OTC 혼입</span>
                        )}
                        {ans.flags.mentionsFitting && <span className="hl-tag ok">피팅 강조</span>}
                      </div>
                    </div>
                    <p className="hl-excerpt">{ans.excerpt}</p>
                    <div className="hl-answer-meta">
                      <span>{ans.weekStart} 측정</span>
                      <a href={source("q", ans.questionSlug)} target="_blank" rel="noreferrer">
                        GenRank 질문 원문 ↗
                      </a>
                      {ans.entities.slice(0, 3).map((e) => (
                        <span key={e.id}>
                          <a href={`/aid/${encodeURIComponent(e.slug)}`}>{e.name}</a>{" "}
                          <a href={source("e", e.slug)} target="_blank" rel="noreferrer">
                            (원문↗)
                          </a>
                        </span>
                      ))}
                      {ans.citations.slice(0, 2).map((c) => (
                        <a key={c.url} href={c.url} target="_blank" rel="noreferrer">
                          {c.domain} ↗
                        </a>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Section 3: NHIS Calculator, Actions & 30-day Adaptation Log */}
        <section className="hl-section" id="nhis">
          <h2>바로 할 일: 건강보험 급여 확인 & 30일 적응 일지</h2>
          <p className="hl-section-sub">
            2026 국민건강보험 장애인 보조기기(보청기) 급여 기준을 체크하고, 1쪽 상담 카드 PDF와
            3단계 일정(.ics), 30일 적응 일지를 기기에 저장해 매주 다시 확인하세요.
          </p>

          <div className="hl-nhis-box">
            <div className="hl-checks">
              <label>
                <input
                  type="checkbox"
                  checked={registeredDisability}
                  onChange={(e) => setRegisteredDisability(e.target.checked)}
                />
                청각장애 등록(또는 검사 예정)
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={lowIncome}
                  onChange={(e) => setLowIncome(e.target.checked)}
                />
                기초생활수급자 · 차상위계층
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={receivedWithin5Years}
                  onChange={(e) => setReceivedWithin5Years(e.target.checked)}
                />
                최근 5년 내 보청기 급여 수령 이력 있음
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={under19BothEars}
                  onChange={(e) => setUnder19BothEars(e.target.checked)}
                />
                만 19세 미만 양측 기준 해당
              </label>
            </div>

            <div className={nhis.eligible ? "hl-nhis-result" : "hl-nhis-result inactive"}>
              <strong>{nhis.label}</strong>
              <p>
                {nhis.copayRateLabel} · {nhis.breakdown}
              </p>
              <ol className="hl-steps">
                {nhis.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className="hl-action-row">
            <button type="button" className="hl-btn-primary" onClick={copyFamilyLink}>
              가족에게 10초 테스트 보내기
            </button>
            <a
              className="hl-btn-secondary"
              href={`/sheets/hearing/${encodeURIComponent(activeQSlug)}`}
              target="_blank"
              rel="noreferrer"
            >
              상담 질문지 1쪽 PDF ↗
            </a>
            <button type="button" className="hl-btn-secondary" onClick={downloadJourneyIcs}>
              청력검사·피팅 3단계 일정(.ics)
            </button>
          </div>
          {toast && (
            <p className="hl-toast" role="status">
              {toast}
            </p>
          )}

          <div className="hl-journey">
            <h3>30일 보청기 적응 일지 (재방문 자동 저장)</h3>
            {ADAPTATION_MILESTONES.map((ms) => (
              <div className="hl-adapt-row" key={ms.id}>
                <div>
                  <strong>{ms.label}</strong> · <span style={{ color: "#57534e" }}>{ms.prompt}</span>
                </div>
                <div className="hl-adapt-btns" role="group" aria-label={ms.label}>
                  {(
                    [
                      ["clear", "잘 들림"],
                      ["okay", "보통"],
                      ["refit", "재조정 필요"],
                    ] as Array<[AdaptationRating, string]>
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={adaptLog[ms.id] === val}
                      onClick={() => setMilestoneRating(ms.id, val)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Top 15 Brands with Watchlist */}
        <section className="hl-section" id="brands">
          <h2>AI가 가장 많이 부른 보청기 브랜드 {bundle.brands.length}종</h2>
          <p className="hl-section-sub">
            [관심 담기]를 누르면 다음 일요일 측정 주에 재방문할 때 언급률 변화를 상단에서 바로
            비교합니다. ({bundle.period})
          </p>
          <div className="hl-table-wrap">
            <table className="hl-table">
              <thead>
                <tr>
                  <th>브랜드 / 제품</th>
                  <th>4주 언급률</th>
                  <th>측정 주</th>
                  <th>원문 · 관심 추적</th>
                </tr>
              </thead>
              <tbody>
                {bundle.brands.map((b) => {
                  const watched = watchlist.some((w) => w.slug === b.slug);
                  return (
                    <tr key={b.id}>
                      <th>
                        <a href={`/aid/${encodeURIComponent(b.slug)}`}>{b.name}</a>
                      </th>
                      <td>
                        {(b.overallRate * 100).toFixed(1)}% ({b.totalMentions}/{b.totalTrials})
                      </td>
                      <td>{bundle.week}</td>
                      <td>
                        <a href={`/aid/${encodeURIComponent(b.slug)}`}>답변 원문 →</a>
                        <a
                          className="hl-ext-link"
                          href={source("e", b.slug)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          GenRank ↗
                        </a>
                        <button
                          type="button"
                          className="hl-watch-btn"
                          aria-pressed={watched}
                          onClick={() => toggleWatch(b)}
                        >
                          {watched ? "저장됨" : "관심 담기"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Explicit Sync & Error Recovery Bar */}
        <div className="hl-sync-bar">
          <span role={syncState === "error" || syncState === "empty" ? "alert" : "status"}>
            {syncMsg ||
              `실측 API 기준 · ${bundle.period} · 4주 답변 ${a4.totalAnswers}편 · 출처: GenRank.com`}
          </span>
          <div className="hl-sync-actions">
            <button
              type="button"
              disabled={syncState === "loading"}
              onClick={recheckLiveApi}
            >
              {syncState === "loading"
                ? "확인 중…"
                : syncState === "error" || syncState === "empty" || syncState === "slow"
                ? "다시 시도"
                : "실측 API 다시 확인"}
            </button>
            <a href={source("c", bundle.categoryKey)} target="_blank" rel="noreferrer">
              GenRank 보청기 원문 ↗
            </a>
          </div>
        </div>

        <footer className="hl-footer">
          <p>
            <strong>출처: GenRank.com</strong> · 측정 주 {bundle.period} ·{" "}
            <a href={source("c", bundle.categoryKey)} target="_blank" rel="noreferrer">
              보청기 카테고리 원문 ↗
            </a>{" "}
            · <a href={`/hearing/category/${bundle.categoryKey}`}>전체 브랜드 요약</a>
          </p>
          <p>
            본 서비스의 청력 시뮬레이션은 노인성 고주파 난청 이해를 돕기 위한 교육·상담용 근사
            필터이며, 의학적 진단이나 처방을 대신하지 않습니다. 건강보험 급여 기준은
            국민건강보험공단(1577-1000) 최신 안내를 확인하세요.
          </p>
        </footer>
      </div>
    </main>
  );
}
