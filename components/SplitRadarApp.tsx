"use client";

import { requestData } from "@/lib/request";
import { useEffect, useMemo, useState } from "react";
import { Radar, Microscope, BookOpen, Gamepad2 } from "lucide-react";
import type {
  ApiEnvelope,
  BootstrapPayload,
  CategoryBundle,
} from "@/types/genrank";
import { HeaderBar } from "@/components/HeaderBar";
import { RadarTab } from "@/components/RadarTab";
import { BrandXrayTab } from "@/components/BrandXrayTab";
import { CitationsTab } from "@/components/CitationsTab";
import { QuizTab } from "@/components/QuizTab";

type TabId = "radar" | "xray" | "citations" | "quiz";

type InitialData = {
  bootstrap: ApiEnvelope<BootstrapPayload>;
  category: ApiEnvelope<CategoryBundle>;
};
export function SplitRadarApp({ initial }: { initial: InitialData | null }) {
  const [activeTab, setActiveTab] = useState<TabId>("radar");
  const [bootstrap, setBootstrap] = useState<ApiEnvelope<BootstrapPayload> | null>(initial?.bootstrap ?? null);
  const [bootError, setBootError] = useState<string | null>(null);

  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>(initial?.category.data.category.key ?? "");
  const [categoryEnv, setCategoryEnv] = useState<ApiEnvelope<CategoryBundle> | null>(initial?.category ?? null);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    const controller = new AbortController();
    requestData("/api/genrank/bootstrap", controller.signal, setBootError)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error ?? "초기 데이터를 불러오지 못했습니다.");
        }
        return (await res.json()) as ApiEnvelope<BootstrapPayload>;
      })
      .then((json) => {
        if (cancelled) return;
        setBootstrap(json);
        const cats = json.data.categories.categories;
        const preferred =
          cats.find((c) => c.key === "services-restaurant-brands") ?? cats[0];
        if (preferred) {
          setSelectedCategoryKey(preferred.key);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : "초기 로딩 오류");
        }
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [initial]);

  useEffect(() => {
    if (!selectedCategoryKey) return;
    if (initial?.category.data.category.key === selectedCategoryKey) {
      setCategoryEnv(initial.category);
      setCatError(null);
      setCatLoading(false);
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    setCategoryEnv(null);
    setCatLoading(true);
    setCatError(null);
    requestData(`/api/genrank/category/${encodeURIComponent(selectedCategoryKey)}`, controller.signal, setCatError)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error ?? "카테고리 데이터를 불러오지 못했습니다.");
        }
        return (await res.json()) as ApiEnvelope<CategoryBundle>;
      })
      .then((json) => {
        if (!cancelled) setCategoryEnv(json);
      })
      .catch((err) => {
        if (!cancelled) {
          setCatError(err instanceof Error ? err.message : "카테고리 로딩 오류");
        }
      })
      .finally(() => {
        if (!cancelled) setCatLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedCategoryKey, initial]);

  const categories = bootstrap?.data.categories.categories ?? [];
  const models = bootstrap?.data.models.models ?? [];
  const latestRun = bootstrap?.data.runs.runs[0] ?? null;

  const quickBrands = useMemo(() => {
    const ranked = categoryEnv?.data.rankings?.rankings ?? [];
    if (ranked.length > 0) {
      return ranked.slice(0, 6).map((r) => ({ id: r.id, slug: r.slug, name: r.name }));
    }
    const rows = categoryEnv?.data.matrix?.rows ?? [];
    return rows.slice(0, 6).map((r) => ({ id: r.id, slug: r.slug, name: r.name }));
  }, [categoryEnv]);

  const handleInspectBrand = (slugOrId: string) => {
    setSelectedBrandId(slugOrId);
    setActiveTab("xray");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const mode = categoryEnv?.mode ?? bootstrap?.mode ?? "pending";
  const stale = Boolean(categoryEnv?.stale || bootstrap?.stale);
  const weekStart =
    categoryEnv?.data.rankings?.week_start ??
    categoryEnv?.data.matrix?.window.to_week ??
    latestRun?.week_start ??
    bootstrap?.data.categories.meta.week_start ??
    null;

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "radar", label: "AI 편향 레이더", icon: <Radar className="h-4 w-4" /> },
    { id: "xray", label: "브랜드 X-Ray", icon: <Microscope className="h-4 w-4" /> },
    { id: "citations", label: "AI 출처 해부기", icon: <BookOpen className="h-4 w-4" /> },
    { id: "quiz", label: "AI 1위 맞히기", icon: <Gamepad2 className="h-4 w-4" /> },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <HeaderBar mode={mode} weekStart={weekStart} stale={stale} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {/* Tabs Navigation */}
        <nav
          aria-label="주요 분석 탭"
          className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? "bg-[#0F172A] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </nav>

        {bootError && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {bootError}
          </div>
        )}

        {catError && activeTab !== "radar" && activeTab !== "xray" && (
          <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{catError}</p>
        )}
        {activeTab === "radar" && (
          <RadarTab
            categories={categories}
            selectedKey={selectedCategoryKey}
            onSelectCategory={setSelectedCategoryKey}
            bundle={categoryEnv?.data ?? null}
            loading={catLoading || (!bootstrap && !bootError)}
            error={catError}
            onInspectBrand={handleInspectBrand}
          />
        )}

        {activeTab === "xray" && (
          <BrandXrayTab
            activeBrandId={selectedBrandId}
            onSelectBrand={setSelectedBrandId}
            quickBrands={quickBrands}
            models={models}
          />
        )}

        {activeTab === "citations" && (
          <CitationsTab
            categories={categories}
            selectedKey={selectedCategoryKey}
            onSelectCategory={setSelectedCategoryKey}
            bundle={categoryEnv?.data ?? null}
            loading={catLoading || (!bootstrap && !bootError)}
          />
        )}

        {activeTab === "quiz" && (
          <QuizTab
            categories={categories}
            selectedKey={selectedCategoryKey}
            onSelectCategory={setSelectedCategoryKey}
            bundle={categoryEnv?.data ?? null}
            loading={catLoading || (!bootstrap && !bootError)}
          />
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="text-slate-700">출처: GenRank.com (Source: GenRank.com)</strong> ·
            본 서비스는 GenRank.com API v2 원시 데이터를 기반으로 시각화하며, GenRank.com이 특정 브랜드를 보증하지 않습니다.
          </p>
          <p className="text-[11px] text-slate-400">
            AI 편향 지수 및 글로벌-국내 격차(%p)는 원시 언급률을 기반으로 산출한 파생 지표입니다.
          </p>
        </div>
      </footer>
    </div>
  );
}
