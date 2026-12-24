import { cache } from "react";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { loadBootstrap, loadCategory } from "./dashboard";
import { GenRankApiError, getSharedGenRankClient } from "./genrank-client";
import { makeCases, type Suspect } from "./cases";
import { strongestQuestion, type WindowDates } from "./reveal";
import {periodLabel,opening} from "./proof";
import { pairs, route } from "./mix";
import type { Metadata } from "next";

export type SpotlightEvidence = {
  row: Suspect;
  q: NonNullable<ReturnType<typeof strongestQuestion>>;
  totalMentions: number;
  totalTrials: number;
};

export const views = { proof:"문장 교정", mix: "비중 실험", category: "격차 레이더", brand: "브랜드 X-Ray", sources: "인용 출처", quiz: "1위 퀴즈", question: "질문별 기록" };
export type View = keyof typeof views;
export const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL :
  process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "http://localhost:3000"));
const keys = ["v4", "live"];
const ttl = { revalidate: 21600 };
const bootstrap = unstable_cache(async () => {
  const boot = await loadBootstrap();
  boot.data.categories = {...boot.data.categories, categories:boot.data.categories.categories.map(c => ({...c,leaders:[]}))};
  return boot;
}, ["boot", ...keys], ttl);
const categoryData = unstable_cache(loadCategory, ["category", ...keys], ttl);
const entityData = unstable_cache(async (id: string) => {
  const {mode, stale, cached, fetchedAt, data} = await getSharedGenRankClient().getEntityOverview(id,"ko");
  return {mode, stale, cached, fetchedAt, data};
}, ["entity", ...keys], ttl);

export const getEntityOverviewCached = entityData;

export async function resolveSpotlightEvidence(rows: Suspect[], dates: WindowDates): Promise<SpotlightEvidence[]> {
  const first = makeCases(rows)[0];
  if (!first) return [];
  const targets = first.truth.slice(0, 2);
  const settled = await Promise.allSettled(targets.map((row) => entityData(row.id)));
  const items: SpotlightEvidence[] = [];
  settled.forEach((res, idx) => {
    if (res.status !== "fulfilled") return;
    const row = targets[idx];
    const q = strongestQuestion(row, res.value.data, dates);
    if (!q) return;
    items.push({
      row,
      q,
      totalMentions: row.cells.reduce((sum, c) => sum + c.mentions, 0),
      totalTrials: row.cells.reduce((sum, c) => sum + c.trials, 0),
    });
  });
  return items;
}

export const resolvePage = cache(async (path: string) => {
  const [name = "proof", key, ...detail] = path.split("/").slice(1).filter(Boolean).map(s=>decodeURIComponent(s));
  const view = name as View;
  const entity = view === "brand" || view === "question";
  if (!Object.hasOwn(views,view) || (path !== "/" && !key) ||
    [key,...detail].some(s => s !== undefined && !/^[\p{L}\p{M}\p{N}_-]{1,160}$/u.test(s)) ||
    (view === "proof" ? detail.length && (detail.length !== 3 || !["all","most","never"].includes(detail[2])) : view === "mix" ? detail.length && (detail.length !== 3 || !/^(100|[1-9]?\d)$/.test(detail[2]))
     : detail.length !== (view === "question" ? 1 : 0))) notFound();
  const boot = await bootstrap();
  const categories = boot.data.categories.categories;
  const brand = entity ? await entityData(key).catch(err => {
    if (err instanceof GenRankApiError && err.status === 404) notFound();
    throw err;
  }) : null;
  const q = view === "question" ? brand?.data.questions.find(q=>q.slug === detail[0]) : null;
  if (view === "question" && !q) notFound();
  const target = entity ? brand?.data.categories[0]?.key : key;
  const selected = categories.find(c=>c.key === target) ??
    (entity || !key ? categories.find(c=>c.key === "services-restaurant-brands") ?? categories[0] : undefined);
  if (!selected) notFound();
  const category = await categoryData(selected.key);
  const bundle = category.data;
  const week = brand?.data.meta.week_start ?? bundle.matrix?.window.to_week ?? bundle.rankings?.week_start;
  const label = brand?.data.entity.name ?? selected.name_ko;
  const rows = bundle.splitAnalysis?.rows ?? [];
  const first = view === "proof" && !detail.length ? opening(rows) : view === "mix" && !detail.length ? pairs(rows)[0] : null;
  const a = first?.a ?? rows.find(r=>r.id === detail[0]);
  const b = first?.b ?? rows.find(r=>r.id === detail[1]);
  const title = path==="/" ? "미결 사건부 · AI 언급 기록으로 푸는 교실 추리극" : view==="proof" && !detail.length ? label+" · 보도자료 교정실과 정정 실험" : view === "proof" && a && b ? a.name + " vs " + b.name + " · 보도자료 문장 검산" : q ? label + " · " + q.text : view === "mix" && a && b ?
    a.name + " vs " + b.name + " · 국내 포털 " + (detail[2] ?? "50") + "% 실험" : label + " · " + views[view];
  const description = path==="/" ? "미디어 수업 첫 3분, 단서를 하나씩 열어 이름을 밝혀 보세요. 증거 불충분도 정답입니다. 출처: GenRank.com" : (bundle.matrix && ["proof","mix","category"].includes(view) ? periodLabel(bundle.matrix.window)+" · " : week ? week + " 측정 주 · " : "") + label + " " + ({
    proof:"언급이 몇 건 정정돼도 쓸 수 있는 문장을 찾고, 보도자료에 근거 부록을 붙입니다.",
    mix:"글로벌 AI와 국내 포털의 이용 비중에 따라 두 브랜드의 언급률이 역전되는 지점을 찾고 회의 일정을 저장하세요.",
    category:"서비스별 언급 횟수와 최근 주간 순위 변화를 비교합니다.",
    brand:"질문별 언급 내역과 함께 거론되는 브랜드, 인용 도메인을 확인하세요.",
    question:(q?.text ?? "") + "에 대한 서비스별 언급 횟수와 시도 횟수를 확인하세요.",
    quiz:"측정된 추천 결과로 서비스별 1위 브랜드를 맞혀 보세요.",
    sources:"AI가 인용하는 도메인과 서비스별 출처 유형을 확인하세요."
  })[view] + " 출처: GenRank.com";
  return {view, detail, boot, category, brand, q, title, description, week, path};
});
export type PageData = Awaited<ReturnType<typeof resolvePage>>;
export async function meta(path: string): Promise<Metadata> {
  const {title,description} = await resolvePage(path);
  const url = new URL(path,origin);
  const image = new URL("/share" + (path === "/" ? "/home" : path),origin);
  return { title:title + " | AI 편향 레이더", description, alternates:{canonical:url},
    openGraph:{title,description,url,locale:"ko_KR",type:"website",images:[{url:image,width:1200,height:630,alt:title}]},
    twitter:{card:"summary_large_image",title,description,images:[image]} };
}
export function makePath({view,key,detail=[]}: {view:string;key:string;detail?:string[]}) {
  return route(view,key,...detail);
}
