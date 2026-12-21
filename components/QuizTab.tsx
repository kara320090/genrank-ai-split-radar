"use client";
import {source} from "@/lib/mix";

import { useEffect, useState } from "react";
import { shuffleOptions } from "@/lib/analytics";
import { Trophy, CheckCircle2, XCircle, RotateCcw } from "lucide-react";
import type { CategoryBundle, CategorySummary } from "@/types/genrank";

interface QuizTabProps {
  categories: CategorySummary[];
  selectedKey: string;
  onSelectCategory: (key: string) => void;
  bundle: CategoryBundle | null;
  loading: boolean;
}

export function QuizTab({
  categories,
  selectedKey,
  onSelectCategory,
  bundle,
  loading,
}: QuizTabProps) {
  const [questions, setQuestions] = useState<CategoryBundle["quizQuestions"]>(bundle?.quizQuestions ?? []);
  const [step, setStep] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setQuestions(bundle?.quizQuestions ?? []);
    setStep(0);
    setSelectedId(null);
    setScore(0);
    setFinished(false);
  }, [selectedKey, bundle]);

  const current = questions[step] ?? null;

  const handleChoose = (optionId: string) => {
    if (selectedId !== null || !current) return;
    setSelectedId(optionId);
    if (optionId === current.correctId) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (step + 1 >= questions.length) {
      setFinished(true);
    } else {
      setStep((s) => s + 1);
      setSelectedId(null);
    }
  };

  const handleRestart = () => {
    setQuestions((prev) => prev.map((q) => ({ ...q, options: shuffleOptions(q.options) })));
    setStep(0);
    setSelectedId(null);
    setScore(0);
    setFinished(false);
  };

  const handleRandomCategory = () => {
    const others = categories.filter((c) => c.key !== selectedKey);
    if (others.length === 0) return;
    const pick = others[Math.floor(Math.random() * Math.min(others.length, 20))];
    onSelectCategory(pick.key);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">AI 1위 맞히기 챌린지</h2>
            <p className="text-xs text-slate-500">
              {bundle?.category.name_ko ?? "카테고리"} 순위와 언급률로 만든 {questions.length}문제입니다.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800 tabular-nums">
              점수 {score} / {questions.length}
            </span>
            <button
              type="button"
              onClick={handleRandomCategory}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3 w-3" />
              다른 분야 도전
            </button>
          </div>
        </div>
      </section>

      {loading && (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
      )}

      {!loading && questions.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          이 카테고리는 퀴즈를 만들기에 브랜드 데이터가 충분하지 않습니다. 다른 카테고리를 선택해 주세요.
        </div>
      )}

      {!loading && finished && questions.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <Trophy className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-2xl font-extrabold text-slate-900">
            최종 점수 {score} / {questions.length}
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            {score === questions.length
              ? "완벽합니다! AI 모델별 추천 성향을 정확히 읽으셨습니다."
              : score >= 2
              ? "훌륭합니다! 글로벌 AI와 국내 포털 AI의 차이를 잘 아시는군요."
              : "AI마다 답이 꽤 다르죠? 레이더 탭에서 전체 히트맵을 확인해 보세요!"}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleRestart}
              className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
            >
              같은 분야 다시 풀기
            </button>
            <button
              type="button"
              onClick={handleRandomCategory}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              다른 카테고리로 도전
            </button>
          </div>
        </section>
      )}

      {!loading && !finished && current && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 text-xs font-bold text-indigo-600 tabular-nums">
            문제 {step + 1} / {questions.length}
          </div>
          <h3 className="text-xl font-bold text-slate-900">{current.prompt}</h3>
          <p className="mt-1 text-xs text-slate-500">{current.subtitle}</p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {current.options.map((opt) => {
              const isSelected = selectedId === opt.id;
              const isCorrect = opt.id === current.correctId;
              let cls =
                "border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-400 hover:bg-white";
              if (selectedId !== null) {
                if (isCorrect) {
                  cls = "border-emerald-500 bg-emerald-50 text-emerald-950";
                } else if (isSelected && !isCorrect) {
                  cls = "border-rose-400 bg-rose-50 text-rose-950";
                } else {
                  cls = "border-slate-100 bg-slate-50 text-slate-400";
                }
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={selectedId !== null}
                  onClick={() => handleChoose(opt.id)}
                  className={`flex items-center justify-between rounded-xl border-2 px-4 py-4 text-left text-base font-bold transition ${cls}`}
                >
                  <span>{opt.name}</span>
                  {selectedId !== null && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  )}
                  {selectedId !== null && isSelected && !isCorrect && (
                    <XCircle className="h-5 w-5 text-rose-500" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedId !== null && (
            <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-sm font-bold text-slate-900">
                {selectedId === current.correctId ? "정답입니다! " : "아쉽습니다! "}
                <span className="font-medium text-slate-700">{current.explanation}</span>
              </div>

              <div className="space-y-2">
                {current.comparisonBars.map((bar) => (
                  <div key={bar.label} className="space-y-0.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">{bar.label}</span>
                      <span className="text-slate-500 tabular-nums">
                        {current.kind === "biggest_gap"
                          ? `${bar.valuePct.toFixed(1)}%p`
                          : current.kind === "overall_top1"
                          ? `${bar.valuePct.toFixed(1)}점`
                          : `${bar.valuePct}%`}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${
                          bar.group === "domestic" ? "bg-emerald-500" : "bg-indigo-600"
                        }`}
                        style={{ width: `${Math.max(0, bar.valuePct) * 100 / Math.max(100, ...current.comparisonBars.map((b) => b.valuePct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="rounded-xl bg-[#0F172A] px-5 py-2 text-sm font-bold text-white hover:bg-slate-800"
                >
                  {step + 1 >= questions.length ? "결과 보기" : "다음 문제"}
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 text-[11px] text-slate-400">
            <a className="ref" href={source("c",selectedKey)} target="_blank" rel="noopener noreferrer">출처: GenRank.com ↗</a> · 측정 주 {bundle?.rankings?.week_start ?? bundle?.matrix?.window.to_week}
          </div>
        </section>
      )}
    </div>
  );
}
